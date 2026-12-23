import type { Me, Quest } from '@/types/api';

/**
 * Family-only gamification UI in personal mode (ROADMAP D22). Rewards, redemptions, the family
 * leaderboard and family XP answer 404 NOT_IN_FAMILY without a family, so screens decide from
 * /auth/me *before* mounting those queries:
 *   'loading'  — /auth/me not loaded yet: call nothing family-only
 *   'personal' — no family: hide family sections, never call family-only endpoints
 *   'family'   — member of a family: full UI
 */
export type FamilyScope = 'loading' | 'personal' | 'family';

export function familyScope(me: Me | undefined): FamilyScope {
  if (!me) return 'loading';
  return me.family ? 'family' : 'personal';
}

/** Family-only entries (rewards catalog, family quests) show only to family members. */
export const showsFamilyFeatures = (me: Me | undefined): boolean => familyScope(me) === 'family';

/** Quests for the current mode: family-scope quests are hidden without a family. */
export function visibleQuests(quests: Quest[], hasFamily: boolean): Quest[] {
  return hasFamily ? quests : quests.filter((q) => q.scope !== 'FAMILY');
}
