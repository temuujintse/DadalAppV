import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { usePetAnimationStore } from '@/features/pets/animation/pet-animation';
import {
  celebrateClaim,
  celebrateCompletion,
  type Celebration,
  mergeCelebrations,
  type ModalCelebration,
  tierOf,
  useCelebrationStore,
} from '@/store/celebration.store';
import type { CompletionResult } from '@/types/api';

const base: CompletionResult = {
  completion: {
    id: 'c1',
    habitId: 'h1',
    localDate: '2026-11-21',
    completedBy: { userId: 'u1', displayName: 'Сараа', avatarKey: 'fox', photoUrl: null },
    note: null,
    source: 'ONLINE',
    createdAt: '2026-11-21T08:00:00Z',
  },
  streak: { current: 1, longest: 1 },
  replayed: false,
  rewards: { personalXP: 20, familyXP: 20, petXP: 0 },
  gamification: {
    level: 2,
    lifetimeXP: 120,
    balanceXP: 120,
    xpIntoLevel: 20,
    xpForNextLevel: 150,
    leveledUp: true,
  },
  family: {
    level: 1,
    lifetimeXP: 40,
    balanceXP: 40,
    xpIntoLevel: 40,
    xpForNextLevel: 100,
    leveledUp: false,
  },
  pet: {
    level: 1,
    lifetimeXP: 20,
    xpIntoLevel: 20,
    xpForNextLevel: 100,
    happiness: 85,
    leveledUp: false,
  },
  accessoriesUnlocked: [],
  questsCompleted: [{ id: 'q1', title: 'Өдрийн хоёр алхам', scope: 'USER' }],
  achievementsUnlocked: [
    {
      id: 'a1',
      key: 'first_step',
      title: 'Анхны алхам',
      description: 'x',
      icon: 'footprints',
      xpReward: 25,
    },
  ],
};

describe('celebrateCompletion', () => {
  beforeEach(() => useCelebrationStore.setState({ toast: null, queue: [] }));
  afterEach(() => usePetAnimationStore.getState().reset());

  it('shows the XP toast and merges everything into one level-up celebration', () => {
    celebrateCompletion(base);
    const s = useCelebrationStore.getState();
    expect(s.toast).toMatchObject({ personalXP: 20, familyXP: 20, petXP: 0 });
    expect(s.queue).toHaveLength(1);
    expect(kinds(s.queue[0])).toEqual(['levelUp', 'achievement', 'questReady']);
    expect(s.queue[0].tier).toBe(3);
    s.dismiss();
    expect(useCelebrationStore.getState().queue).toEqual([]);
  });

  it('a habit with nothing unlocked is T1 only: toast, no celebration card', () => {
    celebrateCompletion({
      ...base,
      gamification: { ...base.gamification, leveledUp: false },
      achievementsUnlocked: [],
      questsCompleted: [],
    });
    const s = useCelebrationStore.getState();
    expect(s.toast).not.toBeNull();
    expect(s.queue).toEqual([]);
  });

  it('stays silent for replayed requests (nothing new was earned)', () => {
    celebrateCompletion({ ...base, replayed: true });
    const s = useCelebrationStore.getState();
    expect(s.toast).toBeNull();
    expect(s.queue).toEqual([]);
  });
});

const kinds = (c: Celebration) => [c.primary, ...c.extras].map((i) => i.kind);
const achievement = (id: string): ModalCelebration => ({
  kind: 'achievement',
  achievement: { ...base.achievementsUnlocked[0], id },
});
const quest = (id: string): ModalCelebration => ({
  kind: 'questReady',
  quest: { id, title: id, scope: 'USER' },
});

describe('celebration tiers and merging', () => {
  beforeEach(() => useCelebrationStore.setState({ toast: null, queue: [] }));

  it('level-ups are T3, everything else T2', () => {
    expect(tierOf({ kind: 'levelUp', level: 2, scope: 'family' })).toBe(3);
    expect(tierOf({ kind: 'petLevelUp', level: 2 })).toBe(3);
    expect(tierOf(achievement('a'))).toBe(2);
    expect(tierOf(quest('q'))).toBe(2);
  });

  it('a T3 item leads the merge; arrival order is kept for the rest', () => {
    const merged = mergeCelebrations([
      achievement('a'),
      { kind: 'petLevelUp', level: 3 },
      quest('q'),
    ]);
    expect(merged?.tier).toBe(3);
    expect(merged && kinds(merged)).toEqual(['petLevelUp', 'achievement', 'questReady']);
  });

  it('keeps a single quest-ready nudge and returns null for nothing', () => {
    const merged = mergeCelebrations([quest('q1'), quest('q2')]);
    expect(merged?.tier).toBe(2);
    expect(merged?.extras).toEqual([]);
    expect(mergeCelebrations([])).toBeNull();
  });

  it('shows one at a time and merges everything that arrives meanwhile into the next', () => {
    const { enqueue } = useCelebrationStore.getState();
    enqueue([achievement('a1')]);
    enqueue([achievement('a2')]);
    enqueue([{ kind: 'levelUp', level: 4, scope: 'personal' }, quest('q')]);
    const { queue, dismiss } = useCelebrationStore.getState();
    expect(queue).toHaveLength(2);
    expect(kinds(queue[0])).toEqual(['achievement']);
    expect(queue[1].tier).toBe(3);
    expect(kinds(queue[1])).toEqual(['levelUp', 'achievement', 'questReady']);
    dismiss();
    expect(useCelebrationStore.getState().queue).toHaveLength(1);
    useCelebrationStore.getState().dismiss();
    expect(useCelebrationStore.getState().queue).toEqual([]);
  });
});

describe('celebrateClaim', () => {
  beforeEach(() => useCelebrationStore.setState({ toast: null, queue: [] }));

  it('toasts family XP for a family quest without a pet line', () => {
    celebrateClaim({
      quest: {} as never,
      rewards: { personalXP: 0, familyXP: 50, petXP: 0 },
      gamification: { ...base.gamification, leveledUp: false },
      family: { ...base.family!, leveledUp: true, level: 2 },
      achievementsUnlocked: [],
    });
    const s = useCelebrationStore.getState();
    expect(s.toast).toMatchObject({ personalXP: 0, familyXP: 50, petXP: 0 });
    expect(s.queue).toHaveLength(1);
    expect(s.queue[0].primary).toEqual({ kind: 'levelUp', level: 2, scope: 'family' });
    expect(s.queue[0].extras).toEqual([]);
  });
});
