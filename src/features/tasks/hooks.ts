import { useAsyncData } from '@/hooks/useAsyncData';
import * as taskRepository from '@/repositories/taskRepository';
import { useMemo } from 'react';
import { sortTasksForDisplay } from '@/constants/taskTypes';
import { todayIso } from '@/utils/dates';
import { UPCOMING_TASK_FETCH, UPCOMING_TASK_MAX } from './logic';

/**
 * The next tasks to do, soonest first, up to `limit` (the most the home tab can show). Call
 * `refresh` to pick up changes without a spinner.
 */
export function useUpcomingTasks(limit = UPCOMING_TASK_MAX) {
  const today = todayIso();
  // The database orders by date only, so a planting can come after other tasks on its day.
  // Fetch a few more than shown, put planting first, then keep the first `limit`.
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getUpcomingTasks(today, Math.max(limit, UPCOMING_TASK_FETCH)),
    `upcoming:${today}:${limit}`,
  );
  const tasks = useMemo(() => sortTasksForDisplay(data ?? []).slice(0, limit), [data, limit]);
  return { tasks, today, loading, error, offline, reload, refresh };
}
