/**
 * One product in the Sell list: tap the row to sell, use +/- to change the quantity first.
 * @module features/store/components/product-row
 */
import { Pressable, Text, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { formatPHP } from '@/lib/money';
import { stockStatus } from '../logic/stock';
import type { Product } from '../types';
import { colors, radius, space } from '@/theme';

/** Props for {@link ProductRow}. */
export interface ProductRowProps {
  product: Product;
  /** Pieces that one tap will sell. */
  qty: number;
  onQtyChange: (qty: number) => void;
  onSell: () => void;
  /** View-only mode: no selling, no stepper. */
  disabled?: boolean;
}

const STATUS_COLOR = { ok: colors.success, low: colors.warning, out: colors.danger } as const;

/** Large tappable row. Tapping sells `qty` pieces immediately (with Undo on the screen). */
export function ProductRow({ product, qty, onQtyChange, onSell, disabled }: ProductRowProps) {
  const t = useT();
  const status = stockStatus(product);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: space.md,
        marginBottom: space.sm,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sell ${qty} ${product.name}`}
        disabled={disabled}
        onPress={onSell}
        style={{ flex: 1, minHeight: 72, justifyContent: 'center', paddingVertical: 8 }}
      >
        <Text style={{ fontSize: 18, fontWeight: '700' }}>{product.name}</Text>
        <Text>{formatPHP(product.unitPriceCentavos)}</Text>
        <Text style={{ color: STATUS_COLOR[status] }}>
          {status === 'out' ? t('No stock') : `${t(status === 'low' ? 'Low' : 'Stock')}: `}
          {status === 'out' ? `(${product.stockQty})` : product.stockQty}
        </Text>
      </Pressable>
      {disabled ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Less"
            onPress={() => onQtyChange(Math.max(1, qty - 1))}
            style={{
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Text style={{ fontSize: 28 }}>−</Text>
          </Pressable>
          <Text style={{ minWidth: 28, textAlign: 'center', fontSize: 20, fontWeight: '700' }}>
            {qty}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More"
            onPress={() => onQtyChange(qty + 1)}
            style={{
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Text style={{ fontSize: 28 }}>+</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
