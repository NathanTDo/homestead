import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { OFFLINE_MESSAGE, SNACKBAR_DURATION_MS } from '../../src/components/common';
import HomeScreen from '../../app/(tabs)/(main)/(home)/index';
import * as plantRepository from '../../src/repositories/plantRepository';
import * as taskRepository from '../../src/repositories/taskRepository';
import * as streakRepository from '../../src/repositories/streakRepository';
import * as openMeteo from '../../src/services/weather/openMeteo';
import * as forecastService from '../../src/services/weather/forecast';
import { forecast, FORECAST_NOW } from '../weather/fixtures';
import type { CalendarTask, FarmCrop, Plant } from '../../src/types';

let mockLocation: string | null = '94103';
let mockCoords: { latitude: number | null; longitude: number | null } = {
  latitude: 37.77,
  longitude: -122.42,
};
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
  useFarm: () => ({
    farm: { name: 'Test Farm', location: mockLocation, ...mockCoords },
    crops: mockCrops,
  }),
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
jest.mock('../../src/services/weather/openMeteo', () => ({ geocodeLocation: jest.fn() }));
jest.mock('../../src/services/weather/forecast', () => ({
  ...jest.requireActual('../../src/services/weather/forecast'),
  fetchFarmForecast: jest.fn(),
}));
jest.mock('../../src/repositories/wateringGuidelineRepository', () => ({
  listGuidelines: jest.fn().mockResolvedValue([]),
}));

const plant = (name: string): Plant => ({
  id: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  description: null,
  image_url: null,
  scientific_name: null,
  category: null,
  light: null,
  water: null,
  pet_safe: null,
  quick_harvest: null,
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
  jest.spyOn(Date, 'now').mockReturnValue(FORECAST_NOW);
  mockLocation = '94103';
  mockCoords = { latitude: 37.77, longitude: -122.42 };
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
    latitude: 37.77,
    longitude: -122.42,
  });
  (forecastService.fetchFarmForecast as jest.Mock).mockResolvedValue(forecast());
});
describe('HomeScreen weekly streak', () => {
  it('sits below Your Garden, above the plant catalog banner', async () => {
    mockCrops = [crop(CATALOG[0])];
    await renderHome();
    await screen.findByText('1 week streak');
    const order = JSON.stringify(screen.toJSON());
    expect(order.indexOf('Your Garden')).toBeLessThan(order.indexOf('1 week streak'));
    expect(order.indexOf('1 week streak')).toBeLessThan(order.indexOf('Grow something new'));
  });

  it('sends the device time zone and offers a retry when the streak fails', async () => {
    (streakRepository.getWeeklyStreak as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    await renderHome();
    expect(await screen.findByText('Could not load your streak.')).toBeTruthy();
    expect(streakRepository.setTimezone).toHaveBeenCalledWith(expect.any(String));
  });
});

describe('HomeScreen weather card', () => {
  const fetchForecast = forecastService.fetchFarmForecast as jest.Mock;
  it('shows the farm place, temperature, condition, high and low', async () => {
    await renderHome();
    expect(screen.getByRole('header', { name: 'Homestead' })).toBeTruthy();
    expect(await screen.findByText('94103')).toBeTruthy();
    expect(screen.getByText('61°')).toBeTruthy();
    expect(screen.getByText('Overcast')).toBeTruthy();
    expect(screen.getByText('H: 64° L: 40°')).toBeTruthy();
    expect(fetchForecast).toHaveBeenCalledWith(37.77, -122.42);
    expect(openMeteo.geocodeLocation).not.toHaveBeenCalled();
  });
  it('geocodes a farm that only has a location text (legacy)', async () => {
    mockCoords = { latitude: null, longitude: null };
    await renderHome();
    expect(await screen.findByText('61°')).toBeTruthy();
    expect(openMeteo.geocodeLocation).toHaveBeenCalledWith('94103');
    expect(fetchForecast).toHaveBeenCalledWith(37.77, -122.42);
  });
  it('shows a loading indicator first', async () => {
    // Its own point: a request that never ends would otherwise be shared with later tests.
    mockCoords = { latitude: 1, longitude: 1 };
    fetchForecast.mockReturnValue(new Promise(() => {}));
    await renderHome();
    expect(screen.getByLabelText('Loading weather')).toBeTruthy();
  });
  it('prompts to set a location when the farm has none, without calling the weather service', async () => {
    mockLocation = null;
    mockCoords = { latitude: null, longitude: null };
    await renderHome();
    await fireEvent.press(screen.getByRole('button', { name: /Set your farm location/ }));
    expect(mockPush).toHaveBeenLastCalledWith('/location');
    expect(fetchForecast).not.toHaveBeenCalled();
    expect(openMeteo.geocodeLocation).not.toHaveBeenCalled();
  });
  it('opens the location screen from Change', async () => {
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: /Change farm location/ }));
    expect(mockPush).toHaveBeenLastCalledWith('/location');
  });
  it('says so when the location cannot be found', async () => {
    mockCoords = { latitude: null, longitude: null };
    (openMeteo.geocodeLocation as jest.Mock).mockResolvedValue(null);
    await renderHome();
    expect(await screen.findByText('Could not find "94103"')).toBeTruthy();
  });
  it('shows a small offline note with a retry, and the tasks stay', async () => {
    fetchForecast.mockRejectedValue(new Error('Network request failed'));
    (taskRepository.getTasksForDay as jest.Mock).mockResolvedValue([
      {
        id: 'a',
        farm_crop_id: 'c1',
        plant_id: 'kale',
        plant_name: 'Kale',
        task_type: 'watering',
        title: 'Water the plants',
        description: null,
        scheduled_date: '2099-01-01',
        completed_at: null,
      },
    ]);
    await renderHome();
    expect(await screen.findByText(OFFLINE_MESSAGE)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Complete Water the plants' })).toBeTruthy();
    expect(getUpcomingTasks).toHaveBeenCalled();
  });
  it('shows an unavailable note for other failures, and still shows the plants', async () => {
    fetchForecast.mockRejectedValue(new Error('Weather service returned 500'));
    mockCrops = [crop(CATALOG[0])];
    await renderHome();
    expect(await screen.findByText('Weather is unavailable right now.')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Garlic' })).toBeTruthy();
  });
});
describe('HomeScreen profile button', () => {
  it('has a profile button that opens the profile screen', async () => {
    await renderHome();
    await fireEvent.press(screen.getByRole('button', { name: 'Profile' }));
    expect(mockPush).toHaveBeenLastCalledWith('/profile');
  });
  it('shows the profile button on the same row as the Homestead title, to the right', async () => {
    await renderHome();
    const button = StyleSheet.flatten(screen.getByRole('button', { name: 'Profile' }).props.style);
    expect(button).toMatchObject({ position: 'absolute', right: 0 });
    expect(screen.getByRole('header', { name: 'Homestead' })).toBeTruthy();
  });
});

describe('HomeScreen garden', () => {
  it('shows the weather widget above Your Garden', async () => {
    mockCrops = [crop(CATALOG[0])];
    await renderHome();
    await screen.findByRole('button', { name: 'Garlic' });
    const text = JSON.stringify(screen.toJSON());
    expect(screen.getByRole('header', { name: 'Your Garden' })).toBeTruthy();
    expect(text.indexOf('"Weather"')).toBeLessThan(text.indexOf('Your Garden'));
  });
  it('shows every plant with a status', async () => {
    mockCrops = CATALOG.map(crop);
    await renderHome();
    for (const name of CATALOG.map((p) => p.name)) {
      const card = await screen.findByRole('button', { name });
      expect(card.props.accessibilityValue).toEqual({ text: 'Growing' });
    }
  });
  it('says "Harvest soon" when the harvest window opens within a week', async () => {
    mockCrops = [crop(CATALOG[0]), crop(CATALOG[1])];
    const day = (offset: number) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    (taskRepository.getProgressRows as jest.Mock).mockResolvedValue([
      {
        plant_id: 'garlic',
        task_type: 'harvest_start',
        completed_at: null,
        scheduled_date: day(3),
      },
      { plant_id: 'kale', task_type: 'harvest_start', completed_at: null, scheduled_date: day(30) },
    ]);
    await renderHome();
    await screen.findByRole('button', { name: 'Garlic' });
    expect(
      await screen.findByRole('button', { name: 'Garlic' }).then((b) => b.props.accessibilityValue),
    ).toEqual({ text: 'Harvest soon' });
    expect(screen.getByRole('button', { name: 'Kale' }).props.accessibilityValue).toEqual({
      text: 'Growing',
    });
  });
  it('opens the Plants tab from View all and a plant from its card', async () => {
    mockCrops = [crop(CATALOG[1])];
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'Kale' }));
    expect(mockPush).toHaveBeenCalledWith('/plant/kale');
    await fireEvent.press(screen.getByRole('button', { name: 'View all' }));
    expect(mockPush).toHaveBeenCalledWith('/plants');
  });
  it('says so when the farm has no plants', async () => {
    await renderHome();
    expect(await screen.findByText('No plants on your farm yet')).toBeTruthy();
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
describe('HomeScreen plant catalog banner', () => {
  it('opens the plant catalog', async () => {
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: /Grow something new/ }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/catalog');
  });
});
describe('HomeScreen task completion', () => {
  const completeTask = taskRepository.completeTask as jest.Mock;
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
  beforeEach(() => {
    (taskRepository.getTasksForDay as jest.Mock).mockResolvedValue([
      task(),
      task({ id: 'b', title: 'Prune' }),
    ]);
    completeTask.mockResolvedValue({ completed_at: '2099-01-01T00:00:00Z' });
  });
  it('completes a task from its circle', async () => {
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'Complete Water the plants' }));
    expect(completeTask).toHaveBeenCalledTimes(1);
    expect(completeTask).toHaveBeenCalledWith('a');
  });
  it('completes a task once, even if the swipe reports opening twice', async () => {
    await renderHome();
    const swipeable = await screen.findByTestId('swipe-a');
    await fireEvent(swipeable, 'swipeableOpen', 'left');
    await fireEvent(swipeable, 'swipeableOpen', 'left');
    expect(completeTask).toHaveBeenCalledTimes(1);
  });
  it('ignores a swipe in the other direction', async () => {
    await renderHome();
    await fireEvent(await screen.findByTestId('swipe-a'), 'swipeableOpen', 'right');
    expect(completeTask).not.toHaveBeenCalled();
  });
  it('completes from the screen reader action', async () => {
    await renderHome();
    const row = await screen.findByRole('button', { name: /^Water the plants/ });
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'complete' } });
    expect(completeTask).toHaveBeenCalledWith('a');
  });
  it('says so when saving fails', async () => {
    completeTask.mockRejectedValue(new Error('Network request failed'));
    await renderHome();
    await fireEvent.press(await screen.findByRole('button', { name: 'Complete Water the plants' }));
    expect(await screen.findByText('Could not complete the task. Try again.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Complete Water the plants' })).toBeTruthy();
  });
  it('hides the notice after a few seconds', async () => {
    jest.useFakeTimers();
    try {
      completeTask.mockRejectedValue(new Error('boom'));
      await renderHome();
      await fireEvent.press(
        await screen.findByRole('button', { name: 'Complete Water the plants' }),
      );
      expect(screen.getByText('Could not complete the task. Try again.')).toBeTruthy();
      await act(async () => jest.advanceTimersByTime(SNACKBAR_DURATION_MS));
      expect(screen.queryByText('Could not complete the task. Try again.')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
  it('leaves dates to watch for, such as maturity, out of the daily list', async () => {
    (taskRepository.getTasksForDay as jest.Mock).mockResolvedValue([
      task({ task_type: 'maturity', title: 'Maturity' }),
    ]);
    await renderHome();
    await screen.findByText("You're all caught up!");
  });
});
