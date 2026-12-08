import { useRouter, type Href } from 'expo-router';
import { ListaView } from '@/features/store';

/** The grocery list. */
export default function ListaScreen() {
  const router = useRouter();
  return <ListaView onNavigate={(href) => router.push(href as Href)} />;
}
