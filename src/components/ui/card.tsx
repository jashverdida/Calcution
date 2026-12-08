/**
 * Containers shared by the screens: a card, a big summary figure and an empty-list message.
 * @module components/ui/card
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fontSize, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

/** A white rounded box that groups related content. */
export function Card({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        gap: space.md,
        padding: space.lg,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
      }}
    >
      {children}
    </View>
  );
}

/** Props for {@link Hero}. */
export interface HeroProps {
  /** What the figure is, e.g. "Household balance". */
  label: string;
  /** Already formatted, e.g. "₱1,250.00". */
  value: string;
  /** Extra lines under the figure. */
  children?: ReactNode;
}

/** The green summary box at the top of a screen. */
export function Hero({ label, value, children }: HeroProps) {
  const t = useT();
  return (
    <View
      style={{
        gap: space.xs,
        padding: space.xl,
        backgroundColor: colors.primary,
        borderRadius: radius.lg,
      }}
    >
      <Text style={{ color: colors.primarySoft, fontWeight: '600' }}>{t(label)}</Text>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{ fontSize: 36, fontWeight: '800', color: colors.onPrimary }}
      >
        {value}
      </Text>
      {children}
    </View>
  );
}

/** Props for {@link EmptyState}. */
export interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  message: string;
}

/** Shown in place of a list that has nothing in it. */
export function EmptyState({ icon, message }: EmptyStateProps) {
  const t = useT();
  return (
    <View style={{ alignItems: 'center', gap: space.sm, padding: space.xxl }}>
      <Ionicons name={icon} size={48} color={colors.border} />
      <Text style={{ fontSize: fontSize.md, textAlign: 'center', color: colors.muted }}>
        {t(message)}
      </Text>
    </View>
  );
}
