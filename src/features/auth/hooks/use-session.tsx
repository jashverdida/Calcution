/**
 * React context exposing the current Supabase auth session to the whole app.
 * @module features/auth/hooks/use-session
 */
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSession, onSessionChange } from '../api/auth-api';

/** Value provided by {@link SessionProvider}. */
export interface SessionState {
  /** Current session, or `null` when logged out. */
  session: Session | null;
  /** True until the persisted session has been read from storage. */
  loading: boolean;
}

const SessionContext = createContext<SessionState | null>(null);

/**
 * Loads the persisted session once and keeps it in sync with auth events.
 * Mount it once near the root of the app.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getSession()
      .then((s) => active && setSession(s))
      .catch(() => active && setSession(null))
      .finally(() => active && setLoading(false));
    const unsubscribe = onSessionChange((s) => {
      setSession(s);
      setLoading(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({ session, loading }), [session, loading]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/**
 * Reads the current auth session.
 *
 * @throws If used outside {@link SessionProvider}.
 */
export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  return value;
}
