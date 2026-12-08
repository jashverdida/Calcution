/**
 * Big-button calculator with a sukli (change) helper. Nothing is saved.
 * The math lives in `logic/calculator`.
 * @module features/store/components/calculator
 */
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { formatPHP, pesosToCentavos } from '@/lib/money';
import { change, equals, evaluate, OPERATORS, pressKey } from '../logic/calculator';
import { colors, fontSize, radius, space } from '@/theme';
import { useT } from '@/lib/i18n';

const ROWS = [
  ['C', '⌫', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '='],
];

/** Common bills, for one-tap "money received". */
const CASH = [20, 50, 100, 200, 500, 1000];

/** Key colors by role: green operators, red clear/delete, white digits. */
function keyColors(key: string, pressed: boolean) {
  if (key === '=') return { bg: pressed ? '#052E16' : '#14532D', fg: colors.onPrimary };
  if ((OPERATORS as readonly string[]).includes(key)) {
    return { bg: pressed ? colors.primaryPressed : colors.primary, fg: colors.onPrimary };
  }
  if (key === 'C' || key === '⌫') {
    return { bg: pressed ? '#FECACA' : '#FEE2E2', fg: colors.danger };
  }
  return { bg: pressed ? colors.border : colors.surface, fg: colors.text };
}

/** Calculator whose result is used as the total for the change helper. */
export function Calculator() {
  const t = useT();
  const [expression, setExpression] = useState('');
  const [paidText, setPaidText] = useState('');
  const total = evaluate(expression);
  const paid = pesosToCentavos(paidText);
  const sukli = total !== null && total > 0 && paid !== null ? change(total, paid) : null;

  function press(key: string) {
    setExpression((e) => (key === '=' ? equals(e) : pressKey(e, key)));
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: space.lg, gap: space.sm }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ padding: space.lg, borderRadius: radius.lg, backgroundColor: '#14532D' }}>
        <Text
          numberOfLines={1}
          ellipsizeMode="head"
          style={{ fontSize: fontSize.lg, color: colors.primarySoft, textAlign: 'right' }}
        >
          {expression || ' '}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontSize: 48, fontWeight: '800', color: colors.onPrimary, textAlign: 'right' }}
        >
          {total === null ? (expression ? t('Cannot compute') : formatPHP(0)) : formatPHP(total)}
        </Text>
      </View>
      {ROWS.map((row) => (
        <View key={row[0]} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === '⌫' ? 'Delete' : key === 'C' ? 'Clear' : key}
              onPress={() => press(key)}
              style={({ pressed }) => ({
                // The clear and zero keys are wider so every row fills the screen.
                flex: key === 'C' || key === '0' ? 2 : 1,
                minHeight: 68,
                borderRadius: radius.md,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: keyColors(key, pressed).bg,
                elevation: pressed ? 0 : 2,
              })}
            >
              <Text style={{ fontSize: 30, fontWeight: '700', color: keyColors(key, false).fg }}>
                {key}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
      <Input
        label="Sukli: money received (₱)"
        icon="cash-outline"
        placeholder="0.00"
        value={paidText}
        onChangeText={setPaidText}
        keyboardType="decimal-pad"
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {CASH.map((pesos) => (
          <Chip
            key={pesos}
            label={`₱${pesos}`}
            selected={paidText === String(pesos)}
            onPress={() => setPaidText(String(pesos))}
          />
        ))}
      </View>
      {sukli !== null ? (
        <Text
          style={{
            fontSize: fontSize.xl,
            fontWeight: '800',
            textAlign: 'center',
            color: sukli < 0 ? colors.danger : colors.success,
          }}
        >
          {sukli < 0
            ? t('Kulang: {amount}', { amount: formatPHP(-sukli) })
            : t('Sukli: {amount}', { amount: formatPHP(sukli) })}
        </Text>
      ) : null}
    </ScrollView>
  );
}
