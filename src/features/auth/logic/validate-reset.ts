/**
 * Pure validation for choosing a new password with an emailed code.
 * @module features/auth/logic/validate-reset
 */
import { MIN_PASSWORD_LENGTH } from './validate-credentials';

/** Result of {@link validateReset}. */
export interface ResetValidation {
  valid: boolean;
  errors: { code?: string; password?: string };
}

/**
 * Checks the emailed code and the new password.
 *
 * @param code - Code from the email (spaces are ignored). Supabase codes are 6 to 10 digits.
 * @param password - The new password.
 * @example validateReset('123 456', 'longenough').valid // true
 */
export function validateReset(code: string, password: string): ResetValidation {
  const errors: ResetValidation['errors'] = {};
  if (!/^\d{6,10}$/.test(code.replace(/\s/g, ''))) errors.code = 'Enter the code from the email';
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
