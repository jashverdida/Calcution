import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';
import { useT } from '@/lib/i18n';

/** Store stack: Sell is home; the rest are reached from the shortcut chips. */
export default function StoreLayout() {
  const t = useT();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('Store') }} />
      <Stack.Screen name="products/index" options={{ title: t('Products') }} />
      <Stack.Screen name="products/new" options={{ title: t('Add product') }} />
      <Stack.Screen name="products/[id]" options={{ title: t('Edit product') }} />
      <Stack.Screen name="restock" options={{ title: t('Restock') }} />
      <Stack.Screen name="utang/index" options={{ title: t('Utang') }} />
      <Stack.Screen name="utang/new" options={{ title: t('Add customer') }} />
      <Stack.Screen name="utang/[id]" options={{ title: t('Customer') }} />
      <Stack.Screen name="profit" options={{ title: t('Profit') }} />
      <Stack.Screen name="expenses/index" options={{ title: t('Store expenses') }} />
      <Stack.Screen name="expenses/new" options={{ title: t('Add expense') }} />
      <Stack.Screen name="expenses/[id]" options={{ title: t('Edit expense') }} />
      <Stack.Screen name="lista/index" options={{ title: t('Lista') }} />
      <Stack.Screen name="lista/new" options={{ title: t('Add to lista') }} />
      <Stack.Screen name="lista/[id]" options={{ title: t('Edit item') }} />
      <Stack.Screen name="calculator" options={{ title: t('Calculator') }} />
      <Stack.Screen name="transactions" options={{ title: t('Transactions') }} />
    </Stack>
  );
}
