/** Money is stored as integer centavos. Format only at display time. */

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

/** Parses user input like "12", "12.5", "1,250.75" into centavos. Returns null if invalid. */
export function pesosToCentavos(input: string): number | null {
  const cleaned = input.replace(/[,\s₱]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}
