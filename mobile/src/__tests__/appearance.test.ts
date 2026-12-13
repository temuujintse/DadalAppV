import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { getMeta, setMeta } from '@/services/offline/db';
import { loadAppearancePreference, setAppearancePreference } from '@/store/appearance.store';
import { resolveScheme, useAppearanceStore } from '@/theme/appearance';

jest.mock('@/services/offline/db', () => ({
  getMeta: jest.fn(),
  setMeta: jest.fn(),
}));

const mockGetMeta = jest.mocked(getMeta);
const mockSetMeta = jest.mocked(setMeta);

describe('resolveScheme (ThemeProvider)', () => {
  it("'system' follows the system scheme", () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
  });

  it("'system' falls back to light when the system scheme is unknown", () => {
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('system', undefined)).toBe('light');
    expect(resolveScheme('system', 'unspecified')).toBe('light');
  });

  it('a saved light/dark preference wins over the system', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('dark', null)).toBe('dark');
  });
});

describe('appearance store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppearanceStore.setState({ preference: 'system' });
  });

  it("defaults to 'system'", () => {
    expect(useAppearanceStore.getState().preference).toBe('system');
  });

  it.each(['light', 'dark', 'system'] as const)('loads a saved %s preference', async (saved) => {
    useAppearanceStore.setState({ preference: saved === 'system' ? 'dark' : 'system' });
    mockGetMeta.mockResolvedValue(saved);
    await loadAppearancePreference();
    expect(mockGetMeta).toHaveBeenCalledWith('pref:appearance');
    expect(useAppearanceStore.getState().preference).toBe(saved);
  });

  it('ignores a missing or invalid stored value', async () => {
    mockGetMeta.mockResolvedValueOnce(null);
    await loadAppearancePreference();
    expect(useAppearanceStore.getState().preference).toBe('system');

    mockGetMeta.mockResolvedValueOnce('sepia');
    await loadAppearancePreference();
    expect(useAppearanceStore.getState().preference).toBe('system');
  });

  it("keeps 'system' when reading storage fails", async () => {
    mockGetMeta.mockRejectedValueOnce(new Error('db closed'));
    await expect(loadAppearancePreference()).resolves.toBeUndefined();
    expect(useAppearanceStore.getState().preference).toBe('system');
  });

  it('applies and saves a new preference', async () => {
    mockSetMeta.mockResolvedValueOnce(undefined);
    await setAppearancePreference('dark');
    expect(useAppearanceStore.getState().preference).toBe('dark');
    expect(mockSetMeta).toHaveBeenCalledWith('pref:appearance', 'dark');
  });

  it('still applies the preference for this session when saving fails', async () => {
    mockSetMeta.mockRejectedValueOnce(new Error('disk full'));
    await expect(setAppearancePreference('light')).resolves.toBeUndefined();
    expect(useAppearanceStore.getState().preference).toBe('light');
  });
});
