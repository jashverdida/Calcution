/**
 * Hook for lists that work offline: show the saved copy immediately, refresh from the server when
 * possible, and lay the changes still waiting to be sent on top, so the screen is always current.
 * @module lib/offline/use-offline-resource
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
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
  /** Last error message while refreshing, if any (the cached data is still shown). */
  error: string | null;
  /** True if the data comes from the saved copy because the server could not be reached. */
  stale: boolean;
  /** Reloads from the server. */
  reload: () => Promise<void>;
}

/** See the module description. */
export function useOfflineResource<T>(options: OfflineResourceOptions<T>): OfflineResource<T> {
  const { key, tables, fetcher, initial, overlay } = options;
  const { store, ops, subscribe } = useSync();
  const [base, setBase] = useState<T | null>(null);
  const [settledOnce, setSettledOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const cacheKey = `cache:${key}`;

  const reload = useCallback(async () => {
    try {
      const fresh = await fetcher();
      setBase(fresh);
      setError(null);
      setStale(false);
      await store?.setJson(cacheKey, fresh);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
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

  const data = useMemo(() => {
    if (base === null) return initial;
    return overlay ? overlay(base, ops) : base;
  }, [base, ops, overlay, initial]);

  return {
    data,
    loading: base === null && !settledOnce,
    loaded: base !== null,
    error,
    stale,
    reload,
  };
}
