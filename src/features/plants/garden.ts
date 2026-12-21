import type { TaskProgress } from '@/features/tasks';
import type { FarmCrop, Plant, Season } from '@/types';
import { parseIsoDate, type IsoDate } from '@/utils/dates';
/** Whole days from `today` to `date`. */
export function daysUntil(date: IsoDate, today: IsoDate): number {
  return Math.round((parseIsoDate(date).getTime() - parseIsoDate(today).getTime()) / 86_400_000);
}
/**
 * The garden's overall progress: the mean of each crop's current-stage percent (0 when a crop
 * has no tasks yet), and how many of the crops have a schedule running.
 */
export function gardenProgress(
  crops: readonly FarmCrop[],
  progressByPlant: ReadonlyMap<string, TaskProgress> | null,
) {
  const total = crops.length;
  const sum = crops.reduce((n, c) => n + (progressByPlant?.get(c.plant_id)?.percent ?? 0), 0);
  return {
    percent: total === 0 ? 0 : Math.round(sum / total),
    growing: crops.filter((c) => c.status === 'active').length,
    total,
  };
}
/** Plants that can be grown in the season. Null means every plant. */
export function filterBySeason(
  plants: readonly Plant[],
  season: Season | null,
  plantSeasons: ReadonlyMap<string, readonly Season[]> | undefined,
): Plant[] {
  if (!season) return [...plants];
  return plants.filter((p) => plantSeasons?.get(p.id)?.includes(season));
}
