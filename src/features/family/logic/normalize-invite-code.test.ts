import { isValidInviteCode, normalizeInviteCode } from './normalize-invite-code';

describe('normalizeInviteCode', () => {
  it('strips separators and upper-cases', () => {
    expect(normalizeInviteCode(' abcd-2345 ')).toBe('ABCD2345');
  });
});

describe('isValidInviteCode', () => {
  it('accepts 8 chars from the allowed alphabet', () => {
    expect(isValidInviteCode('ABCD2345')).toBe(true);
  });
  it('rejects wrong length and look-alike characters', () => {
    expect(isValidInviteCode('ABCD234')).toBe(false);
    expect(isValidInviteCode('ABCD23450')).toBe(false);
    expect(isValidInviteCode('ABCD234O')).toBe(false);
    expect(isValidInviteCode('ABCD2341')).toBe(false);
  });
});
