import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ProductForm, useProducts, useStoreAccess } from '@/features/store';
import { Button } from '@/components/ui/button';

/** Edit or archive a product. Past sales keep the price and cost they were sold at. */
export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { products, loading, editProduct, removeProduct } = useProducts();
  const product = products.find((p) => p.id === id);
  if (loading) return null;
  if (!canWrite)
    return <Text style={{ padding: 16 }}>Only the store owner can edit products.</Text>;
  if (!product) return <Text style={{ padding: 16 }}>Product not found.</Text>;
  return (
    <View style={{ flex: 1 }}>
      <ProductForm
        initial={product}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await editProduct(product.id, input);
          router.back();
        }}
      />
      <View style={{ padding: 16 }}>
        <Button
          title="Remove product"
          variant="secondary"
          onPress={() =>
            Alert.alert('Remove this product?', 'Past sales are kept.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: () =>
                  removeProduct(product.id)
                    .then(() => router.back())
                    .catch((e) =>
                      Alert.alert('Could not remove', e instanceof Error ? e.message : 'Try again'),
                    ),
              },
            ])
          }
        />
      </View>
    </View>
  );
}
