import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { AddItemsView, useStoreAccess } from '@/features/store';

/** Add items to the lista. */
export default function NewListaItemScreen() {
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  if (!canWrite) return <Text style={{ padding: 16 }}>Only the store owner can add items.</Text>;
  return <AddItemsView onDone={() => router.back()} />;
}
