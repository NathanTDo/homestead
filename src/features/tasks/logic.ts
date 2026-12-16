import { TASK_CATEGORY, sortTasksForDisplay } from '@/constants/taskTypes';
import type { CalendarTask, TaskType } from '@/types';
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

/** The fields of a task that progress is worked out from. */
export interface ProgressTask {
  task_type: TaskType;
  completed_at: string | null;
  /** "YYYY-MM-DD" */
  scheduled_date: IsoDate;
}

export interface TaskProgress {
  /** Care tasks done in the current stage. */
  completed: number;
  /** Care tasks in the current stage: after the last milestone passed, up to the next one. */
  total: number;
  /** Whole percent from 0 to 100. 0 when there are no tasks, so check `total` for the empty state. */
  percent: number;
  /** The milestone this stage leads to, or null when there is none left. */
  milestone: TaskType | null;
  /** "YYYY-MM-DD" of that milestone. Absent when there is none. */
  milestoneDate?: IsoDate | null;
  /** True when the plant has milestones but all of them are behind it. */
  finished: boolean;
}

export const EMPTY_PROGRESS: TaskProgress = {
  completed: 0,
  total: 0,
  percent: 0,
  milestone: null,
  finished: false,
};

/** Milestones are the dates to reach (planting, germination, harvest window...). */
function isMilestone(type: TaskType): boolean {
  const category = TASK_CATEGORY[type];
  return category === 'milestone' || category === 'harvest';
}

/**
 * Progress of a plant's current stage. Milestones mark the stages. The next milestone is the
 * first one due today or later, so the day after a milestone's date the stage before it is over
 * and the bar starts again at 0% for the stage up to the next milestone. The stage holds the
 * care tasks dated after the last milestone that has passed, up to and including the next one.
 * Progress = completed / total * 100, rounded. With no tasks there is no division.
 */
export function calculateProgress(tasks: readonly ProgressTask[], today: IsoDate): TaskProgress {
  const milestones = tasks
    .filter((task) => isMilestone(task.task_type))
    .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
  if (milestones.length === 0) return EMPTY_PROGRESS;
  const next = milestones.find((milestone) => milestone.scheduled_date >= today);
  if (!next) return { ...EMPTY_PROGRESS, percent: 100, finished: true };
  const passed = milestones.filter((milestone) => milestone.scheduled_date < today);
  const start = passed.length > 0 ? passed[passed.length - 1].scheduled_date : null;
  const stage = tasks.filter(
    (task) =>
      !isMilestone(task.task_type) &&
      (start === null || task.scheduled_date > start) &&
      task.scheduled_date <= next.scheduled_date,
  );
  const completed = stage.filter((task) => task.completed_at !== null).length;
  return {
    completed,
    total: stage.length,
    percent: stage.length === 0 ? 0 : Math.round((completed / stage.length) * 100),
    milestone: next.task_type,
    milestoneDate: next.scheduled_date,
    finished: false,
  };
}

/** Days before the harvest window opens that a plant counts as "harvest soon". */
export const HARVEST_SOON_DAYS = 7;

/** True when the harvest window opens within a week, or is open and not yet over. */
export function isHarvestSoon(progress: TaskProgress | undefined, today: IsoDate): boolean {
  if (!progress) return false;
  if (progress.milestone === 'harvest_end') return true;
  return (
    progress.milestone === 'harvest_start' &&
    !!progress.milestoneDate &&
    progress.milestoneDate <= addDays(today, HARVEST_SOON_DAYS)
  );
}

/** Progress for each plant, from tasks that each name their plant. Plants without tasks are absent. */
export function groupProgressByPlant(
  tasks: readonly (ProgressTask & { plant_id: string })[],
  today: IsoDate,
): Map<string, TaskProgress> {
  const byPlant = new Map<string, ProgressTask[]>();
  for (const task of tasks) {
    const list = byPlant.get(task.plant_id);
    if (list) list.push(task);
    else byPlant.set(task.plant_id, [task]);
  }
  return new Map([...byPlant].map(([plantId, list]) => [plantId, calculateProgress(list, today)]));
}

/** Today's tasks in display order: planting first, then the rest, with done tasks at the bottom. */
export function orderDailyTasks(
  tasks: readonly CalendarTask[],
  justCompleted: ReadonlySet<string> = new Set(),
): CalendarTask[] {
  const marked = tasks.map((task) =>
    justCompleted.has(task.id) && !task.completed_at
      ? { ...task, completed_at: new Date().toISOString() }
      : task,
  );
  const sorted = sortTasksForDisplay(marked);
  return [...sorted.filter((t) => !t.completed_at), ...sorted.filter((t) => t.completed_at)];
}

/** How many of today's tasks are done, and the rounded percentage (0 when there are none). */
export function dailyProgress(tasks: readonly { completed_at: string | null }[]) {
  const done = tasks.filter((t) => t.completed_at).length;
  return {
    done,
    total: tasks.length,
    percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
  };
}
