/**
 * Tab icon with a badge counting the bills that need action.
 * @module features/bills/components/notification-icon
 */
import { Text, View, type ColorValue } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import { useBills } from '../hooks/use-bills';
import { billsNeedingAttention } from '../logic/attention';

/** A bell; the red badge disappears when nothing is due. */
export function NotificationIcon({ color, size }: { color: ColorValue; size: number }) {
  const { bills, payments } = useBills();
  const count = billsNeedingAttention(bills, payments, new Date()).length;
  return (
    <View>
      <Ionicons name="notifications" size={size} color={color as string} />
      {count > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: -4,
            right: -10,
            minWidth: 18,
            paddingHorizontal: 4,
            borderRadius: 9,
            alignItems: 'center',
            backgroundColor: colors.danger,
          }}
        >
          <Text style={{ color: colors.onPrimary, fontSize: 12, fontWeight: '800' }}>{count}</Text>
        </View>
      ) : null}
    </View>
  );
}
