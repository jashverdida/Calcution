/**
 * Store expenses list. Tap an expense to edit it (store owner only).
 * @module features/store/components/expenses-view
 */
import { FlatList, Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';
import { toManilaDateString } from '@/lib/dates';
import { formatPHP } from '@/lib/money';
import { useStoreAccess } from '../hooks/use-store-access';
import { useStoreExpenses } from '../hooks/use-store-expenses';
import { PrivateStoreNotice } from './private-store-notice';
import { EmptyState } from '@/components/ui/card';
import { colors } from '@/theme';

/** Props for {@link ExpensesView}. */
export interface ExpensesViewProps {
  onNavigate: (href: string) => void;
}

/** Newest-first list of store expenses. */
export function ExpensesView({ onNavigate }: ExpensesViewProps) {
  const { canRead, canWrite } = useStoreAccess();
  const { expenses, loading, error, reload } = useStoreExpenses();
  if (!canRead) return <PrivateStoreNotice />;
  return (
    <FlatList
      data={expenses}
      keyExtractor={(e) => e.id}
      refreshing={loading}
      onRefresh={reload}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        <View style={{ gap: 8, marginBottom: 12 }}>
          {canWrite ? (
            <Button title="Add expense" onPress={() => onNavigate('/store/expenses/new')} />
          ) : null}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="cash-outline" message="No store expenses yet." />
      }
      renderItem={({ item }) => (
        <Pressable
          disabled={!canWrite}
          accessibilityRole="button"
          onPress={() => onNavigate(`/store/expenses/${item.id}`)}
        >
          <ListItem
            title={item.category}
            subtitle={[toManilaDateString(item.occurredAt), item.note].filter(Boolean).join(' · ')}
            right={<Text style={{ fontWeight: '700' }}>{formatPHP(item.amountCentavos)}</Text>}
          />
        </Pressable>
      )}
    />
  );
}
