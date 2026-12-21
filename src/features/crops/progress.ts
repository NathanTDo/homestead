import { TASK_CATEGORY } from '@/constants/taskTypes';
import type { TaskType } from '@/types';
import { parseIsoDate, type IsoDate } from '@/utils/dates';
export interface OverviewTask {
  id: string;
  task_type: TaskType;
  scheduled_date: IsoDate;
  completed_at: string | null;
}
/** The milestones drawn on the timeline, in order, with the name each one is shown under. */
const STAGES: { type: TaskType; label: string }[] = [
  { type: 'planting', label: 'Seeded' },
  { type: 'germination', label: 'Growing' },
  { type: 'maturity', label: 'Maturing' },
  { type: 'harvest_start', label: 'Ready' },
];
const UPCOMING_COUNT = 3;
const dayNumber = (date: IsoDate) => Math.round(parseIsoDate(date).getTime() / 86_400_000);
export interface CropOverview {
  /** Whole percent of the way from planting to the harvest window, 0 to 100. */
  percentGrown: number;
  stages: { label: string; date: IsoDate; reached: boolean }[];
  care: { done: number; total: number; percent: number };
  /** Days until the harvest window opens, never below 0. Null when no harvest is scheduled. */
  daysUntilHarvest: number | null;
  harvestDate: IsoDate | null;
  /** The next care tasks from today on, done ones included so a tick can be undone. */
  upcoming: OverviewTask[];
}
/** Everything the progress tab shows, worked out from the crop's tasks. Nothing is stored. */
export function cropOverview(tasks: readonly OverviewTask[], today: IsoDate): CropOverview {
  const stages = STAGES.flatMap(({ type, label }) => {
    const task = tasks.find((t) => t.task_type === type);
    return task
      ? [{ label, date: task.scheduled_date, reached: task.scheduled_date <= today }]
      : [];
  });
  const start = stages.find((s) => s.label === 'Seeded')?.date ?? null;
  const harvest = stages.find((s) => s.label === 'Ready')?.date ?? null;
  const span = start && harvest ? dayNumber(harvest) - dayNumber(start) : 0;
  const percentGrown =
    start && harvest && span > 0
      ? Math.min(100, Math.max(0, Math.round(((dayNumber(today) - dayNumber(start)) / span) * 100)))
      : harvest && harvest <= today
        ? 100
        : 0;
  const care = tasks.filter((t) => TASK_CATEGORY[t.task_type] === 'maintenance');
  const done = care.filter((t) => t.completed_at).length;
  return {
    percentGrown,
    stages,
    care: {
      done,
      total: care.length,
      percent: care.length ? Math.round((done / care.length) * 100) : 0,
    },
    daysUntilHarvest: harvest ? Math.max(0, dayNumber(harvest) - dayNumber(today)) : null,
    harvestDate: harvest,
    upcoming: care
      .filter((t) => t.scheduled_date >= today)
      .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
      .slice(0, UPCOMING_COUNT),
  };
}
