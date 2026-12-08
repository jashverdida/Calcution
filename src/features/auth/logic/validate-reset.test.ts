import { validateReset } from './validate-reset';

describe('validateReset', () => {
  it('accepts a code with spaces and a long enough password', () => {
    expect(validateReset('123 456', 'longenough').valid).toBe(true);
  });

  it('rejects a wrong code and a short password', () => {
    expect(validateReset('12ab', 'short').errors).toEqual({
      code: expect.any(String),
      password: expect.any(String),
    });
  });
});
