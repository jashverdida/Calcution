/**
 * Supabase Auth calls. The only place in the auth feature that talks to the network.
 * @module features/auth/api/auth-api
 */
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Credentials, SignUpResult } from '../types';

/**
 * Creates a new account.
 *
 * @param credentials - Email and password.
 * @returns Whether the user must confirm their email before logging in.
 * @throws If Supabase rejects the signup (e.g. email already registered).
 */
export async function signUp({ email, password }: Credentials): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  return { needsEmailConfirmation: data.session === null };
}

/**
 * Logs in with email and password. The session is persisted automatically.
 *
 * @throws If the credentials are wrong or the email is unconfirmed.
 */
export async function signIn({ email, password }: Credentials): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
}

/** Logs the current user out and clears the stored session. */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

/** Returns the persisted session, or `null` when logged out. */
export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data.session;
}

/**
 * Subscribes to login/logout/token-refresh events.
 *
 * @param callback - Called with the new session (or `null`) on every change.
 * @returns A function that unsubscribes.
 */
export function onSessionChange(callback: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
