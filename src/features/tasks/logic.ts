import { addDays, formatShortDate, type IsoDate } from '@/utils/dates';

/** How many upcoming tasks the home tab lists at first. */
export const UPCOMING_TASK_COUNT = 3;

/** How many more tasks each "See more" shows. */
export const UPCOMING_TASK_STEP = 3;

/** The most upcoming tasks the home tab lists, however often "See more" is tapped. */
export const UPCOMING_TASK_MAX = 10;

/**
 * How many upcoming tasks are fetched, so planting can be moved ahead of other tasks on its day
 * before the list is cut to `UPCOMING_TASK_MAX`. A farm has at most 5 crops, each with a few
 * tasks a day, so the first day's tasks fit easily.
 */
export const UPCOMING_TASK_FETCH = 50;

/** "Today", "Tomorrow", or a short date such as "Nov 25". */
export function describeTaskDate(date: IsoDate, today: IsoDate): string {
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  return formatShortDate(date);
}
