/** Money is stored as integer centavos. Format only at display time. */

/**
 * Formats an integer centavo amount for display as Philippine pesos.
 *
 * @param centavos - Amount in centavos (e.g. `125075` is ₱1,250.75). Must be an integer.
 * @returns A display string such as `₱1,250.75` or `-₱2.50`.
 * @throws If `centavos` is not an integer (floats must never reach money code).
 * @example formatPHP(125075) // '₱1,250.75'
 */
export function formatPHP(centavos: number): string {
  if (!Number.isInteger(centavos)) throw new Error('centavos must be an integer');
  const sign = centavos < 0 ? '-' : '';
  const abs = Math.abs(centavos);
  const pesos = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const cents = (abs % 100).toString().padStart(2, '0');
  return `${sign}₱${pesos}.${cents}`;
}

/**
 * Parses user-typed peso input into integer centavos.
 * Accepts commas, spaces and a leading ₱; allows at most 2 decimal places; rejects negatives.
 *
 * @param input - Raw text such as `"12"`, `"12.5"` or `"₱1,250.75"`.
 * @returns Amount in centavos, or `null` if the input is not a valid amount.
 * @example pesosToCentavos('12.5') // 1250
 */
export function pesosToCentavos(input: string): number | null {
  const cleaned = input.replace(/[,\s₱]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}
