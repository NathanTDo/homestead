import { addDays, formatShortDate, type IsoDate } from '@/utils/dates';

/** How many upcoming tasks the home tab lists. */
export const UPCOMING_TASK_COUNT = 3;

/** "Today", "Tomorrow", or a short date such as "Nov 25". */
export function describeTaskDate(date: IsoDate, today: IsoDate): string {
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  return formatShortDate(date);
}
