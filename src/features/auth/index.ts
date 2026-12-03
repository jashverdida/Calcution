/**
 * Public API of the auth feature. Other features and routes import only from here.
 * @module features/auth
 */
export { signIn, signOut, signUp } from './api/auth-api';
export { SessionProvider, useSession } from './hooks/use-session';
export { validateCredentials } from './logic/validate-credentials';
export type { Credentials, CredentialsValidation, SignUpResult } from './types';
