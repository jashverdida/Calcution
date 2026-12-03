/**
 * Public API of the family feature. Other features and routes import only from here.
 * @module features/family
 */
export {
  createFamily,
  joinFamily,
  rotateInviteCode,
  setMemberRole,
  setStoreShared,
  updateDisplayName,
} from './api/family-api';
export { ConnectionProblem } from './components/connection-problem';
export { FamilyProvider, useFamily } from './hooks/use-family';
export { useFamilyMembers } from './hooks/use-family-members';
export { isValidInviteCode, normalizeInviteCode } from './logic/normalize-invite-code';
export { canManageFamily, validateRoleChange } from './logic/role-rules';
export { ROLES } from './types';
export type { Family, Profile, Role } from './types';
