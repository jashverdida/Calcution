import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { ExpenseForm, useStoreAccess, useStoreExpenses } from '@/features/store';

export default function NewExpenseScreen() {
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { add } = useStoreExpenses();
  if (!canWrite) return <Text style={{ padding: 16 }}>Only the store owner can add expenses.</Text>;
  return (
    <ExpenseForm
      submitLabel="Save expense"
      onSubmit={async (input) => {
        await add(input);
        router.back();
      }}
    />
  );
}
