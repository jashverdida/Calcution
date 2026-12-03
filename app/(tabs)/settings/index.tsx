import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import { signOut } from '@/features/auth';
import {
  canManageFamily,
  ROLES,
  rotateInviteCode,
  setMemberRole,
  setStoreShared,
  useFamily,
  useFamilyMembers,
  validateRoleChange,
  type Role,
} from '@/features/family';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  store_owner: 'Store owner',
  member: 'Member',
};

/** Family settings: invite code, members and roles, store sharing, log out. */
export default function SettingsScreen() {
  const { profile, family, refresh } = useFamily();
  const { members, reload } = useFamilyMembers();
  if (!profile || !family) return null;

  const isAdmin = canManageFamily(profile.role);
  const adminCount = members.filter((m) => m.role === 'admin').length;

  async function attempt(action: () => Promise<unknown>) {
    try {
      await action();
      await Promise.all([refresh(), reload()]);
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    }
  }

  function changeRole(userId: string, targetRole: Role, newRole: Role) {
    const check = validateRoleChange({ actorRole: profile!.role, targetRole, newRole, adminCount });
    if (!check.allowed) return Alert.alert('Not allowed', check.reason);
    return attempt(() => setMemberRole(userId, newRole));
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>{family.name}</Text>
      <Text>Invite code: {family.inviteCode}</Text>
      {isAdmin ? (
        <Button
          title="New invite code"
          variant="secondary"
          onPress={() => attempt(rotateInviteCode)}
        />
      ) : null}

      <Text style={{ fontWeight: '700', marginTop: 12 }}>Members</Text>
      {members.map((m) => (
        <View key={m.id}>
          <ListItem title={m.displayName} subtitle={ROLE_LABELS[m.role]} />
          {isAdmin ? (
            <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
              {ROLES.filter((r) => r !== m.role).map((r) => (
                <Button
                  key={r}
                  title={`Make ${ROLE_LABELS[r]}`}
                  variant="secondary"
                  onPress={() => changeRole(m.id, m.role, r)}
                />
              ))}
            </View>
          ) : null}
        </View>
      ))}

      {isAdmin ? (
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text style={{ flexShrink: 1 }}>Share Store data with the family (read-only)</Text>
          <Switch
            value={family.storeSharedWithFamily}
            onValueChange={(v) => attempt(() => setStoreShared(family.id, v))}
          />
        </View>
      ) : null}

      <Button title="Log out" onPress={() => void signOut()} />
    </ScrollView>
  );
}
