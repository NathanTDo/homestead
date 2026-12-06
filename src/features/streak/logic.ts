import { addDays, type IsoDate } from '@/utils/dates';
import type { WeeklyStreak } from '@/types';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export interface StreakDay {
  date: IsoDate;
  /** "M", "T", ... for display. */
  letter: string;
  /** "Monday", for screen readers. */
  name: string;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

/** The seven days of the week, Monday first. */
export function weekDays(streak: WeeklyStreak): StreakDay[] {
  const active = new Set(streak.active_dates);
  return DAY_NAMES.map((name, i) => {
    const date = addDays(streak.week_start, i);
    return {
      date,
      letter: name[0],
      name,
      active: active.has(date),
      isToday: date === streak.today,
      isFuture: date > streak.today,
    };
  });
}

/** A short line that matches the week so far. It never says the streak grew before the goal is met. */
export function streakMessage(streak: WeeklyStreak): string {
  const count = streak.active_dates.length;
  const left = streak.target - count;
  if (left <= 0) return 'Weekly goal achieved! Great work!';
  if (count === 0) return 'A new week is a fresh start.';
  if (left === 1) {
    return streak.current_streak > 0
      ? 'One more active day to extend your streak!'
      : 'One more active day to start a streak!';
  }
  return 'Your week is off to a great start!';
}
