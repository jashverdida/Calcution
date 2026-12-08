import { validateCredentials, validateLogin } from './validate-credentials';

describe('validateCredentials', () => {
  it('accepts a valid email and password', () => {
    expect(validateCredentials({ email: ' mama@example.com ', password: 'longenough' })).toEqual({
      valid: true,
      errors: {},
    });
  });

  it('rejects empty and malformed emails', () => {
    expect(validateCredentials({ email: '', password: 'longenough' }).errors.email).toBe(
      'Email is required',
    );
    expect(
      validateCredentials({ email: 'not-an-email', password: 'longenough' }).errors.email,
    ).toBe('Enter a valid email address');
  });

  it('rejects short passwords', () => {
    const result = validateCredentials({ email: 'a@b.co', password: '1234567' });
    expect(result.valid).toBe(false);
    expect(result.errors.password).toMatch(/at least 8/);
  });
});

describe('validateLogin', () => {
  it('accepts a short existing password', () => {
    expect(validateLogin({ email: 'a@b.co', password: '1234567' }).valid).toBe(true);
  });

  it('still requires an email and a password', () => {
    expect(validateLogin({ email: '', password: '' }).errors).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
  });
});
