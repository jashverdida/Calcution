import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { signOut, useSession } from '@/features/auth';
import {
  canManageFamily,
  ROLES,
  rotateInviteCode,
  setMemberRole,
  setStoreShared,
  updateDisplayName,
  useFamily,
  useFamilyMembers,
  validateRoleChange,
  type Role,
} from '@/features/family';
import { sendTestNotification } from '@/lib/notifications';
import { useSync } from '@/lib/offline';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListItem } from '@/components/ui/list-item';
import { colors } from '@/theme';
import { LANGUAGES, useLanguage, useT } from '@/lib/i18n';
import { Chip } from '@/components/ui/chip';

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  store_owner: 'Store owner',
  member: 'Member',
};

/** Family settings: invite code, members and roles, store sharing, log out. */
export default function SettingsScreen() {
  const t = useT();
  const { language, setLanguage } = useLanguage();
  const { profile, family, refresh } = useFamily();
  const { members, reload } = useFamilyMembers();
  const { session } = useSession();
  const { status, clearAll } = useSync();
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null); // null = not editing
  if (!profile || !family) return null;

  const isAdmin = canManageFamily(profile.role);
  const adminCount = members.filter((m) => m.role === 'admin').length;

  /** Copies the invite code to the clipboard (called when the code is tapped) and briefly shows "Copied!". */
  async function copyCode() {
    await Clipboard.setStringAsync(family!.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  /** Logs out, first warning if changes have not synced (they would be lost) and wiping the saved copy. */
  function confirmLogout() {
    const waiting = status.pending + status.failed;
    const logout = async () => {
      await clearAll();
      await signOut();
    };
    if (waiting === 0) return void logout();
    Alert.alert(
      'Changes not synced yet',
      `${waiting} change${waiting === 1 ? ' has' : 's have'} not reached the server. If you log out now they will be lost.`,
      [
        { text: 'Stay logged in', style: 'cancel' },
        { text: 'Log out and discard', style: 'destructive', onPress: () => void logout() },
      ],
    );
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
      <Text style={{ fontWeight: '700' }}>{t('Language')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {LANGUAGES.map((l) => (
          <Chip
            key={l.code}
            label={l.name}
            selected={language === l.code}
            onPress={() => setLanguage(l.code)}
          />
        ))}
      </View>

      <Text style={{ fontWeight: '700' }}>{t('Your profile')}</Text>
      {nameDraft === null ? (
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text style={{ fontSize: 22, fontWeight: '700', flexShrink: 1 }}>
            {profile.displayName}
          </Text>
          <Button
            title="Edit"
            variant="secondary"
            onPress={() => setNameDraft(profile.displayName)}
          />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Input label="Your name" value={nameDraft} onChangeText={setNameDraft} autoFocus />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button
              title="Save"
              onPress={() =>
                attempt(async () => {
                  await updateDisplayName(profile.id, nameDraft);
                  setNameDraft(null);
                })
              }
            />
            <Button title="Cancel" variant="secondary" onPress={() => setNameDraft(null)} />
          </View>
        </View>
      )}
      <Text>Email: {session?.user.email ?? ''}</Text>
      <Text>Role: {t(ROLE_LABELS[profile.role])}</Text>

      <Text style={{ fontSize: 20, fontWeight: '700', marginTop: 12 }}>{family.name}</Text>
      <Text>{t('Invite code (tap to copy)')}</Text>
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
        <Text style={{ textAlign: 'center', color: colors.muted }}>{copied ? 'Copied!' : ' '}</Text>
      </Pressable>
      {isAdmin ? (
        <Button
          title="New invite code"
          variant="secondary"
          onPress={() => attempt(rotateInviteCode)}
        />
      ) : null}

      <Text style={{ fontWeight: '700', marginTop: 12 }}>{t('Members')}</Text>
      {members.map((m) => (
        <View key={m.id}>
          <ListItem title={m.displayName} subtitle={t(ROLE_LABELS[m.role])} />
          {isAdmin ? (
            <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
              {ROLES.filter((r) => r !== m.role).map((r) => (
                <Button
                  key={r}
                  title={`→ ${t(ROLE_LABELS[r])}`}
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
          <Text style={{ flexShrink: 1 }}>{t('Share Store data with the family (read-only)')}</Text>
          <Switch
            value={family.storeSharedWithFamily}
            onValueChange={(v) => attempt(() => setStoreShared(family.id, v))}
          />
        </View>
      ) : null}

      <Button
        title="Send test notification"
        variant="secondary"
        onPress={async () => {
          const ok = await sendTestNotification();
          Alert.alert(
            ok ? 'Sent' : 'Notifications are off',
            ok
              ? 'You should see a notification in a few seconds.'
              : 'Allow notifications for this app in system settings.',
          );
        }}
      />
      <Button title="Log out" onPress={confirmLogout} />
    </ScrollView>
  );
}
