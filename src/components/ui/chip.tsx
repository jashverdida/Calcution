/**
 * Small selectable pill, used for filters and quick picks.
 * @module components/ui/chip
 */
import { Pressable, Text } from 'react-native';

/** Props for {@link Chip}. */
export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

/** A pill that is filled when `selected`. Minimum 40pt tall for easy tapping. */
export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={{
        minHeight: 40,
        paddingHorizontal: 14,
        borderRadius: 20,
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#1d4ed8',
        backgroundColor: selected ? '#1d4ed8' : 'transparent',
      }}
    >
      <Text style={{ color: selected ? '#fff' : '#1d4ed8', fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
