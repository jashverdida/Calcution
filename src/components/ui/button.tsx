/**
 * Plain button primitive (no styling work until Phase 6).
 * @module components/ui/button
 */
import { ActivityIndicator, Pressable, Text } from 'react-native';

/** Props for {@link Button}. */
export interface ButtonProps {
  /** Text shown on the button. */
  title: string;
  onPress: () => void;
  /** Shows a spinner and ignores presses. */
  loading?: boolean;
  disabled?: boolean;
  /** `secondary` is an outlined, lower-emphasis button. */
  variant?: 'primary' | 'secondary';
}

/** A large-touch-target button with loading and disabled states. */
export function Button({ title, onPress, loading, disabled, variant = 'primary' }: ButtonProps) {
  const inactive = disabled || loading;
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      style={{
        minHeight: 48,
        paddingHorizontal: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? '#1d4ed8' : 'transparent',
        borderWidth: primary ? 0 : 1,
        borderColor: '#1d4ed8',
        opacity: inactive ? 0.5 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator color={primary ? '#fff' : '#1d4ed8'} />
      ) : (
        <Text style={{ color: primary ? '#fff' : '#1d4ed8', fontSize: 16, fontWeight: '600' }}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
