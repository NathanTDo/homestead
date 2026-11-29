import { useAsyncData } from '@/hooks/useAsyncData';
import * as taskRepository from '@/repositories/taskRepository';
import { todayIso } from '@/utils/dates';
import { UPCOMING_TASK_COUNT } from './logic';

/** The next tasks to do, soonest first. Call `refresh` to pick up changes without a spinner. */
export function useUpcomingTasks(limit = UPCOMING_TASK_COUNT) {
  const today = todayIso();
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getUpcomingTasks(today, limit),
    `upcoming:${today}:${limit}`,
  );
  return { tasks: data ?? [], today, loading, error, offline, reload, refresh };
}
