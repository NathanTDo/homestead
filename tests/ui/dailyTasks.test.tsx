import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import HomeScreen from '../../app/(tabs)/(main)/(home)/index';
import { dailyProgress, orderDailyTasks } from '../../src/features/tasks';
import * as taskRepository from '../../src/repositories/taskRepository';
import type { CalendarTask } from '../../src/types';

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
    useFocusEffect: (cb: () => void | (() => void)) => React.useEffect(() => cb(), [cb]),
  };
});
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { name: 'F', location: null }, crops: [] }),
}));
jest.mock('../../src/repositories/plantRepository', () => ({
  searchPlants: jest.fn().mockResolvedValue([]),
}));
jest.mock('../../src/repositories/taskRepository', () => ({
  getUpcomingTasks: jest.fn(),
  getTasksForDay: jest.fn(),
  getProgressRows: jest.fn(),
  completeTask: jest.fn(),
  uncompleteTask: jest.fn(),
}));
jest.mock('../../src/repositories/streakRepository', () => ({
  getWeeklyStreak: jest.fn().mockResolvedValue({
    target: 4,
    today: '2025-03-05',
    week_start: '2025-03-03',
    active_dates: [],
    current_streak: 0,
    longest_streak: 0,
  }),
  setTimezone: jest.fn().mockResolvedValue(undefined),
}));

const repo = taskRepository as jest.Mocked<typeof taskRepository>;
const task = (id: string, extra: Partial<CalendarTask> = {}): CalendarTask => ({
  id,
  farm_crop_id: 'c1',
  plant_id: 'kale',
  plant_name: 'Kale',
  task_type: 'watering',
  title: `Task ${id}`,
  description: null,
  scheduled_date: '2025-03-05',
  completed_at: null,
  ...extra,
});
const DONE = '2025-03-05T08:00:00Z';
const renderHome = () => render(<HomeScreen />, { wrapper: GestureHandlerRootView });

beforeEach(() => {
  jest.clearAllMocks();
  repo.getUpcomingTasks.mockResolvedValue([]);
  repo.getProgressRows.mockResolvedValue([]);
  repo.getTasksForDay.mockResolvedValue([]);
  repo.completeTask.mockResolvedValue({} as never);
});

describe('daily task logic', () => {
  it('computes progress', () => {
    expect(dailyProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
    expect(
      dailyProgress([{ completed_at: DONE }, { completed_at: null }, { completed_at: null }]),
    ).toEqual({ done: 1, total: 3, percent: 33 });
  });
  it('puts done tasks last, keeping their data', () => {
    const out = orderDailyTasks([task('a', { completed_at: DONE }), task('b'), task('c')]);
    expect(out.map((t) => t.id)).toEqual(['b', 'c', 'a']);
    expect(out[2].title).toBe('Task a');
  });
});

describe('HomeScreen daily tasks', () => {
  it('asks for the device-local calendar day', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(2025, 2, 5, 23, 30)); // local 23:30, may be the next day in UTC
    await renderHome();
    await waitFor(() => expect(repo.getTasksForDay).toHaveBeenCalledWith('2025-03-05'));
    jest.useRealTimers();
  });
  it('shows the empty state', async () => {
    await renderHome();
    expect(await screen.findByText("You're all caught up!")).toBeTruthy();
    expect(screen.getByText('No tasks scheduled for today.')).toBeTruthy();
  });
  it('shows an error with retry', async () => {
    repo.getTasksForDay.mockRejectedValueOnce(new Error('boom'));
    await renderHome();
    expect(await screen.findByText("Could not load today's tasks.")).toBeTruthy();
  });
  it('shows tasks with plant and the progress of done ones, done last', async () => {
    repo.getTasksForDay.mockResolvedValue([task('a', { completed_at: DONE }), task('b')]);
    await renderHome();
    expect(await screen.findByText("Today's Tasks")).toBeTruthy();
    expect(screen.getByLabelText('Daily task progress').props.accessibilityValue.text).toBe(
      '1 of 2 tasks completed',
    );
    expect(screen.getByText('50%')).toBeTruthy();
    expect(screen.getByLabelText(/Task a, Kale, .*, done/)).toBeTruthy();
    expect(screen.queryByTestId('swipe-a')).toBeNull();
    expect(screen.getByTestId('swipe-b')).toBeTruthy();
  });
  it('completes only the swiped task, keeps it listed and updates progress', async () => {
    repo.getTasksForDay.mockResolvedValue([task('a'), task('b')]);
    await renderHome();
    await screen.findByTestId('swipe-a');
    await fireEvent(screen.getByTestId('swipe-a'), 'swipeableOpen', 'left');
    expect(repo.completeTask).toHaveBeenCalledTimes(1);
    expect(repo.completeTask).toHaveBeenCalledWith('a');
    expect(screen.getByLabelText(/Task a, Kale, .*, done/)).toBeTruthy();
    expect(screen.getByText('50%')).toBeTruthy();
  });
  it('reverts and says so when saving fails', async () => {
    repo.getTasksForDay.mockResolvedValue([task('a')]);
    repo.completeTask.mockRejectedValue(new Error('boom'));
    await renderHome();
    await screen.findByTestId('swipe-a');
    await fireEvent(screen.getByTestId('swipe-a'), 'swipeableOpen', 'left');
    expect(await screen.findByText('Could not complete the task. Try again.')).toBeTruthy();
    expect(screen.getByTestId('swipe-a')).toBeTruthy();
    expect(screen.getByText('0%')).toBeTruthy();
  });
});
