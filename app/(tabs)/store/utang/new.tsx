import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { CustomerForm, useStoreAccess, useUtang } from '@/features/store';

export default function NewCustomerScreen() {
  const router = useRouter();
  const { canWrite } = useStoreAccess();
  const { addCustomer } = useUtang();
  if (!canWrite)
    return <Text style={{ padding: 16 }}>Only the store owner can add customers.</Text>;
  return (
    <CustomerForm
      onSubmit={async (name, note) => {
        await addCustomer(name, note);
        router.back();
      }}
    />
  );
}
