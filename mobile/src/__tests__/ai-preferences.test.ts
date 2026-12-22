import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { MutationObserver } from '@tanstack/react-query';
import {
  AI_PREF_MESSAGES,
  AIPreferenceError,
  aiPreferencesKey,
  setAIEnabled,
  setAIEnabledMutation,
  statusAfterToggle,
  type AIPreferences,
} from '@/features/ai/preferences';
import { api } from '@/services/api/client';
import { ApiError } from '@/services/api/errors';
import { isOnline } from '@/services/offline/connectivity';
import { queryClient, queryKeys } from '@/services/query-client';
import type { AIStatus } from '@/types/api';

jest.mock('@/services/api/client', () => ({ api: { patch: jest.fn(), get: jest.fn() } }));
jest.mock('@/services/offline/connectivity', () => ({ isOnline: jest.fn() }));

const mockPatch = jest.mocked(api.patch);
const mockGet = jest.mocked(api.get);
const mockOnline = jest.mocked(isOnline);

const prefs = (aiEnabled: boolean): AIPreferences => ({
  aiEnabled,
  goals: null,
  availableMinutesPerDay: null,
  preferredDifficulty: null,
});
const status = (over: Partial<AIStatus> = {}): AIStatus => ({
  enabled: true,
  reason: null,
  dailyLimit: 20,
  usedToday: 2,
  remainingToday: 18,
  ...over,
});

async function failure(promise: Promise<unknown>): Promise<AIPreferenceError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(AIPreferenceError);
    return err as AIPreferenceError;
  }
  throw new Error('expected a failure');
}

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  mockOnline.mockReturnValue(true);
  // Background refetches after invalidation must never fail the test.
  mockGet.mockImplementation(() => new Promise(() => {}));
});

describe('setAIEnabled', () => {
  it('sends PATCH /ai/preferences with only aiEnabled', async () => {
    mockPatch.mockResolvedValue(prefs(false));
    await expect(setAIEnabled(false)).resolves.toEqual(prefs(false));
    expect(mockPatch).toHaveBeenCalledWith('/ai/preferences', { aiEnabled: false });
  });

  it('refuses offline without calling the server', async () => {
    mockOnline.mockReturnValue(false);
    const err = await failure(setAIEnabled(false));
    expect(err.reason).toBe('offline');
    expect(err.message).toBe(AI_PREF_MESSAGES.offline);
    expect(mockPatch).not.toHaveBeenCalled();
  });

  it('maps network errors to the Mongolian offline message', async () => {
    mockPatch.mockRejectedValue(ApiError.client('TIMEOUT'));
    const err = await failure(setAIEnabled(true));
    expect(err.reason).toBe('offline');
    expect(err.message).toBe(AI_PREF_MESSAGES.offline);
  });

  it('keeps the server message for API errors and uses ours for unknown ones', async () => {
    mockPatch.mockRejectedValue(new ApiError(400, 'VALIDATION_ERROR', 'Буруу утга'));
    expect((await failure(setAIEnabled(true))).message).toBe('Буруу утга');
    mockPatch.mockRejectedValue(new Error('boom'));
    expect((await failure(setAIEnabled(true))).message).toBe(AI_PREF_MESSAGES.failed);
  });
});

describe('statusAfterToggle', () => {
  it('turning off marks the status USER_DISABLED', () => {
    expect(statusAfterToggle(status(), false)).toMatchObject({
      enabled: false,
      reason: 'USER_DISABLED',
    });
  });

  it('turning on clears USER_DISABLED', () => {
    expect(
      statusAfterToggle(status({ enabled: false, reason: 'USER_DISABLED' }), true),
    ).toMatchObject({ enabled: true, reason: null });
  });

  it('server-wide reasons win over the user switch', () => {
    const off = status({ enabled: false, reason: 'NOT_CONFIGURED' });
    expect(statusAfterToggle(off, true)).toBe(off);
    const disabled = status({ enabled: false, reason: 'DISABLED' });
    expect(statusAfterToggle(disabled, false)).toBe(disabled);
  });

  it('passes through a missing status', () => {
    expect(statusAfterToggle(undefined, false)).toBeUndefined();
  });
});

describe('useSetAIEnabled mutation (optimistic cache)', () => {
  const run = (on: boolean) => new MutationObserver(queryClient, setAIEnabledMutation).mutate(on);

  it('flips preferences and status immediately and keeps the server answer', async () => {
    queryClient.setQueryData(aiPreferencesKey, prefs(true));
    queryClient.setQueryData(queryKeys.aiStatus, status());
    let resolve!: (p: AIPreferences) => void;
    mockPatch.mockReturnValue(new Promise<AIPreferences>((r) => (resolve = r)));

    const done = run(false);
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(queryClient.getQueryData<AIPreferences>(aiPreferencesKey)?.aiEnabled).toBe(false);
    expect(queryClient.getQueryData<AIStatus>(queryKeys.aiStatus)?.reason).toBe('USER_DISABLED');

    resolve(prefs(false));
    await done;
    expect(queryClient.getQueryData<AIPreferences>(aiPreferencesKey)?.aiEnabled).toBe(false);
  });

  it('rolls back both caches when saving fails', async () => {
    queryClient.setQueryData(aiPreferencesKey, prefs(false));
    queryClient.setQueryData(
      queryKeys.aiStatus,
      status({ enabled: false, reason: 'USER_DISABLED' }),
    );
    mockOnline.mockReturnValue(false);

    await expect(run(true)).rejects.toBeInstanceOf(AIPreferenceError);
    expect(queryClient.getQueryData<AIPreferences>(aiPreferencesKey)?.aiEnabled).toBe(false);
    expect(queryClient.getQueryData<AIStatus>(queryKeys.aiStatus)?.reason).toBe('USER_DISABLED');
  });
});
