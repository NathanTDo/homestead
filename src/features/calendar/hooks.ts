import { useMemo, useState } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import * as taskRepository from '@/repositories/taskRepository';
import { buildHarvestWindows, groupTasksByDate, shiftMonth, type MonthRef } from './logic';

/** Tasks for the displayed month, optionally for one plant, grouped by date. */
export function useCalendarTasks(month: MonthRef, plantId: string | null) {
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getTasksForMonth(month, plantId),
    `tasks:${month.year}-${month.month}:${plantId ?? 'all'}`,
  );
  const tasks = useMemo(() => data ?? [], [data]);
  const tasksByDate = useMemo(() => groupTasksByDate(tasks), [tasks]);
  return { tasks, tasksByDate, loading, error, offline, reload, refresh };
}

type TasksByDate = ReturnType<typeof groupTasksByDate>;
const NO_TASKS: TasksByDate = new Map();

/**
 * Tasks for two months before to two months after the current one, for the page-turn
 * animation. The outer months fill the leading and trailing days of the neighbors' grids. Loaded months are remembered. A neighbor that becomes the current month keeps
 * showing its tasks while it reloads, so the calendar does not blank after a swipe.
 */
export function useMonthPages(
  month: MonthRef,
  plantId: string | null,
  current: { tasksByDate: TasksByDate; loading: boolean },
) {
  const farPrevious = useCalendarTasks(shiftMonth(month, -2), plantId);
  const previous = useCalendarTasks(shiftMonth(month, -1), plantId);
  const next = useCalendarTasks(shiftMonth(month, 1), plantId);
  const farNext = useCalendarTasks(shiftMonth(month, 2), plantId);
  const [remembered, setRemembered] = useState<ReadonlyMap<string, TasksByDate>>(new Map());
  const keyOf = (ref: MonthRef) => `${ref.year}-${ref.month}:${plantId ?? 'all'}`;
  const pages = [
    { ref: shiftMonth(month, -2), ...farPrevious },
    { ref: shiftMonth(month, -1), ...previous },
    { ref: month, ...current },
    { ref: shiftMonth(month, 1), ...next },
    { ref: shiftMonth(month, 2), ...farNext },
  ].map(({ ref, tasksByDate, loading }) => ({ key: keyOf(ref), tasksByDate, loading }));
  // Updating state while rendering is React's way to derive state from props. It re-renders once.
  if (pages.some((page) => !page.loading && remembered.get(page.key) !== page.tasksByDate)) {
    const updated = new Map(remembered);
    for (const page of pages) if (!page.loading) updated.set(page.key, page.tasksByDate);
    setRemembered(updated);
  }
  const [far1, before, now, after, far2] = pages.map(
    (page) => (page.loading ? remembered.get(page.key) : page.tasksByDate) ?? NO_TASKS,
  );
  return { farPrevious: far1, previous: before, current: now, next: after, farNext: far2 };
}

/**
 * Harvest windows for the calendar's bar, optionally for one plant. They do not depend on the
 * displayed month, so a window that crosses months is drawn in each. A failed request just
 * means no bar is drawn on the calendar. The harvest window screen uses `loading` and `error`.
 */
export function useHarvestWindows(plantId: string | null) {
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getHarvestTasks(plantId),
    `harvest:${plantId ?? 'all'}`,
  );
  const windows = useMemo(() => buildHarvestWindows(data ?? []), [data]);
  return { windows, loading, error, offline, reload, refresh };
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useTask(taskId: string) {
  return useAsyncData(
    // An id that is not a UUID can never match, so skip the request.
    () => (UUID.test(taskId) ? taskRepository.getTaskById(taskId) : Promise.resolve(null)),
    `task:${taskId}`,
  );
}
