/**
 * Change in three steps: the total, what the customer gave, the sukli.
 * @module features/store/components/sukli-panel
 */
import { Text, View } from 'react-native';
import { Card, Hero } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { useT } from '@/lib/i18n';
import { formatPHP, pesosToCentavos } from '@/lib/money';
import { colors, fontSize, space } from '@/theme';
import { change } from '../logic/calculator';
import { cashOptions } from '../logic/cash';

/** Props for {@link SukliPanel}. */
export interface SukliPanelProps {
  totalText: string;
  paidText: string;
  onTotalChange: (text: string) => void;
  onPaidChange: (text: string) => void;
}

const asText = (centavos: number) => (centavos / 100).toFixed(2);

/** Controlled by the calculator so values survive switching tabs. */
export function SukliPanel({ totalText, paidText, onTotalChange, onPaidChange }: SukliPanelProps) {
  const t = useT();
  const total = pesosToCentavos(totalText);
  const paid = pesosToCentavos(paidText);
  const sukli = total && paid !== null ? change(total, paid) : null;
  const step = { fontSize: fontSize.md, fontWeight: '800', color: colors.text } as const;

  return (
    <View style={{ gap: space.md }}>
      <Card>
        <Text style={step}>1. {t('How much is the total?')}</Text>
        <Input
          label="Total (₱)"
          icon="receipt-outline"
          placeholder="0.00"
          value={totalText}
          onChangeText={onTotalChange}
          keyboardType="decimal-pad"
        />
      </Card>
      <Card>
        <Text style={step}>2. {t('How much did the customer give?')}</Text>
        {total ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {cashOptions(total).map((amount) => (
              <Chip
                key={amount}
                label={amount === total ? t('Exact') : formatPHP(amount)}
                selected={paid === amount}
                onPress={() => onPaidChange(asText(amount))}
              />
            ))}
          </View>
        ) : null}
        <Input
          label="Money received (₱)"
          icon="cash-outline"
          placeholder="0.00"
          value={paidText}
          onChangeText={onPaidChange}
          keyboardType="decimal-pad"
        />
      </Card>
      {sukli === null ? null : (
        <Hero
          label={sukli < 0 ? t('Not enough, still needed') : t('Give this sukli')}
          value={formatPHP(Math.abs(sukli))}
        />
      )}
    </View>
  );
}
