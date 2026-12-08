import { useCallback, useMemo } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { BillListItem, billStatus, currentOccurrence, useBills, type Bill } from '@/features/bills';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/card';
import { colors } from '@/theme';

/** Bills & installments, soonest due first. */
export default function BillsScreen() {
  const router = useRouter();
  const { bills, payments, loading, error, reload } = useBills();

  // Reload when coming back from the add/edit/pay screens.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const rows = useMemo(() => {
    const now = new Date();
    return bills
      .map((bill) => {
        const occurrence = currentOccurrence(bill, payments, now);
        return { bill, occurrence, status: occurrence ? billStatus(occurrence, now) : null };
      })
      .sort((a, b) => {
        // Active bills with something due first (by date); finished/inactive last.
        const rank = (r: { bill: Bill; occurrence: { dueDate: string } | null }) =>
          r.bill.active && r.occurrence ? r.occurrence.dueDate : '9999-99-99';
        return rank(a).localeCompare(rank(b)) || a.bill.name.localeCompare(b.bill.name);
      });
  }, [bills, payments]);

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.bill.id}
      refreshing={loading}
      onRefresh={reload}
      contentContainerStyle={{ padding: 16, gap: 4 }}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 12 }}>
          <Button title="Add bill" onPress={() => router.push('/bills/new')} />
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : (
          <EmptyState
            icon="receipt-outline"
            message="No bills yet. Add WiFi, electricity, water..."
          />
        )
      }
      renderItem={({ item }) => (
        <BillListItem
          bill={item.bill}
          occurrence={item.occurrence}
          status={item.status}
          onOpen={() => router.push(`/bills/${item.bill.id}`)}
          onMarkPaid={() =>
            item.occurrence &&
            router.push({
              pathname: '/bills/pay',
              params: { billId: item.bill.id, period: item.occurrence.period },
            })
          }
        />
      )}
    />
  );
}
