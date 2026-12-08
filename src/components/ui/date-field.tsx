/**
 * A date input that opens the phone's calendar. The value stays a `YYYY-MM-DD` string; it is
 * converted from and to the picker's local calendar parts, so the time zone never shifts the day.
 * @module components/ui/date-field
 */
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fontSize, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link DateField}. */
export interface DateFieldProps {
  label: string;
  /** `YYYY-MM-DD`. */
  value: string;
  onChange: (value: string) => void;
  /** Latest day that can be picked, `YYYY-MM-DD`. */
  max?: string;
  error?: string;
}

const toDate = (text: string): Date => {
  const [y, m, d] = text.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d, 12) : new Date();
};
const toText = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');

/** Labelled button showing the date; tapping it opens the calendar. */
export function DateField({ label, value, onChange, max, error }: DateFieldProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Text style={{ fontWeight: '600', color: colors.text }}>{t(label)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={() => setOpen((o) => !o)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          minHeight: 54,
          paddingHorizontal: space.md,
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : colors.border,
          borderRadius: radius.md,
        }}
      >
        <Ionicons name="calendar-outline" size={20} color={colors.muted} />
        <Text style={{ fontSize: fontSize.md, color: colors.text }}>
          {toDate(value).toDateString()}
        </Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={toDate(value)}
          mode="date"
          maximumDate={max ? toDate(max) : undefined}
          onValueChange={(_event, date) => {
            // Android's dialog closes itself; the iOS calendar stays until tapped away.
            if (Platform.OS === 'android') setOpen(false);
            onChange(toText(date));
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </View>
  );
}
