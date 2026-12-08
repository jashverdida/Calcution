/**
 * Search box, category tabs and one clean row per item, instead of typing whole names.
 * @module features/store/components/item-picker
 */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { useT } from '@/lib/i18n';
import { colors, fontSize, radius, space } from '@/theme';
import { CATEGORIES, searchItems } from '../logic/suggestions';

/** Props for {@link ItemPicker}. */
export interface ItemPickerProps {
  /** The owner's own names (typed before and store products). */
  own: string[];
  /** Lower-case names already taken; shown with a check mark and not tappable. */
  taken: ReadonlySet<string>;
  onPick: (name: string) => void;
}

/** See the module description. Typing a new name offers to add it as is. */
export function ItemPicker({ own, taken, onPick }: ItemPickerProps) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(CATEGORIES[1]);
  const results = searchItems({ query, category, own });
  const typed = query.trim();
  const isNew = typed && !results.some((n) => n.toLowerCase() === typed.toLowerCase());

  function pick(name: string) {
    setQuery('');
    onPick(name);
  }

  return (
    <View style={{ gap: space.md }}>
      <Input
        label="Search"
        icon="search"
        placeholder={t('Type a few letters')}
        value={query}
        onChangeText={setQuery}
      />
      {typed ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={t(c)} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
      )}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        {isNew ? <Row name={typed} label={`${t('Add')} “${typed}”`} onPress={pick} /> : null}
        {results.map((name) => (
          <Row
            key={name}
            name={name}
            label={name}
            done={taken.has(name.toLowerCase())}
            onPress={pick}
          />
        ))}
        {results.length === 0 && !isNew ? (
          <Text style={{ padding: space.lg, color: colors.muted }}>{t('Nothing here yet.')}</Text>
        ) : null}
      </View>
      <Text style={{ color: colors.muted, fontSize: fontSize.sm }}>
        Product names from Open Food Facts (ODbL)
      </Text>
    </View>
  );
}

/** One tappable item. */
function Row(props: {
  name: string;
  label: string;
  done?: boolean;
  onPress: (name: string) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={props.done}
      onPress={() => props.onPress(props.name)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 56,
        paddingHorizontal: space.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: pressed ? colors.primarySoft : 'transparent',
      })}
    >
      <Text style={{ flex: 1, fontSize: fontSize.md, color: colors.text }}>{props.label}</Text>
      <Ionicons
        name={props.done ? 'checkmark-circle' : 'add-circle'}
        size={28}
        color={props.done ? colors.muted : colors.primary}
      />
    </Pressable>
  );
}
