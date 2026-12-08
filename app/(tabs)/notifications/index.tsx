import { useRouter } from 'expo-router';
import { NotificationsView } from '@/features/bills';

/** Due bills and scheduled reminders. */
export default function NotificationsScreen() {
  const router = useRouter();
  return (
    <NotificationsView
      onPay={(billId, period) =>
        router.navigate(
          { pathname: '/bills/pay', params: { billId, period } },
          { withAnchor: true },
        )
      }
    />
  );
}
