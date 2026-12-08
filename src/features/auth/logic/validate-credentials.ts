/**
 * Pure validation for login/signup input. No network, no React.
 * @module features/auth/logic/validate-credentials
 */
import type { Credentials, CredentialsValidation } from '../types';

/** Minimum password length accepted by the app (Supabase's own minimum is 6). */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Validates an email and password before sending them to Supabase.
 *
 * @param credentials - Raw values typed by the user (email is trimmed first).
 * @returns `valid` plus a human-readable message per invalid field.
 * @example
 * validateCredentials({ email: 'a@b.co', password: 'short' }).errors.password // 'Password must be at least 8 characters'
 */
export function validateCredentials(credentials: Credentials): CredentialsValidation {
  const errors: CredentialsValidation['errors'] = {};
  const email = credentials.email.trim();

  if (email.length === 0) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address';
  }

  if (credentials.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Validates the login form. Only checks that a password was typed: the length rule is for new
 * passwords, and applying it here would lock out accounts that already have a shorter one.
 *
 * @param credentials - Raw values typed by the user.
 * @returns `valid` plus a human-readable message per invalid field.
 * @example validateLogin({ email: 'a@b.co', password: '1234567' }).valid // true
 */
export function validateLogin(credentials: Credentials): CredentialsValidation {
  const { email } = validateCredentials(credentials).errors;
  const errors: CredentialsValidation['errors'] = {};
  if (email) errors.email = email;
  if (!credentials.password) errors.password = 'Password is required';
  return { valid: Object.keys(errors).length === 0, errors };
}
