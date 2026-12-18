import { fireEvent, render, screen } from '@testing-library/react-native';
import TaskDetailScreen from '../../app/(tabs)/(main)/calendar/task/[id]';
import * as taskRepository from '../../src/repositories/taskRepository';
import type { CalendarTask } from '../../src/types';

const TASK_ID = '00000000-0000-4000-8000-000000000001';
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: TASK_ID }),
  Stack: { Screen: () => null },
}));
jest.mock('../../src/repositories/taskRepository', () => ({
  getTaskById: jest.fn(),
  completeTask: jest.fn(),
  uncompleteTask: jest.fn(),
}));
const getTaskById = taskRepository.getTaskById as jest.Mock;
const completeTask = taskRepository.completeTask as jest.Mock;

const task = (overrides: Partial<CalendarTask>): CalendarTask => ({
  id: TASK_ID,
  farm_crop_id: 'c1',
  plant_id: 'kale',
  plant_name: 'Kale',
  task_type: 'planting',
  title: 'Planting',
  description: null,
  scheduled_date: '2026-03-01',
  completed_at: null,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  completeTask.mockResolvedValue({});
});

describe('TaskDetailScreen', () => {
  it('lets the user mark planting as done', async () => {
    getTaskById.mockResolvedValue(task({}));
    await render(<TaskDetailScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Mark as done' }));
    expect(completeTask).toHaveBeenCalledWith(TASK_ID);
    expect(screen.queryByText(/not something you tick off/)).toBeNull();
  });

  it('shows planting that was done as completed, with a way to undo it', async () => {
    getTaskById.mockResolvedValue(task({ completed_at: '2026-03-01T10:00:00Z' }));
    await render(<TaskDetailScreen />);
    expect(await screen.findByRole('button', { name: 'Mark as not done' })).toBeTruthy();
    expect(screen.getByText(/^Completed /)).toBeTruthy();
  });

  it('still treats other milestones as dates to watch for', async () => {
    getTaskById.mockResolvedValue(task({ task_type: 'germination', title: 'Germination' }));
    await render(<TaskDetailScreen />);
    expect(await screen.findByText(/not something you tick off/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark as done' })).toBeNull();
  });
});
