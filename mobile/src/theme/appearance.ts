import { create } from 'zustand';
import type { ColorScheme } from './colors';

/**
 * In-app appearance option: 'system' follows the iOS/Android setting, 'light'/'dark' override it.
 * Pure state (no storage import) so the theme can be used in unit tests; persistence lives in
 * `@/store/appearance.store`.
 */
export type AppearancePreference = 'system' | 'light' | 'dark';

export const useAppearanceStore = create<{ preference: AppearancePreference }>(() => ({
  preference: 'system',
}));

/**
 * Active scheme: a saved 'light'/'dark' wins over the system; 'system' follows it, and an unknown
 * system value (null / 'unspecified') falls back to light.
 */
export function resolveScheme(
  preference: AppearancePreference,
  system: string | null | undefined,
): ColorScheme {
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}
