import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { api } from '@/services/api/client';
import { getDb } from '@/services/offline/db';
import { purgeOfflineUser } from '@/services/offline/lifecycle';
import { resetOutbox } from '@/services/offline/outbox';
import { forgetQueries } from '@/services/offline/query-persist';

jest.mock('@/services/offline/db', () => ({ getDb: jest.fn() }));
jest.mock('@/services/offline/outbox', () => ({ loadOutbox: jest.fn(), resetOutbox: jest.fn() }));
jest.mock('@/services/offline/query-persist', () => ({
  forgetQueries: jest.fn(),
  hydrateQueries: jest.fn(),
}));
jest.mock('@/services/offline/connectivity', () => ({
  reportServerReachable: jest.fn(),
  reportServerUnreachable: jest.fn(),
}));
jest.mock('@/store/session.store', () => ({
  useSessionStore: { getState: () => ({ tokens: { accessToken: 'a', refreshToken: 'r' } }) },
}));
jest.mock('@/services/api/config', () => ({
  API_BASE_URL: 'http://api.test/api/v1',
  REQUEST_TIMEOUT_MS: 1000,
}));

describe('purgeOfflineUser', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('forgets the in-memory state and deletes every row of that user', async () => {
    const runAsync = jest.fn(async () => undefined);
    jest.mocked(getDb).mockResolvedValue({
      withExclusiveTransactionAsync: async (fn: (tx: unknown) => Promise<void>) => fn({ runAsync }),
    } as never);

    await purgeOfflineUser('user-1');

    expect(resetOutbox).toHaveBeenCalled();
    expect(forgetQueries).toHaveBeenCalledWith('user-1');
    const sql = runAsync.mock.calls.map((c) => (c as unknown[])[0] as string);
    expect(sql.some((q) => q.includes('FROM outbox'))).toBe(true);
    expect(sql.some((q) => q.includes('FROM sync_issues'))).toBe(true);
    expect(sql.some((q) => q.includes('FROM query_cache'))).toBe(true);
    expect(sql.some((q) => q.includes('FROM meta'))).toBe(true);
    for (const call of runAsync.mock.calls) expect((call as unknown[])[1]).toEqual(['user-1']);
  });
});

describe('api client', () => {
  it('resolves a 204 No Content response without parsing a body', async () => {
    const fetchMock = jest.fn(async () => new Response(null, { status: 204 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(api.delete('/users/me', { body: { password: 'p' } })).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://api.test/api/v1/users/me');
    expect(init.method).toBe('DELETE');
    expect(init.body).toBe(JSON.stringify({ password: 'p' }));
  });
});
