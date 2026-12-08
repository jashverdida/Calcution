/**
 * Recent restocks, including unsynced ones. Adding stock is done through `useProducts`.
 * @module features/store/hooks/use-restocks
 */
import { useOfflineResource } from '@/lib/offline';
import { listRestocks } from '../api/store-api';
import { applyRestockOps } from '../logic/apply-ops';
import type { Restock } from '../types';

const NONE: Restock[] = [];
const TABLES = ['restocks'] as const;

/** @returns `restocks`, `loading`, `error` and `reload()`. */
export function useRestocks() {
  const { data, loading, error, reload } = useOfflineResource({
    key: 'restocks',
    tables: TABLES,
    fetcher: listRestocks,
    initial: NONE,
    overlay: applyRestockOps,
  });
  return { restocks: data, loading, error, reload };
}
