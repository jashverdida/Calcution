/**
 * Design tokens: warm, high-contrast, light mode only. Use these instead of literal values.
 * @module theme
 */

/** Colors. `primary` and `text` are dark enough to read in bright sunlight. */
export const colors = {
  primary: '#C2410C',
  primaryPressed: '#9A3412',
  primarySoft: '#FFEDD5',
  background: '#FFF7ED',
  surface: '#FFFFFF',
  text: '#1C1917',
  muted: '#57534E',
  border: '#D6D3D1',
  danger: '#B91C1C',
  success: '#15803D',
  onPrimary: '#FFFFFF',
} as const;

/** Spacing scale in points. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Corner radii. */
export const radius = { md: 12, lg: 24, pill: 999 } as const;

/** Font sizes, on the large side for easy reading. */
export const fontSize = { sm: 14, md: 17, lg: 20, xl: 28 } as const;
