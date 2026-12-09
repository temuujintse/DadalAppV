import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { prepareOfflineUser } from '@/services/offline/lifecycle';
import { useSessionStore } from '@/store/session.store';
import { clearTokens, loadTokens, saveTokens } from '@/services/storage/token-storage';
import type { TokenPair } from '@/types/api';

jest.mock('@/services/storage/token-storage', () => ({
  loadTokens: jest.fn(),
  saveTokens: jest.fn(),
  clearTokens: jest.fn(),
}));
jest.mock('@/services/offline/lifecycle', () => ({
  prepareOfflineUser: jest.fn(),
  forgetOfflineUser: jest.fn(),
}));
jest.mock('@/services/query-client', () => ({
  queryClient: { clear: jest.fn() },
}));

const mockLoadTokens = jest.mocked(loadTokens);
const mockSaveTokens = jest.mocked(saveTokens);
const mockClearTokens = jest.mocked(clearTokens);
const mockPrepareOfflineUser = jest.mocked(prepareOfflineUser);

const userId = '123e4567-e89b-42d3-a456-426614174000';
const sessionId = '123e4567-e89b-42d3-a456-426614174001';

function accessToken(overrides: Record<string, unknown> = {}): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: userId,
    sid: sessionId,
    iss: 'family-habit-api',
    aud: 'family-habit-app',
    exp: Math.floor(Date.now() / 1000) + 60,
    ...overrides,
  })}.signature`;
}

function tokens(accessTokenValue: string): TokenPair {
  return {
    accessToken: accessTokenValue,
    refreshToken: 'refresh',
    accessTokenExpiresAt: '2026-12-10T00:00:00.000Z',
    refreshTokenExpiresAt: '2027-01-01T00:00:00.000Z',
  };
}

describe('session bootstrap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSessionStore.setState({ status: 'loading', tokens: null, userId: null });
  });

  it('discards a corrupted stored access token instead of restoring a session', async () => {
    mockLoadTokens.mockResolvedValue(tokens('corrupted'));

    await useSessionStore.getState().bootstrap();

    expect(mockClearTokens).toHaveBeenCalledTimes(1);
    expect(mockPrepareOfflineUser).not.toHaveBeenCalled();
    expect(useSessionStore.getState()).toMatchObject({ status: 'signedOut', tokens: null, userId: null });
  });

  it('restores only a valid, unexpired access token', async () => {
    const storedTokens = tokens(accessToken());
    mockLoadTokens.mockResolvedValue(storedTokens);

    await useSessionStore.getState().bootstrap();

    expect(mockClearTokens).not.toHaveBeenCalled();
    expect(mockPrepareOfflineUser).toHaveBeenCalledWith(userId);
    expect(useSessionStore.getState()).toMatchObject({ status: 'signedIn', tokens: storedTokens, userId });
  });

  it('does not persist an invalid token returned to setTokens', async () => {
    await expect(useSessionStore.getState().setTokens(tokens('corrupted')))
      .rejects.toThrow('invalid access token');

    expect(mockSaveTokens).not.toHaveBeenCalled();
    expect(mockClearTokens).toHaveBeenCalledTimes(1);
    expect(useSessionStore.getState().status).toBe('signedOut');
  });
});
