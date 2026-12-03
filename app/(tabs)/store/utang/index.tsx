import { useRouter, type Href } from 'expo-router';
import { UtangView } from '@/features/store';

export default function UtangScreen() {
  const router = useRouter();
  return <UtangView onNavigate={(href) => router.push(href as Href)} />;
}
