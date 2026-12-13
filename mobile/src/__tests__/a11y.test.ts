import { describe, expect, it } from '@jest/globals';
import { darkColors, habitColor, habitPalette, lightColors, palettes } from '@/theme';
import { contrastRatio } from '@/utils/contrast';

/** WCAG AA for normal-size text. */
const AA = 4.5;
/** WCAG non-text (icons, control edges, fills that carry meaning). */
const NON_TEXT = 3;

const SCHEMES = Object.entries(palettes) as [keyof typeof palettes, typeof lightColors][];

/** Mirrors backend HABIT_COLORS (the stored colour keys). */
const STORED_HABIT_COLORS = [
  '#F97316',
  '#22C55E',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#F59E0B',
  '#14B8A6',
  '#64748B',
];

describe('contrast helper', () => {
  it('computes known ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });
});

describe('theme schemes', () => {
  it('light and dark have identical keys', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });
});

describe.each(SCHEMES)('%s scheme contrast', (_scheme, c) => {
  it.each([
    'text',
    'secondary',
    'placeholder',
    'primaryText',
    'purpleText',
    'accentText',
    'successText',
    'warningText',
    'errorText',
    'infoText',
    'xpText',
    'rewardText',
  ] as const)('%s is readable on background, surface and surfaceMuted', (key) => {
    for (const ground of [c.background, c.surface]) {
      expect(contrastRatio(c[key], ground)).toBeGreaterThanOrEqual(AA);
    }
    if (key === 'text' || key === 'secondary') {
      expect(contrastRatio(c[key], c.surfaceMuted)).toBeGreaterThanOrEqual(AA);
    }
  });

  it('keeps buttons and filled badges readable', () => {
    expect(contrastRatio(c.onPrimary, c.primaryAction)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.onPrimary, c.primaryPressed)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.onXp, c.xp)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.onSuccess, c.success)).toBeGreaterThanOrEqual(AA);
    // Reward badge: white on the secondary violet is for icons / ≥ 20px bold numbers only.
    expect(contrastRatio(c.onReward, c.reward)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it('keeps tinted banners and chips readable', () => {
    expect(contrastRatio(c.primaryText, c.primarySoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.purpleText, c.purpleSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.accentText, c.accentSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.errorText, c.errorSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.warningText, c.warningSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.successText, c.successSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.infoText, c.infoSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.text, c.streakSoft)).toBeGreaterThanOrEqual(AA);
  });

  it('keeps marks and control edges visible', () => {
    expect(contrastRatio(c.borderStrong, c.surface)).toBeGreaterThanOrEqual(NON_TEXT);
    expect(contrastRatio(c.primary, c.surfaceMuted)).toBeGreaterThanOrEqual(NON_TEXT);
    expect(contrastRatio(c.xpBar, c.surfaceMuted)).toBeGreaterThanOrEqual(NON_TEXT);
    expect(contrastRatio(c.streak, c.surface)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.streak, c.streakSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.error, c.surface)).toBeGreaterThanOrEqual(NON_TEXT);
    expect(contrastRatio(c.focusRing, c.surface)).toBeGreaterThanOrEqual(NON_TEXT);
  });
});

type Tokens = typeof lightColors;
type Key = keyof Tokens;

/**
 * Foreground / ground pairs as the components actually use them. `min` is AA for text and
 * NON_TEXT for icons, dots and control marks. Add a row when a component pairs tokens in a new way.
 */
const USAGE_PAIRS: { where: string; fg: Key; bg: Key; min: number }[] = [
  // Notifications
  { where: 'BellButton badge count', fg: 'onError', bg: 'errorFill', min: AA },
  { where: 'BellButton bell icon', fg: 'text', bg: 'surface', min: NON_TEXT },
  // Habits / sync
  { where: 'HabitCard pending-sync icon', fg: 'warningText', bg: 'surface', min: NON_TEXT },
  { where: 'HabitCard family icon', fg: 'secondary', bg: 'surface', min: NON_TEXT },
  { where: 'SyncCard offline dot', fg: 'warningText', bg: 'warningSoft', min: NON_TEXT },
  { where: 'SyncCard offline text', fg: 'warningText', bg: 'warningSoft', min: AA },
  { where: 'SyncCard online dot', fg: 'success', bg: 'successSoft', min: NON_TEXT },
  { where: 'SyncCard online text', fg: 'text', bg: 'successSoft', min: AA },
  { where: 'SyncBanner warning', fg: 'warningText', bg: 'warningSoft', min: AA },
  { where: 'SyncBanner error', fg: 'errorText', bg: 'errorSoft', min: AA },
  { where: 'SyncBanner info', fg: 'infoText', bg: 'infoSoft', min: AA },
  // Errors
  { where: 'FormError icon', fg: 'error', bg: 'errorSoft', min: NON_TEXT },
  { where: 'FormError text', fg: 'errorText', bg: 'errorSoft', min: AA },
  { where: 'ErrorState icon bubble', fg: 'error', bg: 'errorSoft', min: NON_TEXT },
  { where: 'InlineError text', fg: 'text', bg: 'errorSoft', min: AA },
  { where: 'InlineError retry', fg: 'errorText', bg: 'errorSoft', min: AA },
  { where: 'Trash icon on card', fg: 'error', bg: 'surface', min: NON_TEXT },
  { where: 'TextField error border', fg: 'error', bg: 'surface', min: NON_TEXT },
  // Buttons & controls
  { where: 'Button primary', fg: 'onPrimary', bg: 'primaryAction', min: AA },
  { where: 'Button secondary', fg: 'text', bg: 'surface', min: AA },
  { where: 'Button ghost', fg: 'primaryText', bg: 'background', min: AA },
  { where: 'Button danger', fg: 'errorText', bg: 'errorSoft', min: AA },
  { where: 'Button quest', fg: 'onAccent', bg: 'accent', min: AA },
  { where: 'Segmented selected', fg: 'primaryText', bg: 'surface', min: AA },
  { where: 'Segmented idle', fg: 'secondary', bg: 'surfaceMuted', min: AA },
  { where: 'Profile camera icon', fg: 'white', bg: 'primaryAction', min: NON_TEXT },
  { where: 'ProgressBar default fill', fg: 'primary', bg: 'surfaceMuted', min: NON_TEXT },
  // Gamification (FH-AI-Game): achievement tile (app/progress.tsx), DailyQuestCard, QuestCard
  { where: 'Reward progress bar fill', fg: 'xpBar', bg: 'surfaceMuted', min: NON_TEXT },
];

describe.each(SCHEMES)('%s scheme — component colour pairs', (_scheme, c) => {
  it.each(USAGE_PAIRS)('$where ($fg on $bg)', ({ fg, bg, min }) => {
    expect(contrastRatio(c[fg], c[bg])).toBeGreaterThanOrEqual(min);
  });
});

describe('habit colours', () => {
  it('maps every stored backend colour', () => {
    expect(Object.keys(habitPalette).sort()).toEqual([...STORED_HABIT_COLORS].sort());
  });

  it('falls back to slate for unknown values and ignores case', () => {
    expect(habitColor('#123456')).toEqual(habitColor('#64748B'));
    expect(habitColor('#f97316', 'dark')).toEqual(habitColor('#F97316', 'dark'));
    expect(habitColor(null).fill).toBe('#64748B');
  });

  describe.each(SCHEMES)('%s scheme', (scheme, c) => {
    it.each(STORED_HABIT_COLORS)('%s is readable as pill, tint and mark', (stored) => {
      const h = habitColor(stored, scheme);
      expect(contrastRatio(h.onFill, h.fill)).toBeGreaterThanOrEqual(AA);
      expect(contrastRatio(h.ink, h.tint)).toBeGreaterThanOrEqual(AA);
      // Ring stroke / check glyph on the card surface.
      expect(contrastRatio(h.fill, c.surface)).toBeGreaterThanOrEqual(NON_TEXT);
    });
  });
});
