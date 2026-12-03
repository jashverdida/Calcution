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
import { fetchFamily, fetchProfile } from '../api/family-api';
import type { Family, Profile } from '../types';

/** Value provided by {@link FamilyProvider}. */
export interface FamilyState {
  /** Null when the user has not created/joined a family yet (show onboarding). */
  profile: Profile | null;
  family: Family | null;
  /** True while the first load for the current user is running. */
  loading: boolean;
  /** Last load error message, if any. */
  error: string | null;
  /** Reloads profile and family (call after creating/joining or changing settings). */
  refresh: () => Promise<void>;
}

const FamilyContext = createContext<FamilyState | null>(null);

/**
 * Loads the profile and family for `userId` and exposes them to the app.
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
  const [data, setData] = useState<{
    userId: string;
    profile: Profile | null;
    family: Family | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const profile = await fetchProfile(userId);
      const family = profile ? await fetchFamily(profile.familyId) : null;
      setData({ userId, profile, family });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load family');
      setData({ userId, profile: null, family: null });
    }
  }, [userId]);

  useEffect(() => {
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  // Derived: data for a different (or no) user is ignored, so logout/login never shows stale state.
  const current = userId !== null && data?.userId === userId ? data : null;
  const value = useMemo<FamilyState>(
    () => ({
      profile: current?.profile ?? null,
      family: current?.family ?? null,
      loading: userId !== null && current === null,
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
