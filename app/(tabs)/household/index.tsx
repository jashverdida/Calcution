import { useCallback, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useFamily, useFamilyMembers } from '@/features/family';
import {
  availableMonths,
  BalanceHeader,
  computeBalance,
  EntryListItem,
  filterEntries,
  FilterBar,
  sortNewestFirst,
  totalsByType,
  usedCategories,
  useHouseholdEntries,
  type EntryFilters,
} from '@/features/household';
import { monthKey } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/card';
import { colors } from '@/theme';

/** Household ledger: balance, filters and the list of entries. */
export default function HouseholdScreen() {
  const router = useRouter();
  const { profile } = useFamily();
  const { members } = useFamilyMembers();
  const { entries, loading, error, reload } = useHouseholdEntries();
  const [filters, setFilters] = useState<EntryFilters>(() => ({ month: monthKey(new Date()) }));

  // Reload when coming back from the add/edit screens.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const nameById = useMemo(() => new Map(members.map((m) => [m.id, m.displayName])), [members]);
  const visible = useMemo(
    () => sortNewestFirst(filterEntries(entries, filters)),
    [entries, filters],
  );

  if (!profile) return null;

  return (
    <FlatList
      data={visible}
      keyExtractor={(e) => e.id}
      refreshing={loading}
      onRefresh={reload}
      contentContainerStyle={{ padding: 16, gap: 4 }}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 12 }}>
          <BalanceHeader
            balanceCentavos={computeBalance(entries)}
            filteredTotals={totalsByType(visible)}
            filteredCount={visible.length}
          />
          <Button title="Add entry" onPress={() => router.push('/household/new')} />
          <FilterBar
            filters={filters}
            onChange={setFilters}
            months={availableMonths(entries, new Date())}
            categories={usedCategories(entries)}
          />
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : (
          <EmptyState icon="wallet-outline" message="No entries for these filters." />
        )
      }
      renderItem={({ item }) => (
        <EntryListItem
          entry={item}
          memberName={nameById.get(item.createdBy) ?? 'Former member'}
          onPress={() => router.push(`/household/${item.id}`)}
        />
      )}
    />
  );
}
