/**
 * Types for the auth feature.
 * @module features/auth/types
 */

/** Email + password pair entered on the login and signup screens. */
export interface Credentials {
  email: string;
  password: string;
}

/** Result of validating {@link Credentials}; `errors` is keyed by field name. */
export interface CredentialsValidation {
  valid: boolean;
  errors: { email?: string; password?: string };
}

/** Outcome of a signup attempt. */
export interface SignUpResult {
  /** True when Supabase requires the user to confirm their email before logging in. */
  needsEmailConfirmation: boolean;
}
