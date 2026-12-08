/**
 * Profit summary with a Day / Week / Month switch and a calendar to pick the period.
 * @module features/store/components/profit-view
 */
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { formatPHP } from '@/lib/money';
import { useProfit } from '../hooks/use-profit';
import { useStoreAccess } from '../hooks/use-store-access';
import { todayAnchor } from '../logic/periods';
import type { PeriodKind } from '../types';
import { PeriodCalendar } from './period-calendar';
import { PrivateStoreNotice } from './private-store-notice';
import { Card, Hero } from '@/components/ui/card';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

const KINDS: { kind: PeriodKind; label: string }[] = [
  { kind: 'day', label: 'Day' },
  { kind: 'week', label: 'Week' },
  { kind: 'month', label: 'Month' },
];

function Line({ label, centavos, bold }: { label: string; centavos: number; bold?: boolean }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
      <Text style={{ fontWeight: bold ? '800' : '400', fontSize: bold ? 18 : 16 }}>{t(label)}</Text>
      <Text
        style={{
          fontWeight: bold ? '800' : '600',
          fontSize: bold ? 18 : 16,
          color: bold && centavos < 0 ? colors.danger : colors.text,
        }}
      >
        {formatPHP(centavos)}
      </Text>
    </View>
  );
}

/** Revenue, cost, gross profit, expenses and net profit for the chosen period. */
export function ProfitView() {
  const t = useT();
  const { canRead } = useStoreAccess();
  const [kind, setKind] = useState<PeriodKind>('day');
  const [anchor, setAnchor] = useState(() => todayAnchor(new Date()));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const { summary, label, loading, error } = useProfit(kind, anchor);
  if (!canRead) return <PrivateStoreNotice />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {KINDS.map((k) => (
          <Chip
            key={k.kind}
            label={t(k.label)}
            selected={kind === k.kind}
            onPress={() => setKind(k.kind)}
          />
        ))}
      </View>
      <Button
        title={`📅  ${label}`}
        variant="secondary"
        onPress={() => setCalendarOpen((open) => !open)}
      />
      {calendarOpen ? (
        <PeriodCalendar
          key={kind}
          kind={kind}
          anchor={anchor}
          today={todayAnchor(new Date())}
          onSelect={(date) => {
            setAnchor(date);
            setCalendarOpen(false);
          }}
        />
      ) : null}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      {loading ? <Text>Loading...</Text> : null}
      <Hero label="Net profit" value={formatPHP(summary.netProfit)} />
      <Card>
        <Line label="Sales (revenue)" centavos={summary.revenue} />
        <Line label="Cost of goods" centavos={-summary.cost} />
        <Line label="Gross profit" centavos={summary.grossProfit} bold />
        <Line label="Store expenses" centavos={-summary.expenses} />
        <Line label="Net profit" centavos={summary.netProfit} bold />
        <Text style={{ color: colors.muted }}>
          {summary.saleCount} sales · {summary.itemCount} pieces
        </Text>
      </Card>
    </ScrollView>
  );
}
