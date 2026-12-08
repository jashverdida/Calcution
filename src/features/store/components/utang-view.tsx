/**
 * Utang overview: who owes how much, biggest first.
 * @module features/store/components/utang-view
 */
import { FlatList, Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';
import { formatPHP } from '@/lib/money';
import { useStoreAccess } from '../hooks/use-store-access';
import { useUtang } from '../hooks/use-utang';
import { customersWithBalances, totalOwed } from '../logic/credit';
import { PrivateStoreNotice } from './private-store-notice';
import { EmptyState, Hero } from '@/components/ui/card';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link UtangView}. */
export interface UtangViewProps {
  onNavigate: (href: string) => void;
}

/** Total owed plus one row per customer. */
export function UtangView({ onNavigate }: UtangViewProps) {
  const t = useT();
  const { canRead, canWrite } = useStoreAccess();
  const { customers, entries, loading, error, reload } = useUtang();
  if (!canRead) return <PrivateStoreNotice />;
  const rows = customersWithBalances(customers, entries);
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.customer.id}
      refreshing={loading}
      onRefresh={reload}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        <View style={{ gap: 8, marginBottom: 12 }}>
          <Hero label="Total utang" value={formatPHP(totalOwed(entries))} />
          {canWrite ? (
            <Button title="Add customer" onPress={() => onNavigate('/store/utang/new')} />
          ) : null}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="people-outline" message="No customers yet." />
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate(`/store/utang/${item.customer.id}`)}
        >
          <ListItem
            title={item.customer.name}
            subtitle={item.customer.note ?? undefined}
            right={
              <Text
                style={{
                  fontWeight: '700',
                  color: item.owedCentavos > 0 ? colors.danger : colors.success,
                }}
              >
                {item.owedCentavos > 0 ? formatPHP(item.owedCentavos) : t('Paid')}
              </Text>
            }
          />
        </Pressable>
      )}
    />
  );
}
