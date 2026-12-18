import { canCompleteTask, sortTasksForDisplay } from '@/constants/taskTypes';
import { useAsyncData } from '@/hooks/useAsyncData';
import * as taskRepository from '@/repositories/taskRepository';
import { addDays, todayIso } from '@/utils/dates';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  groupProgressByPlant,
  orderDailyTasks,
  UPCOMING_TASK_FETCH,
  UPCOMING_TASK_MAX,
} from './logic';

/**
 * The next tasks to do after today, soonest first, up to `limit` (the most the home tab can show). Call
 * `refresh` to pick up changes without a spinner.
 *
 * `completeTask` and `undoCompleteTask` update the list at once and save in the background. If
 * saving fails the list goes back and the call resolves to `false`, so the screen can tell the
 * user. Only that one task is saved. Its crop's schedule and the other tasks are not touched.
 */
export function useUpcomingTasks(limit = UPCOMING_TASK_MAX) {
  // From tomorrow: today's tasks are in the Daily Tasks section.
  const today = todayIso();
  // The database orders by date only, so a planting can come after other tasks on its day.
  // Fetch a few more than shown, put planting first, then keep the first `limit`.
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getUpcomingTasks(addDays(today, 1), Math.max(limit, UPCOMING_TASK_FETCH)),
    `upcoming:${today}:${limit}`,
  );
  // Tasks completed on this screen, hidden right away, before a fetch drops them from the list.
  const [completedIds, setCompletedIds] = useState<ReadonlySet<string>>(() => new Set());

  // Saves of completions still in flight, so an undo is sent only after the completion it undoes.
  const pendingCompletions = useRef(new Map<string, Promise<boolean>>());

  const setCompleted = useCallback((taskId: string, completed: boolean) => {
    setCompletedIds((previous) => {
      if (previous.has(taskId) === completed) return previous;
      const next = new Set(previous);
      if (completed) next.add(taskId);
      else next.delete(taskId);
      return next;
    });
  }, []);

  const tasks = useMemo(
    () =>
      sortTasksForDisplay((data ?? []).filter((task) => !completedIds.has(task.id))).slice(
        0,
        limit,
      ),
    [data, completedIds, limit],
  );

  /** Marks a task done. Resolves to false, with the task back in the list, if saving fails. */
  const completeTask = useCallback(
    (taskId: string): Promise<boolean> => {
      setCompleted(taskId, true);
      const saving = taskRepository.completeTask(taskId).then(
        // No fetch here: the list still holds the task, so "Undo" can bring it back at once.
        () => true,
        () => {
          setCompleted(taskId, false);
          return false;
        },
      );
      pendingCompletions.current.set(taskId, saving);
      void saving.then(() => {
        if (pendingCompletions.current.get(taskId) === saving) {
          pendingCompletions.current.delete(taskId);
        }
      });
      return saving;
    },
    [setCompleted],
  );

  /** Puts a completed task back to pending. Resolves to false, with it done again, on failure. */
  const undoCompleteTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      setCompleted(taskId, false);
      // If the completion failed, the task is already pending and there is nothing to undo.
      if ((await pendingCompletions.current.get(taskId)) === false) return true;
      try {
        await taskRepository.uncompleteTask(taskId);
        // The list may have been fetched while the task was done, so fetch it back.
        refresh();
        return true;
      } catch {
        setCompleted(taskId, true);
        return false;
      }
    },
    [refresh, setCompleted],
  );

  return {
    tasks,
    today,
    loading,
    error,
    offline,
    reload,
    refresh,
    completeTask,
    undoCompleteTask,
  };
}

/**
 * Task progress for each plant, worked out from the tasks themselves. `progressByPlant` is null
 * while loading and after a failed load, so a wrong figure is never shown. Call `refresh` after
 * a task is completed, undone, added, deleted or moved. It keeps the current figures until the
 * new ones arrive.
 */
export function usePlantProgress() {
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getProgressRows(),
    'progress',
  );
  // `today` is read on every render, so the bar resets the day after a milestone.
  const today = todayIso();
  const progressByPlant = useMemo(
    () => (data ? groupProgressByPlant(data, today) : null),
    [data, today],
  );
  return { progressByPlant, loading, error, offline, reload, refresh };
}

/**
 * The tasks due today (the device's calendar day) that the user can tick off, done ones last.
 * `completeTask` marks one task done at once and saves only that task. If saving fails the task
 * goes back to pending and the call resolves to `false`. Call `refresh` to pick up changes.
 */
export function useTodaysTasks() {
  const today = todayIso();
  const { data, loading, error, offline, reload, refresh } = useAsyncData(
    () => taskRepository.getTasksForDay(today),
    `today:${today}`,
  );
  const [completedIds, setCompletedIds] = useState<ReadonlySet<string>>(() => new Set());
  const tasks = useMemo(
    () =>
      orderDailyTasks(
        (data ?? []).filter((task) => canCompleteTask(task.task_type)),
        completedIds,
      ),
    [data, completedIds],
  );
  const completeTask = useCallback(async (taskId: string): Promise<boolean> => {
    setCompletedIds((previous) => new Set(previous).add(taskId));
    try {
      await taskRepository.completeTask(taskId);
      return true;
    } catch {
      setCompletedIds((previous) => {
        const next = new Set(previous);
        next.delete(taskId);
        return next;
      });
      return false;
    }
  }, []);
  return { tasks, today, loading, error, offline, reload, refresh, completeTask };
}
