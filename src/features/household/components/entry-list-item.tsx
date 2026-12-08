/**
 * One row in the household entry list.
 * @module features/household/components/entry-list-item
 */
import { Pressable, Text } from 'react-native';
import { ListItem } from '@/components/ui/list-item';
import { toManilaDateString } from '@/lib/dates';
import { formatPHP } from '@/lib/money';
import type { HouseholdEntry } from '../types';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link EntryListItem}. */
export interface EntryListItemProps {
  entry: HouseholdEntry;
  /** Display name of the member who added it. */
  memberName: string;
  onPress: () => void;
}

const TYPE_LABELS = { add: 'Added', deduction: 'Deduction', expense: 'Expense' } as const;

/** Row showing category, who/when, an optional note, and the signed amount. */
export function EntryListItem({ entry, memberName, onPress }: EntryListItemProps) {
  const t = useT();
  const incoming = entry.type === 'add';
  const subtitle = [
    `${t(TYPE_LABELS[entry.type])} · ${memberName} · ${toManilaDateString(entry.occurredAt)}`,
    entry.note,
  ]
    .filter(Boolean)
    .join('\n');
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <ListItem
        title={entry.category}
        subtitle={subtitle}
        right={
          <Text style={{ fontWeight: '700', color: incoming ? colors.success : colors.danger }}>
            {incoming ? '+' : '-'}
            {formatPHP(entry.amountCentavos)}
          </Text>
        }
      />
    </Pressable>
  );
}
