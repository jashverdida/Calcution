import { useRouter, type Href } from 'expo-router';
import { SellView } from '@/features/store';

/** Store home: sell products. */
export default function StoreScreen() {
  const router = useRouter();
  return <SellView onNavigate={(href) => router.push(href as Href)} />;
}
