/**
 * React context holding the signed-in user's profile and family.
 * @module features/family/hooks/use-family
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useSync } from '@/lib/offline';
import { fetchFamily, fetchProfile } from '../api/family-api';
import type { Family, Profile } from '../types';

/** Value provided by {@link FamilyProvider}. */
export interface FamilyState {
  /** Null when the user has not created/joined a family yet (show onboarding). */
  profile: Profile | null;
  family: Family | null;
  /** True while the first load for the current user is running. */
  loading: boolean;
  /**
   * Last load error message. When it is set and `profile` is null, the app could not tell whether
   * the user has a family (e.g. offline on first launch), so it must not send them to onboarding.
   */
  error: string | null;
  /** Reloads profile and family (call after creating/joining or changing settings). */
  refresh: () => Promise<void>;
}

const FamilyContext = createContext<FamilyState | null>(null);

/** Profile and family as saved on the phone. */
interface FamilySnapshot {
  userId: string;
  profile: Profile | null;
  family: Family | null;
}

const CACHE_KEY = 'cache:family_state';
const TABLES = ['profiles', 'families'] as const;

/**
 * Loads the profile and family for `userId` and exposes them to the app. The last result is saved
 * on the phone, so the app opens normally offline; it refreshes in the background and when the
 * server reports a change (e.g. an admin changed your role).
 *
 * @param props.userId - Auth user id, or `null` when logged out (state resets).
 */
export function FamilyProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const { store, subscribe } = useSync();
  const [data, setData] = useState<FamilySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const profile = await fetchProfile(userId);
      const family = profile ? await fetchFamily(profile.familyId) : null;
      const snapshot = { userId, profile, family };
      setData(snapshot);
      setError(null);
      await store?.setJson(CACHE_KEY, snapshot);
    } catch (e) {
      // Keep whatever we already have (saved copy); just remember that the refresh failed.
      setError(e instanceof Error ? e.message : 'Failed to load family');
    }
  }, [userId, store]);

  useEffect(() => {
    if (!userId || !store) return;
    let active = true;
    void store.getJson<FamilySnapshot>(CACHE_KEY).then((cached) => {
      if (active && cached && cached.userId === userId) setData((current) => current ?? cached);
    });
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    return () => {
      active = false;
    };
  }, [userId, store, refresh]);

  useEffect(() => subscribe(TABLES, () => void refresh()), [subscribe, refresh]);

  // Derived: data for a different (or no) user is ignored, so logout/login never shows stale state.
  const current = userId !== null && data?.userId === userId ? data : null;
  const value = useMemo<FamilyState>(
    () => ({
      profile: current?.profile ?? null,
      family: current?.family ?? null,
      loading: userId !== null && current === null && error === null,
      error,
      refresh,
    }),
    [current, userId, error, refresh],
  );
  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

/**
 * Reads the current profile and family.
 *
 * @throws If used outside {@link FamilyProvider}.
 */
export function useFamily(): FamilyState {
  const value = useContext(FamilyContext);
  if (!value) throw new Error('useFamily must be used inside <FamilyProvider>');
  return value;
}
