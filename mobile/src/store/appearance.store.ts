import { getMeta, setMeta } from '@/services/offline/db';
import { AppearancePreference, useAppearanceStore } from '@/theme/appearance';

/** Appearance option (Систем / Цайвар / Бараан), stored on the device like the motion option. */
const KEY = 'pref:appearance';

const isPreference = (v: unknown): v is AppearancePreference =>
  v === 'system' || v === 'light' || v === 'dark';

export async function loadAppearancePreference(): Promise<void> {
  try {
    const stored = await getMeta(KEY);
    if (isPreference(stored)) useAppearanceStore.setState({ preference: stored });
  } catch {
    /* keep the default */
  }
}

export async function setAppearancePreference(preference: AppearancePreference): Promise<void> {
  useAppearanceStore.setState({ preference });
  try {
    await setMeta(KEY, preference);
  } catch {
    /* applies for this session even if it cannot be saved */
  }
}
