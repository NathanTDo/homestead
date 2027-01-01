import { useCallback, useMemo, useState } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import * as cropNoteRepository from '@/repositories/cropNoteRepository';
import * as taskRepository from '@/repositories/taskRepository';
import { todayIso } from '@/utils/dates';
import { cropOverview } from './progress';
/**
 * Progress, upcoming tasks and notes of one crop. `toggleTask` ticks or unticks a task at once
 * and saves it. If saving fails the tick goes back and the call resolves to `false`.
 */
export function useCropProgress(cropId: string) {
  const tasks = useAsyncData(
    () => taskRepository.listTasks({ farmCropId: cropId }),
    `tasks:${cropId}`,
  );
  const notes = useAsyncData(() => cropNoteRepository.listNotes(cropId), `notes:${cropId}`);
  // Ticks shown before the save finishes, by task id.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const today = todayIso();
  const overview = useMemo(
    () =>
      tasks.data
        ? cropOverview(
            tasks.data.map((t) => ({
              ...t,
              completed_at: t.id in ticks ? (ticks[t.id] ? 'pending' : null) : t.completed_at,
            })),
            today,
          )
        : null,
    [tasks.data, ticks, today],
  );
  const toggleTask = useCallback(
    async (taskId: string, completed: boolean): Promise<boolean> => {
      setTicks((t) => ({ ...t, [taskId]: completed }));
      try {
        await taskRepository.setTaskCompleted(taskId, completed);
        tasks.refresh();
        return true;
      } catch {
        setTicks((t) => ({ ...t, [taskId]: !completed }));
        return false;
      }
    },
    [tasks],
  );
  const addNote = useCallback(
    async (body: string) => {
      await cropNoteRepository.addNote(cropId, body);
      notes.refresh();
    },
    [cropId, notes],
  );
  return { overview, today, tasks, notes: notes.data ?? [], toggleTask, addNote };
}
