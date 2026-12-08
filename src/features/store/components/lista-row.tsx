/**
 * One lista item: tap to put it in the cart, +/- for the quantity, pencil to edit.
 * @module features/store/components/lista-row
 */
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useT } from '@/lib/i18n';
import { formatPHP } from '@/lib/money';
import { colors, fontSize, radius, space } from '@/theme';
import type { ShoppingItem } from '../types';

/** Props for {@link ListaRow}. */
export interface ListaRowProps {
  item: ShoppingItem;
  /** View-only mode hides the controls. */
  readOnly: boolean;
  onChange: (item: ShoppingItem) => void;
  onEdit: () => void;
}

/** Round +/- or edit button. */
function IconButton(props: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.primarySoft : colors.background,
      })}
    >
      <Ionicons name={props.icon} size={20} color={colors.primary} />
    </Pressable>
  );
}

/** Card row; items in the cart are faded and struck through. */
export function ListaRow({ item, readOnly, onChange, onEdit }: ListaRowProps) {
  const t = useT();
  return (
    <View
      style={{
        gap: space.sm,
        padding: space.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        opacity: item.checked ? 0.65 : 1,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.checked }}
        disabled={readOnly}
        onPress={() => onChange({ ...item, checked: !item.checked })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}
      >
        <Ionicons
          name={item.checked ? 'checkmark-circle' : 'ellipse-outline'}
          size={34}
          color={item.checked ? colors.primary : colors.muted}
        />
        <Text
          style={{
            flex: 1,
            fontSize: fontSize.lg,
            fontWeight: '700',
            color: colors.text,
            textDecorationLine: item.checked ? 'line-through' : 'none',
          }}
        >
          {item.name}
        </Text>
        <Text style={{ fontSize: fontSize.md, fontWeight: '800', color: colors.text }}>
          {item.unitPriceCentavos ? formatPHP(item.qty * item.unitPriceCentavos) : '—'}
        </Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text style={{ flex: 1, color: colors.muted }}>
          {item.unitPriceCentavos
            ? t('{price} each', { price: formatPHP(item.unitPriceCentavos) })
            : t('No price yet')}
          {readOnly ? ` · × ${item.qty}` : ''}
        </Text>
        {readOnly ? null : (
          <>
            <IconButton
              icon="remove"
              label="Less"
              onPress={() => item.qty > 1 && onChange({ ...item, qty: item.qty - 1 })}
            />
            <Text style={{ minWidth: 28, textAlign: 'center', fontSize: fontSize.lg }}>
              {item.qty}
            </Text>
            <IconButton
              icon="add"
              label="More"
              onPress={() => onChange({ ...item, qty: item.qty + 1 })}
            />
            <IconButton icon="pencil" label="Edit" onPress={onEdit} />
          </>
        )}
      </View>
    </View>
  );
}
