/**
 * Family Habit design tokens — Variant C (owner decision 2026-12-10, ARCHITECTURE §14).
 * Colours are scheme-dependent: read them with `useTheme()` / `makeStyles()` (see
 * docs/DESIGN_SYSTEM.md "Theme-д шилжүүлэх заавар"). Spacing, radius, type and motion are shared.
 */
import { lightColors } from './colors';

export {
  darkColors,
  habitColor,
  habitPalette,
  lightColors,
  palettes,
  type ColorScheme,
  type ColorTokens,
  type HabitColor,
} from './colors';
export { makeStyles, ThemeProvider, useTheme, type Theme } from './ThemeProvider';
export { resolveScheme, type AppearancePreference } from './appearance';

/**
 * @deprecated Static light colours, kept only so screens that are not migrated yet still
 * compile. They never switch to dark. New and migrated code uses `useTheme().colors`.
 */
export const colors = lightColors;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

/**
 * System font stack (SF Pro on iOS, Roboto on Android) — no bundled font. Only the weight is
 * set; never set `fontFamily`.
 */
export const fontWeights = {
  regular: '400',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

/** Type scale (UI_UX_RULES §2). Line heights are generous for Mongolian Cyrillic (Ө, Ү, Ё). */
export const typography = {
  display: { fontWeight: fontWeights.extrabold, fontSize: 32, lineHeight: 40 },
  title: { fontWeight: fontWeights.extrabold, fontSize: 24, lineHeight: 32 },
  heading: { fontWeight: fontWeights.bold, fontSize: 18, lineHeight: 26 },
  body: { fontWeight: fontWeights.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontWeight: fontWeights.semibold, fontSize: 16, lineHeight: 24 },
  caption: { fontWeight: fontWeights.semibold, fontSize: 13, lineHeight: 18 },
  label: { fontWeight: fontWeights.bold, fontSize: 14, lineHeight: 20 },
} as const;

/**
 * Light-scheme card shadow. @deprecated for themed code: use `useTheme().shadow.card`
 * (dark scheme has no shadow).
 */
export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

/** Motion durations (ms) from the UX spec. */
export const motion = {
  tab: 220,
  modal: 200,
  press: 120,
  stateChange: 250,
} as const;

export type TypographyVariant = keyof typeof typography;
