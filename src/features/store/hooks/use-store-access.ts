/**
 * Hook returning what the current user may do in the Store.
 * @module features/store/hooks/use-store-access
 */
import { useFamily } from '@/features/family';
import { storeAccess, type StoreAccess } from '../logic/access';

/**
 * The current user's Store access, from their role and the family's sharing setting.
 *
 * @returns `canRead` and `canWrite`; both false while the family is still loading.
 */
export function useStoreAccess(): StoreAccess {
  const { profile, family } = useFamily();
  if (!profile || !family) return { canRead: false, canWrite: false };
  return storeAccess(profile.role, family.storeSharedWithFamily);
}
