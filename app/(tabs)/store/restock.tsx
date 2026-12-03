import { Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RestockForm, useProducts, useStoreAccess } from '@/features/store';

/** Add stock to a product. */
export default function RestockScreen() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { products, loading, restock } = useProducts();
  if (loading) return null;
  if (!canWrite) return <Text style={{ padding: 16 }}>Only the store owner can restock.</Text>;
  return (
    <RestockForm
      products={products}
      initialProductId={productId}
      onSubmit={async ({ productId: id, qty, unitCostCentavos, updateCost }) => {
        await restock(id, qty, unitCostCentavos, updateCost);
        router.back();
      }}
    />
  );
}
