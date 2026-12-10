import { fromDbDate } from '../common/utils/local-date';
import { localDateString } from '../common/utils/timezone.util';
import { effectiveStreak } from './streak-calculator';

/** A HabitStreak / FamilyHabitStreak row with the habit fields needed to judge it. */
export interface StoredStreakRow {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: Date | null;
  habit: {
    timezone: string;
    endDate: Date | null;
    scheduleDays: { weekday: number }[];
  };
}

/** Prisma `include` that loads exactly the habit fields `liveStreak` needs. */
export const STREAK_HABIT_INCLUDE = {
  habit: {
    select: {
      timezone: true,
      endDate: true,
      scheduleDays: { select: { weekday: true } },
    },
  },
} as const;

/**
 * The streak as it stands right now. The stored `currentStreak` is only written on completion /
 * undo, so a run broken by a missed scheduled day still shows its old value until then — every
 * reader must go through this (or `effectiveStreak`) instead of using the column directly.
 */
export function liveStreak(
  row: StoredStreakRow,
  now: Date = new Date(),
): { current: number; longest: number } {
  return effectiveStreak({
    stored: {
      currentStreak: row.currentStreak,
      longestStreak: row.longestStreak,
      lastCompletedDate: row.lastCompletedDate ? fromDbDate(row.lastCompletedDate) : null,
    },
    scheduleDays: row.habit.scheduleDays.map((d) => d.weekday),
    today: localDateString(row.habit.timezone, now),
    endDate: row.habit.endDate ? fromDbDate(row.habit.endDate) : null,
  });
}
