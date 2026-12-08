import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';

/** Store stack: Sell is home; the rest are reached from the shortcut chips. */
export default function StoreLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Store' }} />
      <Stack.Screen name="products/index" options={{ title: 'Products' }} />
      <Stack.Screen name="products/new" options={{ title: 'Add product' }} />
      <Stack.Screen name="products/[id]" options={{ title: 'Edit product' }} />
      <Stack.Screen name="restock" options={{ title: 'Restock' }} />
      <Stack.Screen name="utang/index" options={{ title: 'Utang' }} />
      <Stack.Screen name="utang/new" options={{ title: 'Add customer' }} />
      <Stack.Screen name="utang/[id]" options={{ title: 'Customer' }} />
      <Stack.Screen name="profit" options={{ title: 'Profit' }} />
      <Stack.Screen name="expenses/index" options={{ title: 'Store expenses' }} />
      <Stack.Screen name="expenses/new" options={{ title: 'Add expense' }} />
      <Stack.Screen name="expenses/[id]" options={{ title: 'Edit expense' }} />
      <Stack.Screen name="lista/index" options={{ title: 'Lista' }} />
      <Stack.Screen name="lista/new" options={{ title: 'Add to lista' }} />
      <Stack.Screen name="lista/[id]" options={{ title: 'Edit item' }} />
      <Stack.Screen name="calculator" options={{ title: 'Calculator' }} />
      <Stack.Screen name="history" options={{ title: 'Sales history' }} />
    </Stack>
  );
}
