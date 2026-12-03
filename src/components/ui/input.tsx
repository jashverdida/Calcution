/**
 * Plain labelled text input with an optional error message.
 * @module components/ui/input
 */
import { Text, TextInput, View, type TextInputProps } from 'react-native';

/** Props for {@link Input}: all `TextInput` props plus a label and error. */
export interface InputProps extends TextInputProps {
  label: string;
  /** Validation message shown under the field. */
  error?: string;
}

/** A labelled `TextInput`. */
export function Input({ label, error, ...rest }: InputProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '600' }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={{
          minHeight: 48,
          borderWidth: 1,
          borderColor: error ? '#b91c1c' : '#9ca3af',
          borderRadius: 8,
          paddingHorizontal: 12,
          fontSize: 16,
        }}
        {...rest}
      />
      {error ? <Text style={{ color: '#b91c1c' }}>{error}</Text> : null}
    </View>
  );
}
