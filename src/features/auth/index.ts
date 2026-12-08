/**
 * Public API of the auth feature. Other features and routes import only from here.
 * @module features/auth
 */
export { requestPasswordReset, resetPassword, signIn, signOut, signUp } from './api/auth-api';
export { AuthScreen } from './components/auth-screen';
export { SessionProvider, useSession } from './hooks/use-session';
export { validateCredentials, validateLogin } from './logic/validate-credentials';
export { validateReset } from './logic/validate-reset';
export type { Credentials, CredentialsValidation, SignUpResult } from './types';
