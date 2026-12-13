import * as SystemUI from 'expo-system-ui';
import { createContext, ReactNode, useContext, useEffect } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { resolveScheme, useAppearanceStore } from './appearance';
import { ColorScheme, ColorTokens, habitColor, HabitColor, palettes } from './colors';

export interface Theme {
  scheme: ColorScheme;
  isDark: boolean;
  colors: ColorTokens;
  /** Card shadow for this scheme (none in dark: surfaces separate by tone). */
  shadow: { card: object };
  /** Display colours for a stored habit colour (backend HABIT_COLORS value). */
  habit: (stored: string | null | undefined) => HabitColor;
}

const CARD_SHADOW = {
  shadowColor: '#000000',
  shadowOpacity: 0.06,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

function buildTheme(scheme: ColorScheme): Theme {
  return {
    scheme,
    isDark: scheme === 'dark',
    colors: palettes[scheme],
    shadow: { card: scheme === 'dark' ? {} : CARD_SHADOW },
    habit: (stored) => habitColor(stored, scheme),
  };
}

const THEMES: Record<ColorScheme, Theme> = { light: buildTheme('light'), dark: buildTheme('dark') };

/** Default is light, so components rendered outside the provider (tests) still work. */
const ThemeContext = createContext<Theme>(THEMES.light);

/**
 * Resolves the active scheme from the system setting and the in-app override
 * (Систем / Цайвар / Бараан), and keeps native UI (Alert, Switch, keyboard, pickers, the root
 * view behind screens) in the same scheme.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = useAppearanceStore((s) => s.preference);
  const scheme = resolveScheme(preference, system);
  const theme = THEMES[scheme];

  useEffect(() => {
    Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
  }, [preference]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => undefined);
  }, [theme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/**
 * Themed styles, created once per scheme and shared by every instance:
 *
 *   const useStyles = makeStyles((c) => StyleSheet.create({ card: { backgroundColor: c.surface } }));
 *   function Card() { const styles = useStyles(); ... }
 */
export function makeStyles<T>(factory: (colors: ColorTokens, theme: Theme) => T): () => T {
  const cache: Partial<Record<ColorScheme, T>> = {};
  return function useStyles(): T {
    const theme = useTheme();
    return (cache[theme.scheme] ??= factory(theme.colors, theme));
  };
}
