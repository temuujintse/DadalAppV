import { describe, expect, it } from '@jest/globals';
import { scallopPath } from '@/components/ui/scallop';
import { podiumLayout, type PodiumEntry } from '@/features/gamification/podium';
import type { Leaderboard } from '@/types/api';

const entry = (rank: number, xp: number): PodiumEntry => ({
  rank,
  userId: `u${rank}`,
  displayName: `Member ${rank}`,
  avatarKey: 'fox',
  photoUrl: null,
  role: 'MEMBER',
  xp,
  level: 1,
  isMe: rank === 1,
});

const board = (count: number, enabled = true): Leaderboard => ({
  period: 'week',
  enabled,
  startsAt: null,
  entries: Array.from({ length: count }, (_, i) => entry(i + 1, 100 - i * 10)),
});

describe('podiumLayout hide rules', () => {
  it('hides while there is no data (loading / error)', () => {
    expect(podiumLayout(undefined)).toBeNull();
    expect(podiumLayout(null)).toBeNull();
  });

  it('hides when the family turned the leaderboard off', () => {
    expect(podiumLayout(board(4, false))).toBeNull();
  });

  it('hides with fewer than two members', () => {
    expect(podiumLayout(board(0))).toBeNull();
    expect(podiumLayout(board(1))).toBeNull();
  });

  it('shows two members as 2nd, 1st without a 3rd place', () => {
    const layout = podiumLayout(board(2));
    expect(layout?.podium.map((p) => [p.place, p.entry.userId])).toEqual([
      [2, 'u2'],
      [1, 'u1'],
    ]);
    expect(layout?.rest).toEqual([]);
  });

  it('puts 1st in the centre and the rest in the list', () => {
    const layout = podiumLayout(board(5));
    expect(layout?.podium.map((p) => p.place)).toEqual([2, 1, 3]);
    expect(layout?.rest.map((e) => e.userId)).toEqual(['u4', 'u5']);
  });
});

describe('scallopPath', () => {
  it('is a closed path that stays inside its box', () => {
    const d = scallopPath(100, 4);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(4);
    expect(Math.max(...nums)).toBeLessThanOrEqual(96);
  });
});
