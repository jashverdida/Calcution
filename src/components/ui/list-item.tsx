/**
 * Card-style list row with a title, optional subtitle and optional right-hand content.
 * @module components/ui/list-item
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { colors, fontSize, radius, space } from '@/theme';

/** Props for {@link ListItem}. */
export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** Rendered on the right (e.g. an amount or a button). */
  right?: ReactNode;
}

/** A row used in lists (members, entries, bills...). */
export function ListItem({ title, subtitle, right }: ListItemProps) {
  return (
    <View
      style={{
        minHeight: 68,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
        padding: space.md,
        marginBottom: space.sm,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: fontSize.md, fontWeight: '700', color: colors.text }}>
          {title}
        </Text>
        {subtitle ? <Text style={{ color: colors.muted }}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}
