/**
 * Which amounts a customer is likely to hand over. Pure; money is integer centavos.
 * @module features/store/logic/cash
 */
const BILLS = [20, 50, 100, 200, 500, 1000].map((pesos) => pesos * 100);

/**
 * The exact amount, then each bill large enough to cover it.
 *
 * @param totalCentavos - Amount to pay.
 * @example cashOptions(13500) // [13500, 20000, 50000, 100000]
 */
export function cashOptions(totalCentavos: number): number[] {
  if (totalCentavos <= 0) return [];
  return [totalCentavos, ...BILLS.filter((bill) => bill > totalCentavos)];
}
