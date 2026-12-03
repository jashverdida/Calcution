import { useLocalSearchParams, useRouter } from 'expo-router';
import { CustomerView } from '@/features/store';

export default function CustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return <CustomerView customerId={id} onDeleted={() => router.back()} />;
}
