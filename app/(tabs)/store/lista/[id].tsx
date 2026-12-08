import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ListaForm, useLista, useProducts, useStoreAccess } from '@/features/store';
import { Button } from '@/components/ui/button';

/** Edit or remove a lista item, e.g. to enter the price actually paid. */
export default function EditListaItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { products } = useProducts();
  const { items, loading, saveItem, removeItem } = useLista();
  const item = items.find((i) => i.id === id);
  if (loading) return null;
  if (!canWrite) return <Text style={{ padding: 16 }}>Only the store owner can edit items.</Text>;
  if (!item) return <Text style={{ padding: 16 }}>Item not found.</Text>;
  return (
    <View style={{ flex: 1 }}>
      <ListaForm
        products={products}
        initial={item}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await saveItem({ ...item, ...input });
          router.back();
        }}
      />
      <View style={{ padding: 16 }}>
        <Button
          title="Remove from lista"
          variant="secondary"
          onPress={() =>
            removeItem(item)
              .then(() => router.back())
              .catch((e) =>
                Alert.alert('Could not remove', e instanceof Error ? e.message : 'Try again'),
              )
          }
        />
      </View>
    </View>
  );
}
