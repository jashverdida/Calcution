/**
 * Big-button calculator with a sukli (change) helper. Nothing is saved.
 * The math lives in `logic/calculator`.
 * @module features/store/components/calculator
 */
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Input } from '@/components/ui/input';
import { formatPHP, pesosToCentavos } from '@/lib/money';
import { change, evaluate, pressKey } from '../logic/calculator';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

const ROWS = [
  ['C', '⌫', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.'],
];

/** Calculator whose result is used as the total for the change helper. */
export function Calculator() {
  const t = useT();
  const [expression, setExpression] = useState('');
  const [paidText, setPaidText] = useState('');
  const total = evaluate(expression);
  const paid = pesosToCentavos(paidText);
  const sukli = total !== null && total > 0 && paid !== null ? change(total, paid) : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 20, color: colors.muted, textAlign: 'right' }}>
        {expression || '0'}
      </Text>
      <Text style={{ fontSize: 40, fontWeight: '700', textAlign: 'right' }}>
        {total === null ? (expression ? 'Cannot compute' : formatPHP(0)) : formatPHP(total)}
      </Text>
      {ROWS.map((row) => (
        <View key={row[0]} style={{ flexDirection: 'row', gap: 8 }}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === '⌫' ? 'Delete' : key === 'C' ? 'Clear' : key}
              onPress={() => setExpression((e) => pressKey(e, key))}
              style={({ pressed }) => ({
                // The clear and zero keys are wider so every row fills the screen.
                flex: key === 'C' ? 2 : key === '0' ? 3 : 1,
                minHeight: 64,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? colors.border : colors.primarySoft,
              })}
            >
              <Text style={{ fontSize: 28 }}>{key}</Text>
            </Pressable>
          ))}
        </View>
      ))}
      <Input
        label="Sukli: money received (₱)"
        value={paidText}
        onChangeText={setPaidText}
        keyboardType="decimal-pad"
      />
      {sukli !== null ? (
        <Text
          style={{
            fontSize: 28,
            fontWeight: '700',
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
