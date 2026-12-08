import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { ListaForm, useLista, useProducts, useStoreAccess } from '@/features/store';

/** Add an item to the lista. */
export default function NewListaItemScreen() {
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { products } = useProducts();
  const { addItem } = useLista();
  if (!canWrite) return <Text style={{ padding: 16 }}>Only the store owner can add items.</Text>;
  return (
    <ListaForm
      products={products}
      submitLabel="Add to lista"
      onSubmit={async (input) => {
        await addItem(input);
        router.back();
      }}
    />
  );
}
