/**
 * Calendar for choosing the profit period: tap a day (its whole week is marked in Week mode), or
 * a month in Month mode. Future dates cannot be picked.
 * @module features/store/components/period-calendar
 */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card } from '@/components/ui/card';
import { colors, fontSize, radius, space } from '@/theme';
import { startOfWeek } from '@/lib/dates';
import { monthGrid, shiftAnchor } from '../logic/periods';
import type { PeriodKind } from '../types';

/** Props for {@link PeriodCalendar}. */
export interface PeriodCalendarProps {
  kind: PeriodKind;
  /** Selected date, `YYYY-MM-DD`. */
  anchor: string;
  /** Today, `YYYY-MM-DD`. */
  today: string;
  onSelect: (date: string) => void;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** One tappable cell. */
function Cell(props: {
  label: string;
  width: `${number}%`;
  selected: boolean;
  disabled: boolean;
  faded?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.selected, disabled: props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={{
        width: props.width,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.md,
        backgroundColor: props.selected ? colors.primary : 'transparent',
        opacity: props.disabled ? 0.25 : props.faded ? 0.45 : 1,
      }}
    >
      <Text
        style={{
          fontSize: fontSize.md,
          fontWeight: props.selected ? '800' : '500',
          color: props.selected ? colors.onPrimary : colors.text,
        }}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

/** Header to move between months (or years) and the grid. */
export function PeriodCalendar({ kind, anchor, today, onSelect }: PeriodCalendarProps) {
  const [shown, setShown] = useState(anchor.slice(0, 7));
  const year = shown.slice(0, 4);
  const byMonth = kind === 'month';

  function move(delta: number) {
    setShown(shiftAnchor('month', `${shown}-01`, byMonth ? delta * 12 : delta).slice(0, 7));
  }

  const arrow = (name: 'chevron-back' | 'chevron-forward', delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Earlier' : 'Later'}
      hitSlop={12}
      onPress={() => move(delta)}
      style={{ padding: space.sm }}
    >
      <Ionicons name={name} size={24} color={colors.primary} />
    </Pressable>
  );

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {arrow('chevron-back', -1)}
        <Text style={{ fontSize: fontSize.lg, fontWeight: '800', color: colors.text }}>
          {byMonth ? year : `${MONTHS[Number(shown.slice(5)) - 1]} ${year}`}
        </Text>
        {arrow('chevron-forward', 1)}
      </View>
      {byMonth ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {MONTHS.map((label, i) => {
            const key = `${year}-${String(i + 1).padStart(2, '0')}`;
            return (
              <Cell
                key={key}
                label={label}
                width="25%"
                selected={anchor.startsWith(key)}
                disabled={key > today.slice(0, 7)}
                onPress={() => onSelect(`${key}-01`)}
              />
            );
          })}
        </View>
      ) : (
        <View>
          <View style={{ flexDirection: 'row' }}>
            {WEEKDAYS.map((d) => (
              <Text key={d} style={{ width: '14.28%', textAlign: 'center', color: colors.muted }}>
                {d}
              </Text>
            ))}
          </View>
          {monthGrid(shown).map((week) => (
            <View key={week[0]} style={{ flexDirection: 'row' }}>
              {week.map((date) => (
                <Cell
                  key={date}
                  label={String(Number(date.slice(8)))}
                  width="14.28%"
                  selected={
                    kind === 'week' ? startOfWeek(date) === startOfWeek(anchor) : date === anchor
                  }
                  disabled={date > today}
                  faded={!date.startsWith(shown)}
                  onPress={() => onSelect(date)}
                />
              ))}
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}
