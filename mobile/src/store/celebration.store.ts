import { create } from 'zustand';
import { emitPetEvent } from '@/features/pets/animation/pet-animation';
import type {
  AccessoryUnlock,
  AchievementUnlock,
  CareResult,
  ClaimResult,
  CompletionResult,
  QuestCompleted,
} from '@/types/api';

/**
 * Celebration queue, decoupled from business logic: the completion and care flows only
 * *publish* events; CelebrationHost and the pet renderer decide how (and whether, under
 * Reduced Motion) to animate them.
 */
export type ModalCelebration =
  | { kind: 'levelUp'; level: number; scope: 'personal' | 'family' }
  | { kind: 'petLevelUp'; level: number }
  | { kind: 'achievement'; achievement: AchievementUnlock }
  | { kind: 'accessory'; accessory: AccessoryUnlock }
  | { kind: 'questReady'; quest: QuestCompleted };

/**
 * Celebration tiers (Direction B "Crisp & Warm", docs/GAMIFICATION.md):
 * - T1 habit done: XP toast + pet HAPPY (not queued here — `showToast`).
 * - T2 quest ready, achievement, accessory: inline card, no modal.
 * - T3 level-up (user, family, pet): non-blocking sheet.
 */
export type CelebrationTier = 2 | 3;

export function tierOf(c: ModalCelebration): CelebrationTier {
  return c.kind === 'levelUp' || c.kind === 'petLevelUp' ? 3 : 2;
}

/** What is on screen: one celebration; everything that arrived with it is merged in. */
export interface Celebration {
  id: number;
  tier: CelebrationTier;
  /** The headline item (highest tier first, then arrival order). */
  primary: ModalCelebration;
  /** The rest, shown as short lines on the same card. */
  extras: ModalCelebration[];
}

export interface XpToast {
  id: number;
  personalXP: number;
  familyXP: number;
  petXP: number;
}

interface CelebrationState {
  toast: XpToast | null;
  /**
   * [0] is on screen; [1] (at most) holds everything that arrived meanwhile, merged into one.
   * So there is only ever one celebration at a time and never a chain of them.
   */
  queue: Celebration[];
  showToast: (toast: Omit<XpToast, 'id'>) => void;
  clearToast: () => void;
  enqueue: (items: ModalCelebration[]) => void;
  dismiss: () => void;
}

let toastId = 0;
let celebrationId = 0;

const itemsOf = (c: Celebration) => [c.primary, ...c.extras];

/**
 * Merges celebrations into one: the first T3 item (else the first item) leads, the rest become
 * extras in arrival order; only one "quest ready" nudge is kept. Null when there is nothing.
 */
export function mergeCelebrations(items: ModalCelebration[]): Celebration | null {
  let questReady = false;
  const unique = items.filter((c) => {
    if (c.kind !== 'questReady') return true;
    if (questReady) return false;
    questReady = true;
    return true;
  });
  if (unique.length === 0) return null;
  const lead = unique.find((c) => tierOf(c) === 3) ?? unique[0];
  return {
    id: ++celebrationId,
    tier: tierOf(lead),
    primary: lead,
    extras: unique.filter((c) => c !== lead),
  };
}

export const useCelebrationStore = create<CelebrationState>((set) => ({
  toast: null,
  queue: [],
  showToast: (toast) => set({ toast: { ...toast, id: ++toastId } }),
  clearToast: () => set({ toast: null }),
  enqueue: (items) =>
    set((s) => {
      const [current, pending] = s.queue;
      if (!current) {
        const next = mergeCelebrations(items);
        return { queue: next ? [next] : [] };
      }
      const next = mergeCelebrations([...(pending ? itemsOf(pending) : []), ...items]);
      return { queue: next ? [current, next] : [current] };
    }),
  dismiss: () => set((s) => ({ queue: s.queue.slice(1) })),
}));

/** Turns a server completion result into celebration + pet events. */
export function celebrateCompletion(result: CompletionResult): void {
  if (result.replayed) return;
  const store = useCelebrationStore.getState();
  store.showToast({
    personalXP: result.rewards.personalXP,
    familyXP: result.rewards.familyXP,
    petXP: result.rewards.petXP,
  });
  emitPetEvent('HABIT_COMPLETED');

  const modals: ModalCelebration[] = [];
  if (result.gamification.leveledUp) {
    modals.push({ kind: 'levelUp', level: result.gamification.level, scope: 'personal' });
  }
  if (result.pet?.leveledUp) {
    modals.push({ kind: 'petLevelUp', level: result.pet.level });
  }
  for (const achievement of result.achievementsUnlocked) {
    modals.push({ kind: 'achievement', achievement });
  }
  for (const accessory of result.accessoriesUnlocked ?? []) {
    modals.push({ kind: 'accessory', accessory });
  }
  if (result.family?.leveledUp) {
    modals.push({ kind: 'levelUp', level: result.family.level, scope: 'family' });
  }
  // One "quest ready" nudge is enough; the Quests tab shows the rest.
  const ready = result.questsCompleted?.[0];
  if (ready) modals.push({ kind: 'questReady', quest: ready });
  if (modals.length) store.enqueue(modals);
}

/** Celebration for claiming a quest reward. */
export function celebrateClaim(result: ClaimResult): void {
  const store = useCelebrationStore.getState();
  store.showToast({
    personalXP: result.rewards.personalXP,
    familyXP: result.rewards.familyXP,
    petXP: 0,
  });
  const modals: ModalCelebration[] = [];
  if (result.gamification.leveledUp) {
    modals.push({ kind: 'levelUp', level: result.gamification.level, scope: 'personal' });
  }
  for (const achievement of result.achievementsUnlocked) {
    modals.push({ kind: 'achievement', achievement });
  }
  if (result.family?.leveledUp) {
    modals.push({ kind: 'levelUp', level: result.family.level, scope: 'family' });
  }
  if (modals.length) store.enqueue(modals);
}

/** Celebration for a pet care action. */
export function celebrateCare(result: CareResult): void {
  if (result.replayed) return;
  const store = useCelebrationStore.getState();
  store.showToast({ personalXP: 0, familyXP: 0, petXP: result.petXP });

  const modals: ModalCelebration[] = [];
  if (result.leveledUp) modals.push({ kind: 'petLevelUp', level: result.pet.level });
  for (const achievement of result.achievementsUnlocked) {
    modals.push({ kind: 'achievement', achievement });
  }
  for (const accessory of result.accessoriesUnlocked) {
    modals.push({ kind: 'accessory', accessory });
  }
  const ready = result.questsCompleted?.[0];
  if (ready) modals.push({ kind: 'questReady', quest: ready });
  if (modals.length) store.enqueue(modals);
}
