/**
 * Small shared helper for the Store hooks: load on mount, expose loading/error/reload.
 * @module features/store/hooks/use-loader
 */
import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `fetcher` on mount (and whenever it changes) and keeps the result.
 *
 * @param fetcher - Async loader; wrap it in `useCallback` so it only changes when inputs change.
 * @param initial - Value used before the first load finishes.
 * @returns `data`, `loading`, `error` and `reload()`.
 */
export function useLoader<T>(fetcher: () => Promise<T>, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await fetcher());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
