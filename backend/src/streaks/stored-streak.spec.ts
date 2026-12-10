import { toDbDate } from '../common/utils/local-date';
import { liveStreak, StoredStreakRow } from './stored-streak';

const DAILY = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday }));
// 2026-11-21 12:00 in Ulaanbaatar (UTC+8).
const NOW = new Date('2026-11-21T04:00:00Z');

const row = (over: Partial<StoredStreakRow> = {}): StoredStreakRow => ({
  currentStreak: 6,
  longestStreak: 9,
  lastCompletedDate: toDbDate('2026-11-20'),
  habit: { timezone: 'Asia/Ulaanbaatar', endDate: null, scheduleDays: DAILY },
  ...over,
});

describe('liveStreak', () => {
  it('keeps a stored run that is still alive', () => {
    expect(liveStreak(row(), NOW)).toEqual({ current: 6, longest: 9 });
  });

  // Regression: AI analytics, coach context and the pet companion read `currentStreak` straight
  // from the table, so a run broken days ago was still reported (and celebrated) as current.
  it('reports 0 once a scheduled day was missed, keeping the longest run', () => {
    expect(liveStreak(row({ lastCompletedDate: toDbDate('2026-11-18') }), NOW)).toEqual({
      current: 0,
      longest: 9,
    });
  });

  it('only counts scheduled days as misses', () => {
    // Weekdays only; last done Friday 2026-11-20, now Sunday 2026-11-22 → still alive.
    const weekdays = [1, 2, 3, 4, 5].map((weekday) => ({ weekday }));
    const sunday = new Date('2026-11-22T04:00:00Z');
    const r = row({
      habit: { timezone: 'Asia/Ulaanbaatar', endDate: null, scheduleDays: weekdays },
    });
    expect(liveStreak(r, sunday).current).toBe(6);
  });

  it("judges 'today' in the habit's timezone", () => {
    // 2026-11-21T17:00Z is already 2026-11-22 01:00 in Ulaanbaatar but still the 21st in UTC.
    const instant = new Date('2026-11-21T17:00:00Z');
    // Last done on the 20th: in UTC the 21st is still in progress, in Ulaanbaatar it was missed.
    const done20 = row();
    expect(liveStreak({ ...done20, habit: { ...done20.habit, timezone: 'UTC' } }, instant)).toEqual(
      { current: 6, longest: 9 },
    );
    expect(liveStreak(done20, instant).current).toBe(0);
  });

  it('is not broken by days after the habit ended', () => {
    const ended = row({
      lastCompletedDate: toDbDate('2026-11-15'),
      habit: { timezone: 'Asia/Ulaanbaatar', endDate: toDbDate('2026-11-15'), scheduleDays: DAILY },
    });
    expect(liveStreak(ended, NOW).current).toBe(6);
  });
});
