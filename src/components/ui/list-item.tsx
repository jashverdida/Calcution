/**
 * Plain list row with a title, optional subtitle and optional right-hand content.
 * @module components/ui/list-item
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/** Props for {@link ListItem}. */
export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** Rendered on the right (e.g. an amount or a button). */
  right?: ReactNode;
}

/** A simple row used in lists (members, entries, bills...). */
export function ListItem({ title, subtitle, right }: ListItemProps) {
  return (
    <View
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <Text style={{ fontSize: 16 }}>{title}</Text>
        {subtitle ? <Text style={{ color: '#6b7280' }}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}
