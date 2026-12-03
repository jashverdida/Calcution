/**
 * Message shown to people who may not see the Store.
 * @module features/store/components/private-store-notice
 */
import { Text, View } from 'react-native';

/** Explains that Store data is private and how to get access. */
export function PrivateStoreNotice() {
  return (
    <View style={{ padding: 16, gap: 8 }}>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>The Store is private</Text>
      <Text>
        Only the store owner can see it. An admin can give someone the Store owner role, or share
        the Store with the family (read-only), in Settings.
      </Text>
    </View>
  );
}
