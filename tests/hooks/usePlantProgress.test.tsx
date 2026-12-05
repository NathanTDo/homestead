import { act, renderHook, waitFor } from '@testing-library/react-native';
import { usePlantProgress } from '../../src/features/tasks';
import * as taskRepository from '../../src/repositories/taskRepository';

jest.mock('../../src/repositories/taskRepository', () => ({ getProgressRows: jest.fn() }));
const getProgressRows = taskRepository.getProgressRows as jest.Mock;
const row = (completed_at: string | null, plant_id = 'kale') => ({
  task_type: 'watering',
  completed_at,
  scheduled_date: '2099-01-05',
  plant_id,
});
// Progress needs a milestone to work toward.
const milestone = {
  task_type: 'maturity',
  completed_at: null,
  scheduled_date: '2099-02-01',
  plant_id: 'kale',
};

describe('usePlantProgress', () => {
  it('is null while loading, then derives progress from the rows', async () => {
    let load!: (rows: unknown[]) => void;
    getProgressRows.mockReturnValue(new Promise((resolve) => (load = resolve)));
    const { result } = await renderHook(() => usePlantProgress());
    expect(result.current.loading).toBe(true);
    expect(result.current.progressByPlant).toBeNull();
    await act(async () => load([row('2099-01-01T00:00:00Z'), row(null), milestone]));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.progressByPlant?.get('kale')).toMatchObject({
      completed: 1,
      total: 2,
      percent: 50,
    });
  });

  it('keeps the old figures during a refresh, then updates', async () => {
    getProgressRows.mockResolvedValue([row(null), milestone]);
    const { result } = await renderHook(() => usePlantProgress());
    await waitFor(() => expect(result.current.loading).toBe(false));
    getProgressRows.mockResolvedValue([row('2099-01-01T00:00:00Z'), milestone]);
    await act(async () => result.current.refresh());
    await waitFor(() => expect(result.current.progressByPlant?.get('kale')?.percent).toBe(100));
  });

  it('is null after a failed load', async () => {
    getProgressRows.mockRejectedValue(new Error('boom'));
    const { result } = await renderHook(() => usePlantProgress());
    await waitFor(() => expect(result.current.error).toBe(true));
    expect(result.current.progressByPlant).toBeNull();
  });
});
