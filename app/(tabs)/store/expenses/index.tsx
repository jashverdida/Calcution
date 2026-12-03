import { useRouter, type Href } from 'expo-router';
import { ExpensesView } from '@/features/store';

export default function ExpensesScreen() {
  const router = useRouter();
  return <ExpensesView onNavigate={(href) => router.push(href as Href)} />;
}
