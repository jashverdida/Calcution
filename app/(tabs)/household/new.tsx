import { useRouter } from 'expo-router';
import { EntryForm, useHouseholdEntries } from '@/features/household';

/** Add a household entry, then go back to the list. */
export default function NewEntryScreen() {
  const router = useRouter();
  const { add } = useHouseholdEntries();
  return (
    <EntryForm
      submitLabel="Save entry"
      onSubmit={async (input) => {
        await add(input);
        router.back();
      }}
    />
  );
}
