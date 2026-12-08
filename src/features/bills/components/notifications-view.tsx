/**
 * Notifications screen: bills that need action, and the reminders scheduled on this phone.
 * It only displays the plan; scheduling stays in `ReminderSync`.
 * @module features/bills/components/notifications-view
 */
import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, Text } from 'react-native';
import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';
import { ListItem } from '@/components/ui/list-item';
import { toManilaDateString } from '@/lib/dates';
import { useT } from '@/lib/i18n';
import { formatPHP } from '@/lib/money';
import {
  ensureNotificationPermission,
  hasNotificationPermission,
  syncReminders,
} from '@/lib/notifications';
import { colors, fontSize, space } from '@/theme';
import { useBills } from '../hooks/use-bills';
import { billsNeedingAttention } from '../logic/attention';
import { planReminders } from '../logic/reminders';

/** Props for {@link NotificationsView}. */
export interface NotificationsViewProps {
  /** Open the "mark paid" screen for a due bill. */
  onPay: (billId: string, period: string) => void;
}

const STATUS = { overdue: 'Overdue', due_today: 'Due today', due_soon: 'Due soon' } as const;

/** Due bills first, then upcoming reminders. */
export function NotificationsView({ onPay }: NotificationsViewProps) {
  const t = useT();
  const { bills, payments } = useBills();
  const [allowed, setAllowed] = useState(true);

  const check = useCallback(() => {
    void hasNotificationPermission().then(setAllowed);
  }, []);
  useEffect(() => {
    check();
    // The user may change the permission in system settings and come back.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => sub.remove();
  }, [check]);

  const now = new Date();
  const due = billsNeedingAttention(bills, payments, now);
  const reminders = planReminders(bills, payments, now);

  async function turnOn() {
    const granted = await ensureNotificationPermission();
    setAllowed(granted);
    if (granted) await syncReminders(planReminders(bills, payments, new Date()));
  }

  const heading = { fontSize: fontSize.lg, fontWeight: '800', color: colors.text } as const;

  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.sm }}>
      {allowed ? null : (
        <Card>
          <Text style={{ color: colors.text }}>
            {t('Reminders are off. Turn them on to be told before a bill is due.')}
          </Text>
          <Button title="Turn on reminders" onPress={() => void turnOn()} />
        </Card>
      )}
      <Text style={heading}>{t('Needs payment')}</Text>
      {due.length === 0 ? (
        <EmptyState icon="checkmark-done-outline" message="Nothing due right now." />
      ) : null}
      {due.map(({ bill, occurrence, status }) => (
        <Pressable
          key={bill.id}
          accessibilityRole="button"
          onPress={() => onPay(bill.id, occurrence.period)}
        >
          <ListItem
            title={bill.name}
            subtitle={`${t(STATUS[status as keyof typeof STATUS])} · ${occurrence.dueDate}`}
            right={
              <Text
                style={{
                  fontWeight: '800',
                  color: status === 'due_soon' ? colors.warning : colors.danger,
                }}
              >
                {formatPHP(occurrence.amountCentavos)}
              </Text>
            }
          />
        </Pressable>
      ))}
      <Text style={heading}>{t('Scheduled reminders')}</Text>
      {reminders.length === 0 ? (
        <EmptyState icon="notifications-outline" message="No reminders scheduled." />
      ) : null}
      {reminders.map((r) => (
        <ListItem
          key={r.id}
          title={r.title}
          subtitle={`${toManilaDateString(r.fireAt)} · 8:00 AM`}
        />
      ))}
    </ScrollView>
  );
}
