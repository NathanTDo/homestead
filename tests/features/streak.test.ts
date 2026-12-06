import { streakMessage, weekDays } from '../../src/features/streak/logic';
import type { WeeklyStreak } from '../../src/types';

// Wednesday 2025-03-05 in the week of Monday 2025-03-03. DST-free: the logic only does date text.
const base: WeeklyStreak = {
  target: 4,
  today: '2025-03-05',
  week_start: '2025-03-03',
  active_dates: [],
  current_streak: 0,
  longest_streak: 0,
};
const withDays = (n: number, extra: Partial<WeeklyStreak> = {}): WeeklyStreak => ({
  ...base,
  active_dates: ['2025-03-03', '2025-03-04', '2025-03-05', '2025-03-06'].slice(0, n),
  ...extra,
});

describe('weekDays', () => {
  it('lists Monday to Sunday and marks active, today and future days', () => {
    const days = weekDays(withDays(2));
    expect(days.map((d) => d.date)).toEqual([
      '2025-03-03',
      '2025-03-04',
      '2025-03-05',
      '2025-03-06',
      '2025-03-07',
      '2025-03-08',
      '2025-03-09',
    ]);
    expect(days.map((d) => d.active)).toEqual([true, true, false, false, false, false, false]);
    expect(days.filter((d) => d.isToday).map((d) => d.name)).toEqual(['Wednesday']);
    expect(days.filter((d) => d.isFuture)).toHaveLength(4);
  });

  it('crosses a month end', () => {
    const days = weekDays({ ...base, week_start: '2025-02-24', today: '2025-02-24' });
    expect(days[6].date).toBe('2025-03-02');
  });
});

describe('streakMessage', () => {
  it('starts a new week fresh', () => {
    expect(streakMessage(withDays(0))).toBe('A new week is a fresh start.');
  });
  it('encourages a start', () => {
    expect(streakMessage(withDays(1))).toBe('Your week is off to a great start!');
    expect(streakMessage(withDays(2))).toBe('Your week is off to a great start!');
  });
  it('asks for one more day, and only says "extend" when there is a streak', () => {
    expect(streakMessage(withDays(3, { current_streak: 2 }))).toBe(
      'One more active day to extend your streak!',
    );
    expect(streakMessage(withDays(3))).toBe('One more active day to start a streak!');
  });
  it('celebrates only once the goal is met', () => {
    expect(streakMessage(withDays(4, { current_streak: 1 }))).toBe(
      'Weekly goal achieved! Great work!',
    );
    expect(streakMessage(withDays(3))).not.toMatch(/achieved/);
  });
  it('uses the target from the server, as in a first week with fewer days', () => {
    expect(streakMessage(withDays(3, { target: 3 }))).toBe('Weekly goal achieved! Great work!');
  });
});
