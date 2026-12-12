import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { OFFLINE_MESSAGE, SNACKBAR_DURATION_MS } from '../../src/components/common';
import HomeScreen from '../../app/(tabs)/(home)/index';
import * as plantRepository from '../../src/repositories/plantRepository';
import * as taskRepository from '../../src/repositories/taskRepository';
import * as streakRepository from '../../src/repositories/streakRepository';
import * as openMeteo from '../../src/services/weather/openMeteo';
import type { CalendarTask, FarmCrop, Plant } from '../../src/types';

let mockLocation: string | null = '94103';
let mockCrops: FarmCrop[] = [];
const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    useRouter: () => ({ push: mockPush, navigate: mockNavigate }),
    // Same behavior as the real hook: run the callback when focused, and again if it changes.
    useFocusEffect: (callback: () => void | (() => void)) =>
      React.useEffect(() => callback(), [callback]),
  };
});
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { name: 'Test Farm', location: mockLocation }, crops: mockCrops }),
}));
jest.mock('../../src/repositories/plantRepository', () => ({ searchPlants: jest.fn() }));
jest.mock('../../src/repositories/taskRepository', () => ({
  getUpcomingTasks: jest.fn(),
  getTasksForDay: jest.fn(),
  getProgressRows: jest.fn(),
  completeTask: jest.fn(),
  uncompleteTask: jest.fn(),
}));
jest.mock('../../src/repositories/streakRepository', () => ({
  getWeeklyStreak: jest.fn(),
  setTimezone: jest.fn(),
}));
jest.mock('../../src/services/weather/openMeteo', () => ({
  geocodeLocation: jest.fn(),
  fetchCurrentWeather: jest.fn(),
}));

const plant = (name: string): Plant => ({
  id: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  description: null,
  image_url: null,
  created_at: '',
});
const getUpcomingTasks = taskRepository.getUpcomingTasks as jest.Mock;
// The app root provides the gesture root view that the swipeable task rows need.
const renderHome = () => render(<HomeScreen />, { wrapper: GestureHandlerRootView });
const CATALOG = ['Garlic', 'Kale', 'Kohlrabi', 'Bok Choy', 'Peas'].map(plant);
const crop = (p: Plant) => ({ id: `crop-${p.id}`, plant_id: p.id, status: 'planned' }) as FarmCrop;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockLocation = '94103';
  mockCrops = [];
  (plantRepository.searchPlants as jest.Mock).mockResolvedValue(CATALOG);
  getUpcomingTasks.mockResolvedValue([]);
  (taskRepository.getTasksForDay as jest.Mock).mockResolvedValue([]);
  (streakRepository.setTimezone as jest.Mock).mockResolvedValue(undefined);
  (streakRepository.getWeeklyStreak as jest.Mock).mockResolvedValue({
    target: 4,
    today: '2025-03-05',
    week_start: '2025-03-03',
    active_dates: ['2025-03-03'],
    current_streak: 1,
    longest_streak: 1,
  });
  (taskRepository.getProgressRows as jest.Mock).mockResolvedValue([]);
  (openMeteo.geocodeLocation as jest.Mock).mockResolvedValue({
    name: 'San Francisco',
    latitude: 1,
    longitude: 2,
  });
  (openMeteo.fetchCurrentWeather as jest.Mock).mockResolvedValue({
    temperatureF: 61.6,
    weatherCode: 61,
    isDay: true,
    windMph: 5,
    highF: 66.2,
    lowF: 49.4,
    days: [{ date: '2025-01-06', highF: 66.2, lowF: 49.4, weatherCode: 61 }],
  });
});

describe('HomeScreen weekly streak', () => {
  it('is the first section, above the weather', async () => {
    await renderHome();
    const streak = await screen.findByText('1 week streak');
    const weather = await screen.findByText('San Francisco');
    const order = JSON.stringify(screen.toJSON());
    expect(order.indexOf('1 week streak')).toBeLessThan(order.indexOf('San Francisco'));
    expect(streak).toBeTruthy();
    expect(weather).toBeTruthy();
  });

  it('sends the device time zone and offers a retry when the streak fails', async () => {
    (streakRepository.getWeeklyStreak as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    await renderHome();
    expect(await screen.findByText('Could not load your streak.')).toBeTruthy();
    expect(streakRepository.setTimezone).toHaveBeenCalledWith(expect.any(String));
  });
});

describe('HomeScreen weather widget', () => {
  it('shows the place, current temperature, condition, high and low', async () => {
    await renderHome();
    expect(screen.getByRole('header', { name: 'Home' })).toBeTruthy();
    expect(screen.queryByText('Test Farm')).toBeNull();
    expect(await screen.findByText('San Francisco')).toBeTruthy();
    expect(screen.getByText('62°')).toBeTruthy();
    expect(screen.getByText('Rain')).toBeTruthy();
    expect(screen.getByText('H: 66° L: 49°')).toBeTruthy();
    expect(openMeteo.geocodeLocation).toHaveBeenCalledWith('94103');
  });
  it('shows a loading indicator first', async () => {
    (openMeteo.geocodeLocation as jest.Mock).mockReturnValue(new Promise(() => {}));
    await renderHome();
    expect(screen.getByLabelText('Loading weather')).toBeTruthy();
  });
  it('says so when the farm has no location, without calling the weather service', async () => {
    mockLocation = null;
    await renderHome();
    expect(screen.getByText('No farm location set')).toBeTruthy();
    expect(openMeteo.geocodeLocation).not.toHaveBeenCalled();
  });
  it('says so when the location cannot be found', async () => {
    (openMeteo.geocodeLocation as jest.Mock).mockResolvedValue(null);
    await renderHome();
    expect(await screen.findByText('Could not find "94103"')).toBeTruthy();
  });
  it('shows an offline message with a retry when the request fails', async () => {
    (openMeteo.fetchCurrentWeather as jest.Mock).mockRejectedValue(
      new Error('Network request failed'),
    );
    await renderHome();
    expect(await screen.findByText(OFFLINE_MESSAGE)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});

describe('HomeScreen settings cog', () => {
  it('has a settings cog that opens the settings screen', async () => {
    await renderHome();
    await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
    expect(mockNavigate).toHaveBeenCalledWith('/settings');
  });
  it('shows the cog on the same row as the Home title, to the right', async () => {
    await renderHome();
    const cog = StyleSheet.flatten(screen.getByRole('button', { name: 'Settings' }).props.style);
    expect(cog).toMatchObject({ position: 'absolute', right: 0 });
    expect(screen.getByRole('header', { name: 'Home' })).toBeTruthy();
  });
});

describe('HomeScreen plant overview', () => {
  it('shows the weather widget above the plants section', async () => {
    mockCrops = [crop(CATALOG[0])];
    await renderHome();
    await screen.findByRole('button', { name: 'Garlic' });
    const weather = screen.getByLabelText('Weather');
    const heading = screen.getByRole('header', { name: 'Your Plants' });
    const order = screen.toJSON() as unknown;
    const text = JSON.stringify(order);
    expect(weather).toBeTruthy();
    expect(heading).toBeTruthy();
    expect(text.indexOf('"Weather"')).toBeLessThan(text.indexOf('Your Plants'));
  });
  it('shows the first three plants with a progress bar each, and Show more for the rest', async () => {
    mockCrops = CATALOG.slice(0, 5).map(crop);
    await renderHome();
    // The overview sorts A–Z by default, so the first three are not the first three added.
    for (const name of ['Bok Choy', 'Garlic', 'Kale']) {
      expect(await screen.findByRole('button', { name: name })).toBeTruthy();
      expect(screen.getByRole('progressbar', { name: `${name} milestone progress` })).toBeTruthy();
    }
    expect(screen.queryByRole('button', { name: 'Kohlrabi' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Peas' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Show more (2)' })).toBeTruthy();
  });
  it('shows every plant after Show more, and goes back with Show less', async () => {
    mockCrops = CATALOG.map(crop);
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'Show more (2)' }));
    expect(screen.getByRole('button', { name: 'Bok Choy' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Peas' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.queryByRole('button', { name: 'Peas' })).toBeNull();
  });
  it('puts each plant on its own tile, with a gap between the tiles', async () => {
    mockCrops = CATALOG.slice(0, 3).map(crop);
    await renderHome();
    const garlic = await screen.findByRole('button', { name: 'Garlic' });
    const kale = screen.getByRole('button', { name: 'Kale' });
    for (const row of [garlic, kale]) {
      const rowStyle = StyleSheet.flatten(row.props.style);
      expect(rowStyle.borderRadius).toBeGreaterThan(0);
      expect(rowStyle.backgroundColor).toBeTruthy();
      expect(rowStyle.borderTopWidth).toBeUndefined();
    }
    expect(StyleSheet.flatten(garlic.parent!.props.style).gap).toBe(8);
  });
  it('has no Show more button for three plants or fewer', async () => {
    mockCrops = CATALOG.slice(0, 3).map(crop);
    await renderHome();
    await screen.findByRole('button', { name: 'Kohlrabi' });
    expect(screen.queryByText(/Show more/)).toBeNull();
  });
  it('opens the Plants tab from View all and a plant from its row', async () => {
    mockCrops = [crop(CATALOG[1])];
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'Kale' }));
    expect(mockPush).toHaveBeenCalledWith('/plant/kale');
    await fireEvent.press(screen.getByRole('button', { name: 'View all' }));
    expect(mockPush).toHaveBeenCalledWith('/plants');
  });
  it('sorts the plants overview from a button to the right of View all', async () => {
    mockCrops = [crop(CATALOG[0]), crop(CATALOG[1])];
    await renderHome();
    await screen.findByRole('button', { name: 'Kale' });
    expect(screen.getByRole('button', { name: 'View all' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sort your plants, currently A–Z' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Closest Harvest' }));
    expect(
      screen.getByRole('button', { name: 'Sort your plants, currently Closest Harvest' }),
    ).toBeTruthy();
  });
  it('invites the user to add plants when the farm has none', async () => {
    await renderHome();
    expect(await screen.findByText('No plants on your farm yet')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Browse plants' }));
    expect(mockPush).toHaveBeenCalledWith('/plants');
  });
  it('shows a loading state, then an error with retry when the plants fail to load', async () => {
    let fail!: (error: Error) => void;
    (plantRepository.searchPlants as jest.Mock).mockReturnValueOnce(
      new Promise<Plant[]>((_, reject) => (fail = reject)),
    );
    mockCrops = [crop(CATALOG[0])];
    await renderHome();
    expect(screen.getByText('Loading your plants')).toBeTruthy();
    await act(async () => fail(new Error('Network request failed')));
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Garlic' })).toBeTruthy();
  });
});

describe('HomeScreen task overview', () => {
  const task = (overrides: Partial<CalendarTask> = {}): CalendarTask => ({
    id: 't1',
    farm_crop_id: 'c1',
    plant_id: 'kale',
    plant_name: 'Kale',
    task_type: 'watering',
    title: 'Water the plants',
    description: null,
    scheduled_date: '2026-01-01',
    completed_at: null,
    ...overrides,
  });
  const iso = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  it('lists upcoming tasks with the task name, plant and date', async () => {
    getUpcomingTasks.mockResolvedValue([
      task({ id: 'a', scheduled_date: iso(0) }),
      task({
        id: 'b',
        title: 'Apply fertilizer',
        plant_name: 'Garlic',
        task_type: 'fertilizing',
        scheduled_date: iso(1),
      }),
      task({
        id: 'c',
        title: 'Planting',
        plant_name: 'Peas',
        task_type: 'planting',
        scheduled_date: '2099-03-05',
      }),
    ]);
    await renderHome();
    expect(await screen.findByRole('header', { name: 'Upcoming Tasks' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Water the plants, Kale, Today' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply fertilizer, Garlic, Tomorrow' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Planting, Peas, Mar 5' })).toBeTruthy();
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('Tomorrow')).toBeTruthy();
    expect(screen.getByText('Mar 5')).toBeTruthy();
  });
  it('asks only for tasks from tomorrow onward (today is in Daily Tasks)', async () => {
    await renderHome();
    await screen.findByText('No upcoming tasks');
    expect(getUpcomingTasks).toHaveBeenCalledWith(iso(1), 50);
  });
  it('sits below the plants section and puts each task on its own tile', async () => {
    mockCrops = [crop(CATALOG[0])];
    getUpcomingTasks.mockResolvedValue([task({ id: 'a' }), task({ id: 'b', title: 'Other' })]);
    await renderHome();
    const first = await screen.findByRole('button', { name: /^Water the plants/ });
    const second = screen.getByRole('button', { name: /^Other/ });
    for (const row of [first, second]) {
      expect(StyleSheet.flatten(row.props.style).borderRadius).toBeGreaterThan(0);
    }
    // The rows sit in a list with a gap between them, a few wrappers up for the swipe.
    let list = first.parent;
    while (list && StyleSheet.flatten(list.props.style)?.gap === undefined) list = list.parent;
    expect(StyleSheet.flatten(list!.props.style).gap).toBe(8);
    const text = JSON.stringify(screen.toJSON());
    expect(text.indexOf('Your Plants')).toBeLessThan(text.indexOf('Upcoming Tasks'));
  });
  it('puts planting before watering on the same day, and shows only three', async () => {
    getUpcomingTasks.mockResolvedValue([
      task({ id: 'w1', title: 'Watering', task_type: 'watering', scheduled_date: iso(0) }),
      task({
        id: 'w2',
        title: 'Watering',
        task_type: 'watering',
        scheduled_date: iso(0),
        plant_name: 'Peas',
      }),
      task({
        id: 'w3',
        title: 'Watering',
        task_type: 'watering',
        scheduled_date: iso(0),
        plant_name: 'Garlic',
      }),
      task({ id: 'p1', title: 'Planting', task_type: 'planting', scheduled_date: iso(0) }),
    ]);
    await renderHome();
    const rows = await screen.findAllByRole('button', { name: /, Today$/ });
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      'Planting, Kale, Today',
      'Watering, Kale, Today',
      'Watering, Peas, Today',
    ]);
  });
  it('opens the task in a popup from a row, and the calendar from See calendar', async () => {
    getUpcomingTasks.mockResolvedValue([task({ id: 'abc' })]);
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: /^Water the plants/ }));
    expect(screen.getByRole('checkbox', { name: 'Mark completed' })).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalledWith('/calendar/task/abc');
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('checkbox', { name: 'Mark completed' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'See calendar' }));
    expect(mockPush).toHaveBeenCalledWith('/calendar');
  });
  it('crosses off a task from the popup and refreshes the list, keeping the popup open', async () => {
    const completeTask = taskRepository.completeTask as jest.Mock;
    completeTask.mockResolvedValue({ completed_at: '2026-01-01T00:00:00Z' });
    getUpcomingTasks.mockResolvedValue([task({ id: 'abc' })]);
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: /^Water the plants/ }));
    getUpcomingTasks.mockResolvedValue([]);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Mark completed' }));
    expect(completeTask).toHaveBeenCalledWith('abc');
    expect(
      screen.getByRole('checkbox', { name: 'Mark completed' }).props.accessibilityState.checked,
    ).toBe(true);
    // The done task leaves the upcoming list.
    expect(await screen.findByText('No upcoming tasks')).toBeTruthy();
  });
  it('shows three tasks, three more for each See more, and stops at ten', async () => {
    getUpcomingTasks.mockResolvedValue(
      Array.from({ length: 12 }, (_, i) =>
        task({ id: `t${i}`, title: `Task ${i + 1}`, scheduled_date: iso(i) }),
      ),
    );
    await renderHome();
    const count = () => screen.queryAllByRole('button', { name: /^Task \d+,/ }).length;
    await screen.findByRole('button', { name: /^Task 1,/ });
    expect(count()).toBe(3);
    for (const expected of [6, 9, 10]) {
      await fireEvent.press(screen.getByRole('button', { name: 'See more' }));
      expect(count()).toBe(expected);
    }
    expect(screen.queryByRole('button', { name: 'See more' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Task 11,/ })).toBeNull();
  });
  it('shows See more only while there are more tasks to show', async () => {
    getUpcomingTasks.mockResolvedValue(
      Array.from({ length: 4 }, (_, i) => task({ id: `t${i}`, title: `Task ${i + 1}` })),
    );
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'See more' }));
    expect(screen.getAllByRole('button', { name: /^Task \d+,/ })).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'See more' })).toBeNull();
  });
  it('has no See more for three tasks or fewer', async () => {
    getUpcomingTasks.mockResolvedValue([task({ id: 'a' }), task({ id: 'b' }), task({ id: 'c' })]);
    await renderHome();
    await screen.findAllByRole('button', { name: /^Water the plants/ });
    expect(screen.queryByRole('button', { name: 'See more' })).toBeNull();
  });
  it('says there are no upcoming tasks', async () => {
    await renderHome();
    expect(await screen.findByText('No upcoming tasks')).toBeTruthy();
    // The See calendar link stays available.
    expect(screen.getByRole('button', { name: 'See calendar' })).toBeTruthy();
  });
  it('shows loading, then an error with retry that does not affect the plants', async () => {
    let fail!: (error: Error) => void;
    getUpcomingTasks.mockReturnValueOnce(new Promise<CalendarTask[]>((_, r) => (fail = r)));
    mockCrops = [crop(CATALOG[0])];
    await renderHome();
    expect(screen.getByText('Loading your tasks')).toBeTruthy();
    await act(async () => fail(new Error('Network request failed')));
    expect(await screen.findByRole('button', { name: 'Garlic' })).toBeTruthy();
    getUpcomingTasks.mockResolvedValue([task()]);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: /^Water the plants/ })).toBeTruthy();
  });
});

describe('HomeScreen swipe to complete', () => {
  const completeTask = taskRepository.completeTask as jest.Mock;
  const uncompleteTask = taskRepository.uncompleteTask as jest.Mock;
  const task = (overrides: Partial<CalendarTask> = {}): CalendarTask => ({
    id: 'a',
    farm_crop_id: 'c1',
    plant_id: 'kale',
    plant_name: 'Kale',
    task_type: 'watering',
    title: 'Water the plants',
    description: null,
    scheduled_date: '2099-01-01',
    completed_at: null,
    ...overrides,
  });
  const row = (name: RegExp) => screen.queryByRole('button', { name });
  // What the swipeable row reports once it is dragged past its threshold to the left.
  const swipeOpen = (id: string) =>
    fireEvent(screen.getByTestId(`swipe-${id}`), 'swipeableOpen', 'left');

  beforeEach(() => {
    getUpcomingTasks.mockResolvedValue([task(), task({ id: 'b', title: 'Prune' })]);
    completeTask.mockResolvedValue({ completed_at: '2099-01-01T00:00:00Z' });
    uncompleteTask.mockResolvedValue({ completed_at: null });
  });

  it('completes the swiped task only, removes it at once and offers Undo', async () => {
    await renderHome();
    await screen.findByRole('button', { name: /^Water the plants/ });
    await swipeOpen('a');
    expect(completeTask).toHaveBeenCalledTimes(1);
    expect(completeTask).toHaveBeenCalledWith('a');
    expect(row(/^Water the plants/)).toBeNull();
    expect(row(/^Prune/)).toBeTruthy();
    expect(screen.getByText('Task completed')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
  });

  it('completes a task once, even if the swipe reports opening twice', async () => {
    await renderHome();
    await screen.findByRole('button', { name: /^Water the plants/ });
    const swipeable = screen.getByTestId('swipe-a');
    await fireEvent(swipeable, 'swipeableOpen', 'left');
    await fireEvent(swipeable, 'swipeableOpen', 'left');
    expect(completeTask).toHaveBeenCalledTimes(1);
  });

  it('ignores a swipe in the other direction', async () => {
    await renderHome();
    await screen.findByRole('button', { name: /^Water the plants/ });
    await fireEvent(screen.getByTestId('swipe-a'), 'swipeableOpen', 'right');
    expect(completeTask).not.toHaveBeenCalled();
  });

  it('has no checkbox on the row, and completes from the screen reader action', async () => {
    await renderHome();
    const task = await screen.findByRole('button', { name: /^Water the plants/ });
    expect(screen.queryByRole('checkbox')).toBeNull();
    await fireEvent(task, 'accessibilityAction', { nativeEvent: { actionName: 'complete' } });
    expect(completeTask).toHaveBeenCalledWith('a');
    expect(row(/^Water the plants/)).toBeNull();
  });

  it('puts the task back and says so when saving fails', async () => {
    completeTask.mockRejectedValue(new Error('Network request failed'));
    await renderHome();
    await screen.findByRole('button', { name: /^Water the plants/ });
    await swipeOpen('a');
    expect(await screen.findByText('Could not complete the task. Try again.')).toBeTruthy();
    expect(row(/^Water the plants/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('Undo sets the task back to pending and shows it again', async () => {
    await renderHome();
    await screen.findByRole('button', { name: /^Water the plants/ });
    await swipeOpen('a');
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(uncompleteTask).toHaveBeenCalledWith('a');
    expect(await screen.findByRole('button', { name: /^Water the plants/ })).toBeTruthy();
    expect(screen.queryByText('Task completed')).toBeNull();
  });

  it('keeps the task done and says so when Undo fails', async () => {
    uncompleteTask.mockRejectedValue(new Error('boom'));
    await renderHome();
    await screen.findByRole('button', { name: /^Water the plants/ });
    await swipeOpen('a');
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Could not undo. The task is still done.')).toBeTruthy();
    expect(row(/^Water the plants/)).toBeNull();
  });

  it('hides the notice after a few seconds', async () => {
    jest.useFakeTimers();
    try {
      await renderHome();
      await screen.findByRole('button', { name: /^Water the plants/ });
      await swipeOpen('a');
      expect(screen.getByText('Task completed')).toBeTruthy();
      await act(async () => jest.advanceTimersByTime(SNACKBAR_DURATION_MS));
      expect(screen.queryByText('Task completed')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('cannot complete dates to watch for, such as maturity', async () => {
    getUpcomingTasks.mockResolvedValue([task({ task_type: 'maturity', title: 'Maturity' })]);
    await renderHome();
    await screen.findByRole('button', { name: /^Maturity/ });
    expect(screen.queryByTestId('swipe-a')).toBeNull();
    expect(
      screen.getByRole('button', { name: /^Maturity/ }).props.accessibilityActions,
    ).toBeUndefined();
  });
});
