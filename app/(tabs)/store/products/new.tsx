import { useRouter } from 'expo-router';
import { ProductForm, useProducts } from '@/features/store';

export default function NewProductScreen() {
  const router = useRouter();
  const { addProduct } = useProducts();
  return (
    <ProductForm
      submitLabel="Save product"
      onSubmit={async (input) => {
        await addProduct(input);
        router.back();
      }}
    />
  );
}
