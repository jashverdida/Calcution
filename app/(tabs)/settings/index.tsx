import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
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
  const [copied, setCopied] = useState(false);
  if (!profile || !family) return null;

  const isAdmin = canManageFamily(profile.role);
  const adminCount = members.filter((m) => m.role === 'admin').length;

  /** Copies the invite code to the clipboard (called when the code is tapped) and briefly shows "Copied!". */
  async function copyCode() {
    await Clipboard.setStringAsync(family!.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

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
      <Text>Invite code (tap to copy)</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Invite code ${family.inviteCode.split('').join(' ')}. Tap to copy`}
        onPress={copyCode}
        style={{ paddingVertical: 12 }}
      >
        <Text
          style={{
            fontSize: 36,
            fontWeight: '800',
            letterSpacing: 6,
            textAlign: 'center',
            fontVariant: ['tabular-nums'],
          }}
        >
          {family.inviteCode}
        </Text>
        <Text style={{ textAlign: 'center', color: '#6b7280' }}>{copied ? 'Copied!' : ' '}</Text>
      </Pressable>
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
