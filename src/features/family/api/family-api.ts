/**
 * Supabase queries and RPC calls for families and profiles.
 * Row shapes are snake_case (database); everything returned is camelCase (app).
 * @module features/family/api/family-api
 */
import { supabase } from '@/lib/supabase';
import type { Family, Profile, Role } from '../types';

interface FamilyRow {
  id: string;
  name: string;
  invite_code: string;
  store_shared_with_family: boolean;
}

interface ProfileRow {
  id: string;
  family_id: string;
  display_name: string;
  role: Role;
}

const FAMILY_COLUMNS = 'id, name, invite_code, store_shared_with_family';
const PROFILE_COLUMNS = 'id, family_id, display_name, role';

function toFamily(row: FamilyRow): Family {
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.invite_code,
    storeSharedWithFamily: row.store_shared_with_family,
  };
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    familyId: row.family_id,
    displayName: row.display_name,
    role: row.role,
  };
}

/** Unwraps a Supabase result, throwing the server's message on error. */
function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

/**
 * Loads a user's profile.
 *
 * @param userId - Supabase auth user id.
 * @returns The profile, or `null` if the user has not created/joined a family yet.
 */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const row = check(
    await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle<ProfileRow>(),
  );
  return row ? toProfile(row) : null;
}

/** Loads a family by id (RLS only returns the caller's own family). */
export async function fetchFamily(familyId: string): Promise<Family> {
  const row = check(
    await supabase.from('families').select(FAMILY_COLUMNS).eq('id', familyId).single<FamilyRow>(),
  );
  return toFamily(row);
}

/** Lists everyone in the caller's family, oldest member first. */
export async function fetchMembers(): Promise<Profile[]> {
  const rows = check(
    await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .order('created_at', { ascending: true })
      .returns<ProfileRow[]>(),
  );
  return rows.map(toProfile);
}

/**
 * Creates a family and makes the caller its admin.
 *
 * @param name - Family name.
 * @param displayName - How the caller appears to the family.
 */
export async function createFamily(name: string, displayName: string): Promise<Family> {
  const row = check(
    await supabase.rpc('create_family', { p_name: name, p_display_name: displayName }),
  ) as FamilyRow;
  return toFamily(row);
}

/**
 * Joins an existing family as a regular member.
 *
 * @param code - Invite code (any case; separators ignored).
 * @param displayName - How the caller appears to the family.
 * @throws With "Invalid invite code" if no family matches.
 */
export async function joinFamily(code: string, displayName: string): Promise<void> {
  check(await supabase.rpc('join_family', { p_code: code, p_display_name: displayName }));
}

/** Admin only. Replaces the invite code and returns the new one. */
export async function rotateInviteCode(): Promise<string> {
  return check(await supabase.rpc('rotate_invite_code')) as string;
}

/** Admin only. Changes a member's role (the server refuses to remove the last admin). */
export async function setMemberRole(userId: string, role: Role): Promise<void> {
  check(await supabase.rpc('set_member_role', { p_user_id: userId, p_role: role }));
}

/** Admin only. Turns read-only sharing of Store data with the whole family on or off. */
export async function setStoreShared(familyId: string, shared: boolean): Promise<void> {
  check(
    await supabase.from('families').update({ store_shared_with_family: shared }).eq('id', familyId),
  );
}

/**
 * Changes the caller's own display name (the only profile column a member may edit).
 *
 * @param userId - The caller's user id.
 * @param displayName - New name; must not be blank.
 * @throws If the name is blank or the update is refused.
 */
export async function updateDisplayName(userId: string, displayName: string): Promise<void> {
  const name = displayName.trim();
  if (name.length === 0) throw new Error('Name cannot be blank');
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: name })
    .eq('id', userId)
    .select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('Could not update your name');
}
