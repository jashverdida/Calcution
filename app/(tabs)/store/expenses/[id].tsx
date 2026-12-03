import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ExpenseForm, useStoreAccess, useStoreExpenses } from '@/features/store';
import { Button } from '@/components/ui/button';

/** Edit or delete a store expense. */
export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { expenses, loading, edit, remove } = useStoreExpenses();
  const expense = expenses.find((e) => e.id === id);
  if (loading) return null;
  if (!canWrite)
    return <Text style={{ padding: 16 }}>Only the store owner can edit expenses.</Text>;
  if (!expense) return <Text style={{ padding: 16 }}>Expense not found.</Text>;
  return (
    <View style={{ flex: 1 }}>
      <ExpenseForm
        initial={expense}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await edit(expense.id, input);
          router.back();
        }}
      />
      <View style={{ padding: 16 }}>
        <Button
          title="Delete expense"
          variant="secondary"
          onPress={() =>
            Alert.alert('Delete this expense?', undefined, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                  remove(expense.id)
                    .then(() => router.back())
                    .catch((e) =>
                      Alert.alert('Could not delete', e instanceof Error ? e.message : 'Try again'),
                    ),
              },
            ])
          }
        />
      </View>
    </View>
  );
}
