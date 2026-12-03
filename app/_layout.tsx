import { Slot } from 'expo-router';
import { FamilyProvider } from '@/features/family';
import { SessionProvider, useSession } from '@/features/auth';

/** Loads the family for whoever is logged in; resets when they log out. */
function FamilyGate({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  return <FamilyProvider userId={session?.user.id ?? null}>{children}</FamilyProvider>;
}

/** Root layout: auth session -> family -> routes. Route guards live in the group layouts. */
export default function RootLayout() {
  return (
    <SessionProvider>
      <FamilyGate>
        <Slot />
      </FamilyGate>
    </SessionProvider>
  );
}
