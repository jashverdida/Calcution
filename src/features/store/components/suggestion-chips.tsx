/**
 * Suggested items, one sideways-scrolling row per group so the list below stays in view.
 * @module features/store/components/suggestion-chips
 */
import { ScrollView, Text, View } from 'react-native';
import { Chip } from '@/components/ui/chip';
import { useT } from '@/lib/i18n';
import { colors, space } from '@/theme';
import type { SuggestionGroup } from '../logic/suggestions';

/** Props for {@link SuggestionChips}. */
export interface SuggestionChipsProps {
  groups: SuggestionGroup[];
  /** Name to highlight. */
  selected?: string;
  onPick: (name: string) => void;
}

/** Labelled rows of tappable item names. */
export function SuggestionChips({ groups, selected, onPick }: SuggestionChipsProps) {
  const t = useT();
  return (
    <View style={{ gap: space.sm }}>
      {groups.map((group) => (
        <View key={group.title} style={{ gap: space.xs }}>
          <Text style={{ fontWeight: '700', color: colors.muted }}>{t(group.title)}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space.sm }}
          >
            {group.names.map((name) => (
              <Chip
                key={name}
                label={name}
                selected={selected === name}
                onPress={() => onPick(name)}
              />
            ))}
          </ScrollView>
        </View>
      ))}
    </View>
  );
}
