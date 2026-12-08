/**
 * Four-per-row icon buttons leading to the other Store screens.
 * @module features/store/components/shortcut-grid
 */
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

/** One destination. */
export interface Shortcut {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: string;
}

/** Props for {@link ShortcutGrid}. */
export interface ShortcutGridProps {
  shortcuts: Shortcut[];
  onNavigate: (href: string) => void;
}

/** Large icon tiles, easier to hit than small text pills. */
export function ShortcutGrid({ shortcuts, onNavigate }: ShortcutGridProps) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm }}>
      {shortcuts.map((s) => (
        <Pressable
          key={s.href}
          accessibilityRole="button"
          onPress={() => onNavigate(s.href)}
          style={{ width: '25%', alignItems: 'center', gap: space.xs }}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primarySoft,
            }}
          >
            <Ionicons name={s.icon} size={28} color={colors.primary} />
          </View>
          <Text style={{ fontWeight: '600', color: colors.text }}>{t(s.label)}</Text>
        </Pressable>
      ))}
    </View>
  );
}
