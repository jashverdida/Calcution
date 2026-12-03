/**
 * Summary block: all-time balance plus totals for the currently filtered entries.
 * @module features/household/components/balance-header
 */
import { Text, View } from 'react-native';
import { formatPHP } from '@/lib/money';
import type { TypeTotals } from '../logic/balance';

/** Props for {@link BalanceHeader}. */
export interface BalanceHeaderProps {
  /** All-time household balance in centavos (ignores filters). */
  balanceCentavos: number;
  /** Totals for the entries matching the current filters. */
  filteredTotals: TypeTotals;
  /** Number of entries matching the current filters. */
  filteredCount: number;
}

/** Shows the household balance and the totals of what is currently listed. */
export function BalanceHeader({
  balanceCentavos,
  filteredTotals,
  filteredCount,
}: BalanceHeaderProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text>Household balance</Text>
      <Text
        style={{
          fontSize: 32,
          fontWeight: '800',
          color: balanceCentavos < 0 ? '#b91c1c' : '#111827',
        }}
      >
        {formatPHP(balanceCentavos)}
      </Text>
      <Text style={{ color: '#6b7280' }}>
        Shown ({filteredCount}): added {formatPHP(filteredTotals.add)} · deducted{' '}
        {formatPHP(filteredTotals.deduction)} · spent {formatPHP(filteredTotals.expense)}
      </Text>
    </View>
  );
}
