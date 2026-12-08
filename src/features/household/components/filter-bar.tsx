/**
 * Filter chips for the household list: month, type, member and category.
 * @module features/household/components/filter-bar
 */
import { ScrollView, Text, View } from 'react-native';
import { Chip } from '@/components/ui/chip';
import { ENTRY_TYPES, type EntryFilters } from '../types';
import { useT } from '@/lib/i18n';

/** Props for {@link FilterBar}. */
export interface FilterBarProps {
  filters: EntryFilters;
  onChange: (filters: EntryFilters) => void;
  /** Month keys (`YYYY-MM`) to offer, newest first. */
  months: string[];
  /** When provided, a Member row is shown. The household screen omits it (entries show their owner). */
  members?: { id: string; name: string }[];
  categories: string[];
}

const TYPE_LABELS = { add: 'Added', deduction: 'Deduction', expense: 'Expense' } as const;

/** One horizontally scrolling row of chips; selecting the active chip again clears it. */
function Row<T extends string>(props: {
  label: string;
  options: { value: T; label: string }[];
  value: T | undefined;
  onSelect: (value: T | undefined) => void;
}) {
  const t = useT();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '600' }}>{t(props.label)}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <Chip
          label={t('All')}
          selected={props.value === undefined}
          onPress={() => props.onSelect(undefined)}
        />
        {props.options.map((o) => (
          <Chip
            key={o.value}
            label={props.label === 'Type' ? t(o.label) : o.label}
            selected={props.value === o.value}
            onPress={() => props.onSelect(props.value === o.value ? undefined : o.value)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

/** Filter controls for the entry list. */
export function FilterBar({ filters, onChange, months, members, categories }: FilterBarProps) {
  return (
    <View style={{ gap: 8 }}>
      <Row
        label="Month"
        options={months.map((m) => ({ value: m, label: m }))}
        value={filters.month}
        onSelect={(month) => onChange({ ...filters, month })}
      />
      <Row
        label="Type"
        options={ENTRY_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] }))}
        value={filters.type}
        onSelect={(type) => onChange({ ...filters, type })}
      />
      {members && members.length > 0 ? (
        <Row
          label="Member"
          options={members.map((m) => ({ value: m.id, label: m.name }))}
          value={filters.memberId}
          onSelect={(memberId) => onChange({ ...filters, memberId })}
        />
      ) : null}
      <Row
        label="Category"
        options={categories.map((c) => ({ value: c, label: c }))}
        value={filters.category}
        onSelect={(category) => onChange({ ...filters, category })}
      />
    </View>
  );
}
