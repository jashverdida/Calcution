import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFamily } from '@/features/family';
import { canEditEntry, EntryForm, useHouseholdEntries } from '@/features/household';
import { Button } from '@/components/ui/button';

/** Edit or delete an entry. Read-only unless you created it or are an admin. */
export default function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useFamily();
  const { entries, loading, edit, remove } = useHouseholdEntries();

  const entry = entries.find((e) => e.id === id);
  if (!profile || loading) return null;
  if (!entry) return <Text style={{ padding: 16 }}>Entry not found.</Text>;

  if (!canEditEntry(entry, profile.id, profile.role)) {
    return (
      <Text style={{ padding: 16 }}>
        Only the member who added this entry or an admin can edit it.
      </Text>
    );
  }

  function confirmDelete() {
    Alert.alert('Delete entry?', 'This removes it from the household balance.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove(entry!.id);
            router.back();
          } catch (e) {
            Alert.alert('Could not delete', e instanceof Error ? e.message : 'Try again');
          }
        },
      },
    ]);
  }

  return (
    <View style={{ flex: 1 }}>
      <EntryForm
        initial={entry}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await edit(entry.id, input);
          router.back();
        }}
      />
      <View style={{ padding: 16 }}>
        <Button title="Delete entry" variant="secondary" onPress={confirmDelete} />
      </View>
    </View>
  );
}
