/**
 * Variant C colour tokens (owner decision 2026-12-10, docs/ARCHITECTURE.md §14).
 * Source of truth: claude.ai Design System, themes `neutral` (light) and `neutral-dark`.
 *
 * Neutral base; colour comes from the habit colours; brand violet #5A52E0 only for the selected
 * day / streak chain, primary buttons and XP. Both schemes have exactly the same keys.
 */
export type ColorScheme = 'light' | 'dark';

export const lightColors = {
  /* Neutral base */
  background: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EBEBEB',
  border: '#E3E3E3',
  /** Edge of a control (TextField, secondary Button): ≥ 3:1 on surface. */
  borderStrong: '#8A8A8E',
  text: '#2D2D2D',
  /** Muted text (captions, hints, inactive tab). DS name: text-muted. */
  secondary: '#666666',
  placeholder: '#666666',

  /* Brand violet */
  /** Fills and marks (selected day, rings, active tab icon, focus border). Never small text. */
  primary: '#5A52E0',
  /** Primary Button fill, with `onPrimary` text (white 5.65:1 in both schemes). */
  primaryAction: '#5A52E0',
  primaryPressed: '#4A43C4',
  primarySoft: '#EEEDFF',
  primaryText: '#5249D8',
  onPrimary: '#FFFFFF',

  /** Secondary violet fill: AI coach, quests, rewards (DS `secondary`). Never small text. */
  purple: '#8B85FF',
  purpleSoft: '#F0EFFF',
  purpleText: '#5B54D6',

  /* Warm accent */
  accent: '#FFB84D',
  accentSoft: '#FFF3DC',
  accentText: '#8A5A00',
  onAccent: '#2D2D2D',

  /* XP / rewards */
  xp: '#5A52E0',
  xpSoft: '#EEEDFF',
  xpText: '#5249D8',
  onXp: '#FFFFFF',
  /** XP / reward progress fill (always shown with its number). */
  xpBar: '#5A52E0',
  reward: '#8B85FF',
  rewardSoft: '#F0EFFF',
  rewardText: '#5B54D6',
  rewardIcon: '#5B54D6',
  onReward: '#FFFFFF',

  /* Streak */
  /** Flame icon (> 0 days). At 0 days use `secondary` — never red. */
  streak: '#B45309',
  streakSoft: '#FFF3DC',

  /* Status */
  success: '#178741',
  successSoft: '#E3F1E8',
  successText: '#147639',
  onSuccess: '#FFFFFF',
  /** Warning fill (banner, confetti). Not for icons or text: 2.06:1 on white — use `warningText`. */
  warning: '#FF9F0A',
  warningSoft: '#FFF3DC',
  /** Warning text and icons (e.g. pending-sync mark). */
  warningText: '#8A5A00',
  error: '#DC2626',
  /** Filled error badge (unread count), with `onError` text: white 4.83:1 in both schemes. */
  errorFill: '#DC2626',
  onError: '#FFFFFF',
  errorSoft: '#FDE7E7',
  errorText: '#B91C1C',
  info: '#5A52E0',
  infoSoft: '#EEEDFF',
  infoText: '#5249D8',
  focusRing: '#5249D8',

  /* Variant C containers */
  /** Grouped container behind habit pills. */
  group: '#EBEBEB',
  groupBorder: '#DFDFDF',
  /** Floating pill buttons / floating tab bar. */
  chrome: 'rgba(255, 255, 255, 0.92)',
  /** Round action button at the end of a habit pill. */
  pillButton: '#FFFFFF',

  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.40)',
  shadow: '#000000',
} as const;

export type ColorTokens = { readonly [K in keyof typeof lightColors]: string };

export const darkColors: ColorTokens = {
  background: '#000000',
  surface: '#1C1C1E',
  surfaceMuted: '#2C2C2E',
  border: '#2C2C2E',
  borderStrong: '#7C7C82',
  text: '#F2F2F7',
  secondary: '#A1A1A6',
  placeholder: '#A1A1A6',

  primary: '#7A73FF',
  primaryAction: '#5A52E0',
  primaryPressed: '#4A43C4',
  primarySoft: '#26244A',
  primaryText: '#A5A0FF',
  onPrimary: '#FFFFFF',

  purple: '#8B85FF',
  purpleSoft: '#26244A',
  purpleText: '#B7B3FF',

  accent: '#FFB84D',
  accentSoft: '#3A2C10',
  accentText: '#FFC970',
  onAccent: '#1C1C1E',

  xp: '#5A52E0',
  xpSoft: '#26244A',
  xpText: '#A5A0FF',
  onXp: '#FFFFFF',
  xpBar: '#7A73FF',
  reward: '#8B85FF',
  rewardSoft: '#26244A',
  rewardText: '#B7B3FF',
  rewardIcon: '#B7B3FF',
  onReward: '#FFFFFF',

  streak: '#FF9F0A',
  streakSoft: '#3A2C10',

  success: '#178741',
  successSoft: '#12301E',
  successText: '#4ADE80',
  onSuccess: '#FFFFFF',
  warning: '#FF9F0A',
  warningSoft: '#3A2C10',
  warningText: '#FFC970',
  error: '#FF453A',
  errorFill: '#DC2626',
  onError: '#FFFFFF',
  errorSoft: '#3B1414',
  errorText: '#FF7A72',
  info: '#7A73FF',
  infoSoft: '#26244A',
  infoText: '#A5A0FF',
  focusRing: '#A5A0FF',

  group: '#1C1C1E',
  groupBorder: '#2C2C2E',
  chrome: 'rgba(44, 44, 46, 0.92)',
  pillButton: 'rgba(0, 0, 0, 0.45)',

  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.60)',
  shadow: '#000000',
};

export const palettes: Record<ColorScheme, ColorTokens> = { light: lightColors, dark: darkColors };

/* ------------------------------------------------------------------------------------------ */
/* Habit colours                                                                               */
/* ------------------------------------------------------------------------------------------ */

/**
 * Display colours of one habit colour.
 * - `fill`: pill fill, done pill, ring stroke, check glyph on white (white text ≥ 4.5:1).
 * - `tint`: unfilled part of a pill, HabitIcon ground.
 * - `ink`: text / icons on `tint` (≥ 4.5:1).
 * - `onFill`: text / icons on `fill`.
 */
export interface HabitColor {
  fill: string;
  tint: string;
  ink: string;
  onFill: string;
}

type HabitColorSet = Record<ColorScheme, HabitColor>;

const habit = (
  fill: string,
  lightTint: string,
  lightInk: string,
  darkTint: string,
): HabitColorSet => ({
  light: { fill, tint: lightTint, ink: lightInk, onFill: '#FFFFFF' },
  dark: { fill, tint: darkTint, ink: '#FFFFFF', onFill: '#FFFFFF' },
});

/**
 * Keyed by the hex the backend stores (`HABIT_COLORS`, `Habit.color`). The stored value is a
 * colour *key*: the database and API never change; the app maps it to darkened display colours.
 */
export const habitPalette: Record<string, HabitColorSet> = {
  '#F97316': habit('#C45305', '#F6E3D7', '#AB4804', '#4E2C16'), // orange
  '#22C55E': habit('#178741', '#DAECE1', '#147639', '#1A3C28'), // green
  '#3B82F6': habit('#1C6EF5', '#DBE8FD', '#0A5CE3', '#1C355E'), // blue
  '#8B5CF6': habit('#8554F6', '#EBE4FE', '#743CF5', '#3C2D5F'), // violet
  '#EC4899': habit('#E1177B', '#FADAEA', '#BF1368', '#571A3A'), // pink
  '#F59E0B': habit('#A46907', '#F0E7D7', '#905C06', '#453317'), // amber
  '#14B8A6': habit('#0E8478', '#D8EBE9', '#0C7369', '#183B39'), // teal
  '#64748B': habit('#64748B', '#E6E9EC', '#5A687D', '#32363F'), // slate
};

/** Unknown / legacy values fall back to slate. */
const FALLBACK_HABIT = '#64748B';

/** Display colours for a stored habit colour (case-insensitive). */
export function habitColor(
  stored: string | null | undefined,
  scheme: ColorScheme = 'light',
): HabitColor {
  const key = (stored ?? '').toUpperCase();
  return (habitPalette[key] ?? habitPalette[FALLBACK_HABIT])[scheme];
}
