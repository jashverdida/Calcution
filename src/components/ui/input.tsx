/**
 * Labelled text input with an optional icon, error message and show/hide for passwords.
 * @module components/ui/input
 */
import { useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fontSize, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link Input}: all `TextInput` props plus a label, icon and error. */
export interface InputProps extends TextInputProps {
  label: string;
  /** Validation message shown under the field. */
  error?: string;
  /** Icon shown inside the field, on the left. */
  icon?: keyof typeof Ionicons.glyphMap;
}

/** A labelled `TextInput`. With `secureTextEntry` it gets a show/hide button. */
export function Input({ label, error, icon, secureTextEntry, ...rest }: InputProps) {
  const t = useT();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Text style={{ fontWeight: '600', color: colors.text }}>{t(label)}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          minHeight: 54,
          paddingHorizontal: space.md,
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
          borderRadius: radius.md,
        }}
      >
        {icon ? (
          <Ionicons name={icon} size={20} color={focused ? colors.primary : colors.muted} />
        ) : null}
        <TextInput
          accessibilityLabel={t(label)}
          placeholderTextColor="#A8A29E"
          {...rest}
          secureTextEntry={secureTextEntry && !revealed}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={{ flex: 1, fontSize: fontSize.md, color: colors.text }}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={12}
            onPress={() => setRevealed((r) => !r)}
          >
            <Ionicons
              name={revealed ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colors.muted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </View>
  );
}
