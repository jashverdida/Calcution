import { Slot } from 'expo-router';
import { SessionProvider, useSession } from '@/features/auth';
import { billOpHandlers } from '@/features/bills';
import { FamilyProvider } from '@/features/family';
import { householdOpHandlers } from '@/features/household';
import { SyncProvider } from '@/lib/offline';

/** All operation handlers, by type. Module-level so the sync engine is created only once. */
const OP_HANDLERS = { ...householdOpHandlers, ...billOpHandlers };

/** Server tables whose live changes (from other family members) refresh the screens. */
const REALTIME_TABLES = ['families', 'profiles', 'household_entries', 'bills', 'bill_payments'];

/** Starts offline sync and loads the family for whoever is logged in; both reset on logout. */
function AppProviders({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  return (
    <SyncProvider userId={userId} handlers={OP_HANDLERS} realtimeTables={REALTIME_TABLES}>
      <FamilyProvider userId={userId}>{children}</FamilyProvider>
    </SyncProvider>
  );
}

/** Root layout: auth session -> offline sync -> family -> routes. Route guards live in the group layouts. */
export default function RootLayout() {
  return (
    <SessionProvider>
      <AppProviders>
        <Slot />
      </AppProviders>
    </SessionProvider>
  );
}
