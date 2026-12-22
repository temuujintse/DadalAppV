import { useMutation, useQuery, type UseMutationOptions } from '@tanstack/react-query';
import { api } from '@/services/api/client';
import { ApiError, errorMessage } from '@/services/api/errors';
import { isOnline } from '@/services/offline/connectivity';
import { queryClient, queryKeys } from '@/services/query-client';
import type { AIStatus } from '@/types/api';

/**
 * The user's AI opt-out (privacy decision #2, 2026-12-17).
 * Backend: `GET /ai/preferences`, `PATCH /ai/preferences { aiEnabled }` → `AIPreferencesDto`.
 * With `aiEnabled: false` the orchestrator refuses every AI call for this user
 * (`/ai/status` → `reason: USER_DISABLED`); pet bubbles fall back to templates.
 * Online-only: the switch is never queued in the offline outbox.
 */
export interface AIPreferences {
  aiEnabled: boolean;
  goals: string | null;
  availableMinutesPerDay: number | null;
  preferredDifficulty: 'EASY' | 'MEDIUM' | 'HARD' | null;
}

export const aiPreferencesKey = ['ai', 'preferences'] as const;

export const AI_PREF_MESSAGES = {
  offline: 'AI тохиргоог өөрчлөхөд интернэт холболт шаардлагатай.',
  failed: 'AI тохиргоог хадгалж чадсангүй. Дахин оролдоно уу.',
  loadFailed: 'AI тохиргоог ачаалж чадсангүй.',
  off: 'AI унтраалттай',
  offHint: 'AI зөвлөгч, төлөвлөгөө, тайлбар ажиллахгүй. Таны мэдээлэл AI руу илгээгдэхгүй.',
  onHint: 'Дадлын санал, өдрийн төлөвлөгөө, ахицын тайлбарыг AI бэлдэнэ.',
} as const;

export class AIPreferenceError extends Error {
  constructor(
    readonly reason: 'offline' | 'other',
    message: string,
  ) {
    super(message);
    this.name = 'AIPreferenceError';
  }
}

export async function setAIEnabled(aiEnabled: boolean): Promise<AIPreferences> {
  if (!isOnline()) throw new AIPreferenceError('offline', AI_PREF_MESSAGES.offline);
  try {
    return await api.patch<AIPreferences>('/ai/preferences', { aiEnabled });
  } catch (err) {
    if (err instanceof ApiError && err.isNetwork) {
      throw new AIPreferenceError('offline', AI_PREF_MESSAGES.offline);
    }
    // Server copy is already Mongolian (validation, rate limit); anything else gets ours.
    throw new AIPreferenceError(
      'other',
      err instanceof ApiError ? errorMessage(err) : AI_PREF_MESSAGES.failed,
    );
  }
}

/**
 * What `/ai/status` will say once the switch is saved, so entry points react immediately.
 * Server-wide reasons (DISABLED, NOT_CONFIGURED) win over the user's choice, as on the backend.
 */
export function statusAfterToggle(status: AIStatus | undefined, aiEnabled: boolean) {
  if (!status) return status;
  if (status.reason === 'DISABLED' || status.reason === 'NOT_CONFIGURED') return status;
  return aiEnabled
    ? { ...status, enabled: true, reason: null }
    : { ...status, enabled: false, reason: 'USER_DISABLED' as const };
}

export function useAIPreferences() {
  return useQuery({
    queryKey: aiPreferencesKey,
    queryFn: () => api.get<AIPreferences>('/ai/preferences'),
  });
}

interface ToggleContext {
  prefs?: AIPreferences;
  status?: AIStatus;
}

/** Optimistic: the switch and every AI entry point flip at once; rolled back on failure. */
export const setAIEnabledMutation: UseMutationOptions<
  AIPreferences,
  AIPreferenceError,
  boolean,
  ToggleContext
> = {
  mutationFn: setAIEnabled,
  onMutate: async (aiEnabled) => {
    await queryClient.cancelQueries({ queryKey: aiPreferencesKey });
    await queryClient.cancelQueries({ queryKey: queryKeys.aiStatus });
    const prefs = queryClient.getQueryData<AIPreferences>(aiPreferencesKey);
    const status = queryClient.getQueryData<AIStatus>(queryKeys.aiStatus);
    if (prefs) queryClient.setQueryData<AIPreferences>(aiPreferencesKey, { ...prefs, aiEnabled });
    queryClient.setQueryData(queryKeys.aiStatus, statusAfterToggle(status, aiEnabled));
    return { prefs, status };
  },
  onError: (_err, _on, ctx) => {
    if (ctx?.prefs) queryClient.setQueryData(aiPreferencesKey, ctx.prefs);
    if (ctx?.status) queryClient.setQueryData(queryKeys.aiStatus, ctx.status);
  },
  onSuccess: (prefs) => queryClient.setQueryData(aiPreferencesKey, prefs),
  // Status, coach lists and insights all depend on the switch.
  onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.ai }),
};

export function useSetAIEnabled() {
  return useMutation(setAIEnabledMutation);
}
