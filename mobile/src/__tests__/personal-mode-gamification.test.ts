import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  familyScope,
  showsFamilyFeatures,
  visibleQuests,
} from '@/features/gamification/family-scope';
import { api } from '@/services/api/client';
import { celebrateClaim, celebrateCompletion, useCelebrationStore } from '@/store/celebration.store';
import type { ClaimResult, CompletionResult, Me, Quest } from '@/types/api';

// The project has no Node typings; type only what the source scans below need.
const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: 'utf8') => string;
}>('fs');
/** mobile/ root, from this test file's own path. */
const root = (expect.getState().testPath ?? '').replace(/src[\\/]__tests__[\\/].*$/, '');
const read = (file: string) => readFileSync(root + file, 'utf8');

jest.mock('@/services/api/client', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

function me(family: Me['family'] = null): Me {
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
      onboardingCompletedAt: '2026-12-22T09:00:00.000Z',
    },
    family,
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

function quest(id: string, scope: Quest['scope']): Quest {
  return {
    id,
    key: null,
    title: id,
    description: '',
    icon: 'target',
    period: 'DAILY',
    scope,
    goalType: 'COMPLETE_HABITS',
    target: 2,
    progress: 0,
    status: 'IN_PROGRESS',
    xpReward: 10,
    familyXpReward: 0,
    periodKey: '2026-12-22',
    resetsAt: '2026-12-23T00:00:00.000Z',
    claimedAt: null,
    claimedBy: null,
  };
}

describe('familyScope (D22 personal mode guard for family-only gamification)', () => {
  it('waits for /auth/me before allowing any family-only call', () => {
    expect(familyScope(undefined)).toBe('loading');
    expect(showsFamilyFeatures(undefined)).toBe(false);
  });

  it('no family → personal: rewards entry and family sections hidden', () => {
    expect(familyScope(me())).toBe('personal');
    expect(showsFamilyFeatures(me())).toBe(false);
  });

  it('family member → full family UI', () => {
    expect(familyScope(me(FAMILY))).toBe('family');
    expect(showsFamilyFeatures(me(FAMILY))).toBe(true);
  });
});

describe('visibleQuests', () => {
  const list = [quest('u1', 'USER'), quest('f1', 'FAMILY'), quest('u2', 'USER')];

  it('hides family quests in personal mode', () => {
    expect(visibleQuests(list, false).map((q) => q.id)).toEqual(['u1', 'u2']);
  });

  it('keeps every quest for a family member', () => {
    expect(visibleQuests(list, true)).toEqual(list);
  });
});

describe('celebrations for a personal user', () => {
  beforeEach(() => {
    useCelebrationStore.setState({ toast: null, queue: [] });
    jest.clearAllMocks();
  });

  const personalLevel = {
    level: 2,
    lifetimeXP: 120,
    balanceXP: 120,
    xpIntoLevel: 20,
    xpForNextLevel: 150,
    leveledUp: true,
  };

  it('completion with family null: personal level-up only, no family XP, no API call', () => {
    celebrateCompletion({
      replayed: false,
      rewards: { personalXP: 20, familyXP: 0, petXP: 5 },
      gamification: personalLevel,
      family: null,
      pet: null,
      accessoriesUnlocked: [],
      questsCompleted: [],
      achievementsUnlocked: [],
    } as unknown as CompletionResult);
    const s = useCelebrationStore.getState();
    expect(s.toast).toMatchObject({ personalXP: 20, familyXP: 0 });
    expect(s.queue).toHaveLength(1);
    expect(s.queue[0].primary).toEqual({ kind: 'levelUp', level: 2, scope: 'personal' });
    expect(s.queue[0].extras).toEqual([]);
    for (const fn of Object.values(api)) expect(fn).not.toHaveBeenCalled();
  });

  it('quest claim with family null: no family level-up', () => {
    celebrateClaim({
      quest: quest('u1', 'USER'),
      rewards: { personalXP: 15, familyXP: 0 },
      gamification: { ...personalLevel, leveledUp: false },
      family: null,
      achievementsUnlocked: [],
    } as unknown as ClaimResult);
    const s = useCelebrationStore.getState();
    expect(s.toast).toMatchObject({ personalXP: 15, familyXP: 0 });
    expect(s.queue).toEqual([]);
  });
});

/**
 * Screens shared by both modes must not reach family-only endpoints (404 NOT_IN_FAMILY):
 * rewards/redemptions, families/current*, gamification/family, gamification/leaderboard.
 */
describe('ungated screens never use family-only queries', () => {
  const familyOnly =
    /\buse(Family|Members|Invites|Rewards|Redemptions|FamilyGamification|Leaderboard)\(|\/rewards['`?]|\/redemptions|\/families\/current|'\/gamification\/(family|leaderboard)\b/;

  it.each([
    'app/progress.tsx',
    'app/quests.tsx',
    'src/features/gamification/components/CelebrationHost.tsx',
    'src/store/celebration.store.ts',
  ])('%s', (file) => {
    expect(read(file)).not.toMatch(familyOnly);
  });

  it('/rewards mounts its family queries only after familyScope says "family"', () => {
    const src = read('app/rewards.tsx');
    const screen = src.slice(
      src.indexOf('export default function RewardsScreen'),
      src.indexOf('function PersonalRewards'),
    );
    expect(screen).toMatch(/familyScope\(me\.data\)/);
    expect(screen).toMatch(/scope === 'family'\) return <RewardsContent \/>/);
    expect(screen).not.toMatch(familyOnly);
    expect(src).toMatch(/router\.push\('\/create-family'\)/);
    expect(src).toMatch(/router\.push\('\/join-family'\)/);
  });

  it('pet tab shows the rewards entry only with a family', () => {
    const src = read('app/(tabs)/pet.tsx');
    expect(src).toMatch(/\{familyFeatures \? \(\s*<EntryRow[\s\S]*?router\.push\('\/rewards'\)/);
  });
});
