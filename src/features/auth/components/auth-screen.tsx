/**
 * Shared frame of the signed-out screens: branded header with a card for the form.
 * @module features/auth/components/auth-screen
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fontSize, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link AuthScreen}. */
export interface AuthScreenProps {
  /** Heading of the card, e.g. "Welcome back". */
  title: string;
  /** One line under the heading. */
  subtitle: string;
  children: ReactNode;
}

/** Header, logo and form card. Keeps the form visible above the keyboard. */
export function AuthScreen({ title, subtitle, children }: AuthScreenProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + space.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            alignItems: 'center',
            gap: space.sm,
            paddingTop: insets.top + space.xl,
            paddingBottom: 64,
            backgroundColor: colors.primary,
            borderBottomLeftRadius: radius.lg,
            borderBottomRightRadius: radius.lg,
          }}
        >
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: radius.lg,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
            }}
          >
            <Ionicons name="wallet" size={40} color={colors.primary} />
          </View>
          <Text style={{ fontSize: fontSize.xl, fontWeight: '800', color: colors.onPrimary }}>
            Family Ledger
          </Text>
          <Text style={{ color: colors.primarySoft }}>Tindahan, balay ug bayronon</Text>
        </View>
        <View
          style={{
            marginTop: -40,
            marginHorizontal: space.lg,
            padding: space.xl,
            gap: space.lg,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            elevation: 4,
            shadowColor: '#000',
            shadowOpacity: 0.1,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <View style={{ gap: space.xs }}>
            <Text style={{ fontSize: fontSize.lg, fontWeight: '800', color: colors.text }}>
              {t(title)}
            </Text>
            <Text style={{ color: colors.muted }}>{t(subtitle)}</Text>
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
