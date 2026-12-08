/**
 * Design tokens: green, high-contrast, light mode only. Use these instead of literal values.
 * @module theme
 */

/** Colors. `primary` and `text` are dark enough to read in bright sunlight. */
export const colors = {
  primary: '#15803D',
  primaryPressed: '#166534',
  primarySoft: '#DCFCE7',
  background: '#F4F9F5',
  surface: '#FFFFFF',
  text: '#1C1917',
  muted: '#57534E',
  border: '#D6D3D1',
  danger: '#B91C1C',
  success: '#15803D',
  warning: '#B45309',
  onPrimary: '#FFFFFF',
} as const;

/** Spacing scale in points. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Corner radii. */
export const radius = { md: 12, lg: 24, pill: 999 } as const;

/** Font sizes, on the large side for easy reading. */
export const fontSize = { sm: 14, md: 17, lg: 20, xl: 28 } as const;

/** Header and background shared by every stack, so all screens match the sign-in screens. */
export const stackScreenOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.onPrimary,
  headerTitleStyle: { fontWeight: '800' },
  contentStyle: { backgroundColor: colors.background },
} as const;
