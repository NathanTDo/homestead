import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useUpcomingTasks } from '../../src/features/tasks';
import * as taskRepository from '../../src/repositories/taskRepository';
import type { CalendarTask } from '../../src/types';

jest.mock('../../src/repositories/taskRepository', () => ({
  getUpcomingTasks: jest.fn(),
  completeTask: jest.fn(),
  uncompleteTask: jest.fn(),
}));

const getUpcomingTasks = taskRepository.getUpcomingTasks as jest.Mock;
const completeTask = taskRepository.completeTask as jest.Mock;
const uncompleteTask = taskRepository.uncompleteTask as jest.Mock;

const task = (id: string): CalendarTask => ({
  id,
  farm_crop_id: 'c1',
  plant_id: 'kale',
  plant_name: 'Kale',
  task_type: 'watering',
  title: `Task ${id}`,
  description: null,
  scheduled_date: '2099-01-01',
  completed_at: null,
});

async function setup() {
  const hook = await renderHook(() => useUpcomingTasks());
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}
const ids = (tasks: readonly CalendarTask[]) => tasks.map((t) => t.id);

beforeEach(() => {
  jest.clearAllMocks();
  getUpcomingTasks.mockResolvedValue([task('a'), task('b')]);
  completeTask.mockResolvedValue({ completed_at: '2099-01-01T00:00:00Z' });
  uncompleteTask.mockResolvedValue({ completed_at: null });
});

describe('useUpcomingTasks completion', () => {
  it('hides a task before the save finishes, and saves only that task', async () => {
    let finish!: () => void;
    completeTask.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = await setup();
    let saved!: Promise<boolean>;
    await act(async () => {
      saved = result.current.completeTask('a');
    });
    expect(ids(result.current.tasks)).toEqual(['b']);
    expect(completeTask).toHaveBeenCalledWith('a');
    expect(completeTask).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    await expect(saved).resolves.toBe(true);
    expect(ids(result.current.tasks)).toEqual(['b']);
  });

  it('shows the task again and reports false when the save fails', async () => {
    completeTask.mockRejectedValue(new Error('boom'));
    const { result } = await setup();
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.completeTask('a');
    });
    expect(ok).toBe(false);
    expect(ids(result.current.tasks)).toEqual(['a', 'b']);
  });

  it('undo puts the task back to pending and fetches the list again', async () => {
    const { result } = await setup();
    await act(async () => {
      await result.current.completeTask('a');
    });
    getUpcomingTasks.mockClear();
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.undoCompleteTask('a');
    });
    expect(ok).toBe(true);
    expect(uncompleteTask).toHaveBeenCalledWith('a');
    expect(ids(result.current.tasks)).toEqual(['a', 'b']);
    await waitFor(() => expect(getUpcomingTasks).toHaveBeenCalled());
  });

  it('sends the undo only after the completion it undoes has saved', async () => {
    let finish!: () => void;
    completeTask.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = await setup();
    let undoing!: Promise<boolean>;
    await act(async () => {
      void result.current.completeTask('a');
      undoing = result.current.undoCompleteTask('a');
    });
    expect(uncompleteTask).not.toHaveBeenCalled();
    await act(async () => {
      finish();
      await undoing;
    });
    expect(uncompleteTask).toHaveBeenCalledWith('a');
  });

  it('does not undo a completion that failed to save', async () => {
    let fail!: (error: Error) => void;
    completeTask.mockReturnValue(new Promise<void>((_, reject) => (fail = reject)));
    const { result } = await setup();
    let undoing!: Promise<boolean>;
    await act(async () => {
      void result.current.completeTask('a');
      undoing = result.current.undoCompleteTask('a');
    });
    await act(async () => {
      fail(new Error('boom'));
      await undoing;
    });
    await expect(undoing).resolves.toBe(true);
    expect(uncompleteTask).not.toHaveBeenCalled();
    expect(ids(result.current.tasks)).toEqual(['a', 'b']);
  });

  it('hides the task again and reports false when the undo fails', async () => {
    uncompleteTask.mockRejectedValue(new Error('boom'));
    const { result } = await setup();
    await act(async () => {
      await result.current.completeTask('a');
    });
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.undoCompleteTask('a');
    });
    expect(ok).toBe(false);
    expect(ids(result.current.tasks)).toEqual(['b']);
  });
});
