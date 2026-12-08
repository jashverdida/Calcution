import { useRouter, type Href } from 'expo-router';
import { TransactionsView } from '@/features/store';

/** Archive of store transactions. */
export default function TransactionsScreen() {
  const router = useRouter();
  return <TransactionsView onNavigate={(href) => router.push(href as Href)} />;
}
