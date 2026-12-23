import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { completeOnboarding } from '@/features/profile/api';
import { api } from '@/services/api/client';
import { queryClient, queryKeys } from '@/services/query-client';
import type { Me } from '@/types/api';
import { isPersonalMode, meRouteInput, routeAccess } from '@/utils/route-access';

jest.mock('@/services/api/client', () => ({ api: { patch: jest.fn() } }));

const mockPatch = jest.mocked(api.patch);

function me(overrides: { family?: Me['family']; onboardingCompletedAt?: string | null } = {}): Me {
  return {
    id: 'user-1',
    email: 'a@example.com',
    createdAt: '2026-12-22T00:00:00.000Z',
    profile: {
      displayName: 'Бат',
      avatarKey: 'fox',
      photoUrl: null,
      timezone: 'Asia/Ulaanbaatar',
      locale: 'mn',
      onboardingCompletedAt: overrides.onboardingCompletedAt ?? null,
    },
    family: overrides.family ?? null,
    gamification: { level: 1, lifetimeXP: 0, balanceXP: 0 },
  } as Me;
}

const FAMILY: NonNullable<Me['family']> = {
  id: 'f1',
  name: 'Батынхан',
  avatarKey: 'ger',
  memberId: 'm1',
  role: 'OWNER',
};
const DONE = '2026-12-22T09:00:00.000Z';

describe('routeAccess (root guard, D22)', () => {
  it('signed out → auth only', () => {
    expect(routeAccess({ signedIn: false, hasFamily: false, onboardingDone: true })).toEqual({
      auth: true,
      onboarding: false,
      app: false,
      entry: '/welcome',
    });
  });

  it('no family + no choice → onboarding chooser', () => {
    expect(routeAccess({ signedIn: true, ...meRouteInput(me()) })).toEqual({
      auth: false,
      onboarding: true,
      app: false,
      entry: '/family-setup',
    });
  });

  it('no family + personal (onboarding done) → tabs; create / join stay reachable', () => {
    expect(
      routeAccess({ signedIn: true, ...meRouteInput(me({ onboardingCompletedAt: DONE })) }),
    ).toEqual({ auth: false, onboarding: true, app: true, entry: '/home' });
  });

  it.each([null, DONE])('family → tabs, no onboarding (onboardingCompletedAt=%s)', (done) => {
    expect(
      routeAccess({
        signedIn: true,
        ...meRouteInput(me({ family: FAMILY, onboardingCompletedAt: done })),
      }),
    ).toEqual({ auth: false, onboarding: false, app: true, entry: '/home' });
  });

  it('personal mode only without a family (a family always wins)', () => {
    expect(isPersonalMode(undefined)).toBe(false);
    expect(isPersonalMode(me())).toBe(false);
    expect(isPersonalMode(me({ onboardingCompletedAt: DONE }))).toBe(true);
    expect(isPersonalMode(me({ family: FAMILY, onboardingCompletedAt: DONE }))).toBe(false);
  });
});

describe('completeOnboarding ("Ганцаараа эхлэх")', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryClient.clear();
  });

  it('saves the choice on the server and updates /auth/me so the guard opens the tabs', async () => {
    const updated = me({ onboardingCompletedAt: DONE });
    queryClient.setQueryData(queryKeys.me, me());
    mockPatch.mockResolvedValueOnce(updated);

    await completeOnboarding();

    expect(mockPatch).toHaveBeenCalledWith('/users/me', { onboardingCompleted: true });
    const cached = queryClient.getQueryData<Me>(queryKeys.me);
    expect(cached).toEqual(updated);
    expect(routeAccess({ signedIn: true, ...meRouteInput(cached) }).entry).toBe('/home');
  });

  it('a failed request leaves the user on the chooser', async () => {
    queryClient.setQueryData(queryKeys.me, me());
    mockPatch.mockRejectedValueOnce(new Error('offline'));

    await expect(completeOnboarding()).rejects.toThrow('offline');
    expect(
      routeAccess({ signedIn: true, ...meRouteInput(queryClient.getQueryData(queryKeys.me)) }).app,
    ).toBe(false);
  });
});
