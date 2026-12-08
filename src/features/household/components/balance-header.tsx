/**
 * Summary block: all-time balance plus totals for the currently filtered entries.
 * @module features/household/components/balance-header
 */
import { Text } from 'react-native';
import { formatPHP } from '@/lib/money';
import type { TypeTotals } from '../logic/balance';
import { Hero } from '@/components/ui/card';
import { colors } from '@/theme';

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
    <Hero label="Household balance" value={formatPHP(balanceCentavos)}>
      <Text style={{ color: colors.onPrimary }}>
        Shown ({filteredCount}): added {formatPHP(filteredTotals.add)} · deducted{' '}
        {formatPHP(filteredTotals.deduction)} · spent {formatPHP(filteredTotals.expense)}
      </Text>
    </Hero>
  );
}
