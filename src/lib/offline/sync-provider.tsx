/**
 * React glue for the offline system. Mount `SyncProvider` once, inside the session, and read it
 * with `useSync()`. It owns the outbox and sync engine, retries in the background, listens to
 * Supabase Realtime for other people's changes, and exposes the status for the UI.
 * @module lib/offline/sync-provider
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { newId } from '../ids';
import { supabase } from '../supabase';
import { asyncStorageStore } from './async-storage-store';
import { Outbox } from './outbox';
import { createUserStore, type UserStore } from './storage';
import { SyncEngine } from './sync-engine';
import type { NewOp, Op, OpHandlers } from './types';

/** How often to retry while changes are waiting. */
const RETRY_MS = 20_000;
/** Just-sent changes are remembered this long (memory only); see `settled` below. */
const SETTLE_MS = 5 * 60_000;
/** Wait this long after a Realtime event before reloading (lets bursts collapse). */
const REALTIME_DEBOUNCE_MS = 400;

/** Summary shown in the banner and the Sync screen. */
export interface SyncStatus {
  /** Changes waiting to be sent. */
  pending: number;
  /** Changes the server rejected; they need the user's attention. */
  failed: number;
  /** True while sending. */
  syncing: boolean;
  /** True if the last attempt could not reach the server. */
  offline: boolean;
}

/** A change that was sent successfully, and when. */
export interface SettledOp {
  op: Op;
  /** `Date.now()` when the server confirmed it. */
  at: number;
}

/** Value of the sync context. */
export interface SyncContextValue {
  /** The signed-in user's local store, or `null` when signed out. */
  store: UserStore | null;
  /** Changes still waiting or failed, oldest first. */
  queue: readonly Op[];
  /**
   * Changes just sent to the server, with the time (ms) each finished. A list that was fetched
   * before `at` may not include them yet, so it still shows them (see `useOfflineResource`).
   */
  settled: readonly SettledOp[];
  status: SyncStatus;
  /** Adds a change to the outbox and starts sending it. */
  enqueue: (op: NewOp) => Promise<void>;
  /** Tries to send everything now. */
  syncNow: () => Promise<void>;
  /** Puts failed changes back in line and retries. */
  retryFailed: () => Promise<void>;
  /** Drops one waiting or failed change. */
  discard: (opId: string) => Promise<void>;
  /** Deletes the local cache and every waiting change (used when logging out). */
  clearAll: () => Promise<void>;
  /**
   * Calls `listener` when any of `tables` changes on the server (Realtime) or after a sync.
   * @returns An unsubscribe function.
   */
  subscribe: (tables: readonly string[], listener: () => void) => () => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

/** Props for {@link SyncProvider}. */
export interface SyncProviderProps {
  /** Signed-in user id, or `null` when signed out. */
  userId: string | null;
  /** One handler per operation type, supplied by the features. */
  handlers: OpHandlers;
  /** Tables whose Realtime changes should trigger reloads. */
  realtimeTables: readonly string[];
  children: ReactNode;
}

/** See the module description. */
export function SyncProvider({ userId, handlers, realtimeTables, children }: SyncProviderProps) {
  const store = useMemo(
    () => (userId ? createUserStore(asyncStorageStore, userId) : null),
    [userId],
  );
  const outbox = useMemo(() => (store ? new Outbox(store, newId) : null), [store]);

  const listeners = useRef(new Map<() => void, readonly string[]>());
  const emit = useCallback((table: string | '*') => {
    for (const [listener, tables] of listeners.current) {
      if (table === '*' || tables.includes(table)) listener();
    }
  }, []);

  const [queue, setQueue] = useState<readonly Op[]>([]);
  const [settled, setSettled] = useState<readonly SettledOp[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [offline, setOffline] = useState(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const engine = useMemo(
    () =>
      outbox
        ? new SyncEngine(outbox, handlers, {
            onSynced: (op) => setSettled((s) => [...s, { op, at: Date.now() }]),
          })
        : null,
    [outbox, handlers],
  );

  const syncNow = useCallback(async () => {
    if (!engine || !outbox || outbox.list().every((o) => o.status !== 'pending')) return;
    setSyncing(true);
    try {
      const result = await engine.run();
      setOffline(result.offline);
      if (result.synced > 0) {
        emit('*');
        if (settleTimer.current) clearTimeout(settleTimer.current);
        settleTimer.current = setTimeout(() => setSettled([]), SETTLE_MS);
      }
    } finally {
      setSyncing(false);
    }
  }, [engine, outbox, emit]);

  // Load the saved queue, then start sending.
  useEffect(() => {
    if (!outbox) return;
    const unsubscribe = outbox.subscribe(setQueue);
    void outbox.load().then(() => syncNow());
    return () => {
      unsubscribe();
      setQueue([]);
      setSettled([]);
    };
  }, [outbox, syncNow]);

  // Retry when the app returns to the foreground, and periodically while changes are waiting.
  const hasPending = queue.some((o) => o.status === 'pending');
  useEffect(() => {
    if (!outbox) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncNow();
        emit('*');
      }
    });
    const timer = hasPending ? setInterval(() => void syncNow(), RETRY_MS) : null;
    return () => {
      sub.remove();
      if (timer) clearInterval(timer);
    };
  }, [outbox, hasPending, syncNow, emit]);

  // Other people's changes, live.
  useEffect(() => {
    if (!userId) return;
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    let channel = supabase.channel(`sync-${userId}`);
    for (const table of realtimeTables) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        const pending = timers.get(table);
        if (pending) clearTimeout(pending);
        timers.set(
          table,
          setTimeout(() => emit(table), REALTIME_DEBOUNCE_MS),
        );
      });
    }
    channel.subscribe();
    return () => {
      for (const t of timers.values()) clearTimeout(t);
      void supabase.removeChannel(channel);
    };
  }, [userId, realtimeTables, emit]);

  const enqueue = useCallback(
    async (op: NewOp) => {
      if (!outbox) throw new Error('Not signed in');
      await outbox.enqueue(op);
      void syncNow();
    },
    [outbox, syncNow],
  );

  const retryFailed = useCallback(async () => {
    await outbox?.retryFailed();
    await syncNow();
  }, [outbox, syncNow]);

  const discard = useCallback(
    async (opId: string) => {
      await outbox?.remove(opId);
    },
    [outbox],
  );

  const clearAll = useCallback(async () => {
    await outbox?.clear();
    await store?.clear();
  }, [outbox, store]);

  const subscribe = useCallback((tables: readonly string[], listener: () => void) => {
    listeners.current.set(listener, tables);
    return () => void listeners.current.delete(listener);
  }, []);

  const status = useMemo<SyncStatus>(
    () => ({
      pending: queue.filter((o) => o.status === 'pending').length,
      failed: queue.filter((o) => o.status === 'failed').length,
      syncing,
      offline,
    }),
    [queue, syncing, offline],
  );

  const value = useMemo<SyncContextValue>(
    () => ({
      store,
      queue,
      settled,
      status,
      enqueue,
      syncNow,
      retryFailed,
      discard,
      clearAll,
      subscribe,
    }),
    [store, queue, settled, status, enqueue, syncNow, retryFailed, discard, clearAll, subscribe],
  );
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

/**
 * Reads the sync context.
 *
 * @throws If used outside {@link SyncProvider}.
 */
export function useSync(): SyncContextValue {
  const value = useContext(SyncContext);
  if (!value) throw new Error('useSync must be used inside <SyncProvider>');
  return value;
}
