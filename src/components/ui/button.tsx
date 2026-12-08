/**
 * The app's button.
 * @module components/ui/button
 */
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { colors, fontSize, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link Button}. */
export interface ButtonProps {
  /** Text shown on the button. */
  title: string;
  onPress: () => void;
  /** Shows a spinner and ignores presses. */
  loading?: boolean;
  disabled?: boolean;
  /** `secondary` is outlined; `link` is plain text for the least important action. */
  variant?: 'primary' | 'secondary' | 'link';
}

/** A large-touch-target button with pressed, loading and disabled states. */
export function Button({ title, onPress, loading, disabled, variant = 'primary' }: ButtonProps) {
  const t = useT();
  const inactive = disabled || loading;
  const primary = variant === 'primary';
  const color = primary ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => ({
        minHeight: variant === 'link' ? 44 : 54,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary
          ? pressed
            ? colors.primaryPressed
            : colors.primary
          : pressed
            ? colors.primarySoft
            : 'transparent',
        borderWidth: variant === 'secondary' ? 1.5 : 0,
        borderColor: colors.primary,
        opacity: inactive ? 0.5 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={{ color, fontSize: fontSize.md, fontWeight: '700' }}>{t(title)}</Text>
      )}
    </Pressable>
  );
}
