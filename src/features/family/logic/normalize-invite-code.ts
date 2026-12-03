/**
 * Invite code helpers. Codes are 8 characters from an alphabet without look-alikes (no 0/O/1/I).
 * @module features/family/logic/normalize-invite-code
 */

/** Length of every invite code. */
export const INVITE_CODE_LENGTH = 8;

/**
 * Cleans user-typed input: removes spaces/dashes/symbols and upper-cases it.
 *
 * @example normalizeInviteCode(' abcd-2345 ') // 'ABCD2345'
 */
export function normalizeInviteCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/**
 * Checks that a (normalized) code has the right shape: exactly 8 letters/digits.
 * It does not check the alphabet or that the family exists; the server does that and
 * answers "Invalid invite code", which is clearer than rejecting look-alike characters here.
 *
 * @example isValidInviteCode('ABCD2345') // true
 */
export function isValidInviteCode(code: string): boolean {
  return new RegExp(`^[A-Z0-9]{${INVITE_CODE_LENGTH}}$`).test(code);
}
