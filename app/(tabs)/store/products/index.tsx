import { useRouter, type Href } from 'expo-router';
import { ProductsView } from '@/features/store';

export default function ProductsScreen() {
  const router = useRouter();
  return <ProductsView onNavigate={(href) => router.push(href as Href)} />;
}
