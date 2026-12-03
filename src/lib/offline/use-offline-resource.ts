/**
 * Hook for lists that work offline: show the saved copy immediately, refresh from the server when
 * possible, and lay the changes still waiting to be sent on top, so the screen is always current.
 * @module lib/offline/use-offline-resource
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { isNetworkError } from './errors';
import { effectiveOps } from './overlay';
import { useSync } from './sync-provider';
import type { Op } from './types';

/** Options for {@link useOfflineResource}. */
export interface OfflineResourceOptions<T> {
  /** Cache key, unique per kind of data (e.g. `'household_entries'`). */
  key: string;
  /** Server tables whose changes should trigger a reload. */
  tables: readonly string[];
  /** Loads fresh data from the server. Must be a stable function (module-level or `useCallback`). */
  fetcher: () => Promise<T>;
  /** Value to show before anything has loaded. */
  initial: T;
  /** Applies waiting changes on top of the server data. Must be pure. */
  overlay?: (base: T, ops: readonly Op[]) => T;
}

/** What {@link useOfflineResource} returns. */
export interface OfflineResource<T> {
  /** Server data (or cache) with waiting changes applied. */
  data: T;
  /** True until the cache or the server has answered once. */
  loading: boolean;
  /** True once real data (cache or server) is available. */
  loaded: boolean;
  /** Last non-connection error while refreshing, if any (saved data is still shown). */
  error: string | null;
  /** True if the last refresh failed, so the data may be older than the server's. */
  stale: boolean;
  /** Reloads from the server. */
  reload: () => Promise<void>;
}

/** See the module description. */
export function useOfflineResource<T>(options: OfflineResourceOptions<T>): OfflineResource<T> {
  const { key, tables, fetcher, initial, overlay } = options;
  const { store, queue, settled, subscribe } = useSync();
  const [base, setBase] = useState<T | null>(null);
  const [settledOnce, setSettledOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  /** When the last successful fetch started (ms). Changes confirmed after this are not in `base`. */
  const [fetchedAt, setFetchedAt] = useState(0);
  const cacheKey = `cache:${key}`;

  const reload = useCallback(async () => {
    const startedAt = Date.now();
    try {
      const fresh = await fetcher();
      setBase(fresh);
      setFetchedAt(startedAt);
      setError(null);
      setStale(false);
      // A full or failing local disk must not break a screen that loaded fine.
      await store?.setJson(cacheKey, fresh).catch(() => undefined);
    } catch (e) {
      if (isNetworkError(e)) {
        setError(null); // offline is normal: keep showing the saved copy
      } else {
        setError(e instanceof Error ? e.message : 'Failed to load');
      }
      setStale(true);
    } finally {
      setSettledOnce(true);
    }
  }, [fetcher, store, cacheKey]);

  useEffect(() => {
    if (!store) return;
    let active = true;
    void store.getJson<T>(cacheKey).then((cached) => {
      // Show the saved copy right away, unless fresher data already arrived.
      if (active && cached !== null) setBase((current) => current ?? cached);
    });
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
    return () => {
      active = false;
    };
  }, [store, cacheKey, reload]);

  useEffect(() => subscribe(tables, () => void reload()), [subscribe, tables, reload]);

  // Waiting changes always apply. Changes the server already confirmed apply only if the list was
  // fetched before they finished (otherwise the fresh list already contains them).
  const data = useMemo(() => {
    if (base === null) return initial;
    if (!overlay) return base;
    return overlay(base, effectiveOps(queue, settled, fetchedAt));
  }, [base, queue, settled, fetchedAt, overlay, initial]);

  return {
    data,
    loading: base === null && !settledOnce,
    loaded: base !== null,
    error,
    stale,
    reload,
  };
}
