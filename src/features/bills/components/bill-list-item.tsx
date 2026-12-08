/**
 * One bill in the Bills list: next due date, amount, status and a "Mark paid" button.
 * @module features/bills/components/bill-list-item
 */
import { Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';
import { formatPHP } from '@/lib/money';
import type { Bill, BillOccurrence, BillStatus } from '../types';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link BillListItem}. */
export interface BillListItemProps {
  bill: Bill;
  /** The earliest unpaid due date, or `null` if everything is paid. */
  occurrence: BillOccurrence | null;
  status: BillStatus | null;
  onOpen: () => void;
  onMarkPaid: () => void;
}

const STATUS_LABELS: Record<BillStatus, string> = {
  paid: 'Paid',
  overdue: 'Overdue',
  due_today: 'Due today',
  due_soon: 'Due soon',
  upcoming: 'Upcoming',
};

/** List row; tapping it opens the bill, the button records a payment. */
export function BillListItem({ bill, occurrence, status, onOpen, onMarkPaid }: BillListItemProps) {
  const t = useT();
  const progress =
    occurrence?.installmentNumber != null
      ? ` · ${occurrence.installmentNumber}/${bill.totalInstallments}`
      : '';
  const subtitle = occurrence
    ? `${t(STATUS_LABELS[status ?? 'upcoming'])} · due ${occurrence.dueDate} · ${formatPHP(occurrence.amountCentavos)}${progress}`
    : bill.kind === 'installment'
      ? 'All installments paid'
      : 'Nothing due';
  const title = bill.active ? bill.name : `${bill.name} (inactive)`;
  return (
    <Pressable accessibilityRole="button" onPress={onOpen}>
      <ListItem
        title={title}
        subtitle={subtitle}
        right={
          occurrence ? (
            <View style={{ minWidth: 110 }}>
              <Button title="Mark paid" variant="secondary" onPress={onMarkPaid} />
            </View>
          ) : (
            <Text style={{ color: colors.success, fontWeight: '700' }}>{t('Done')}</Text>
          )
        }
      />
    </Pressable>
  );
}
