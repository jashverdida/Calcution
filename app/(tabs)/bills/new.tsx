import { useRouter } from 'expo-router';
import { BillForm, useBills } from '@/features/bills';

/** Add a bill or installment plan, then go back to the list. */
export default function NewBillScreen() {
  const router = useRouter();
  const { addBill } = useBills();
  return (
    <BillForm
      submitLabel="Save bill"
      onSubmit={async (input) => {
        await addBill(input);
        router.back();
      }}
    />
  );
}
