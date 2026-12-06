import { useAsyncData } from '@/hooks/useAsyncData';
import * as streakRepository from '@/repositories/streakRepository';
import { deviceTimeZone } from '@/utils/dates';

/** The weekly streak. Call `refresh` after a task is completed or undone. */
export function useWeeklyStreak() {
  return useAsyncData(async () => {
    // Best effort: a failed sync must not hide the streak.
    await streakRepository.setTimezone(deviceTimeZone()).catch(() => {});
    return streakRepository.getWeeklyStreak();
  }, 'weekly-streak');
}
