import type { Leaderboard } from '@/types/api';

export type PodiumEntry = Leaderboard['entries'][number];

export interface PodiumLayout {
  /** Display order left → right: 2nd, 1st, 3rd (3rd omitted with only two members). */
  podium: { entry: PodiumEntry; place: 1 | 2 | 3 }[];
  /** Members from 4th place on, in rank order. */
  rest: PodiumEntry[];
}

/**
 * Podium for the Profile tab. Returns `null` (section hidden, no error) while the board is
 * missing, when the family turned the leaderboard off, or with fewer than two members.
 */
export function podiumLayout(board: Leaderboard | undefined | null): PodiumLayout | null {
  if (!board || !board.enabled || board.entries.length < 2) return null;
  const [first, second, third, ...rest] = board.entries;
  const podium: PodiumLayout['podium'] = [
    { entry: second, place: 2 },
    { entry: first, place: 1 },
  ];
  if (third) podium.push({ entry: third, place: 3 });
  return { podium, rest };
}
