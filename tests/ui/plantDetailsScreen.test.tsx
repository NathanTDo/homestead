import { act, fireEvent, render, screen } from '@testing-library/react-native';
import PlantDetailsScreen from '../../app/(tabs)/plant/[slug]/index';
import { plantAttributes } from '../../src/features/plants/details';
import { addDays, todayIso } from '../../src/utils/dates';
import type { GrowingTemplateWithRules } from '../../src/types';

const mockAddCrop = jest.fn();
let mockCrops: { id: string; plant_id: string; status: string; planting_date: string | null }[] =
  [];

const mockBack = jest.fn();
const mockPush = jest.fn();
let mockPhotoCount = 0;
const mockRefreshPhotos = jest.fn();
let mockFocus: (() => void) | null = null;
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
  useLocalSearchParams: () => ({ slug: 'kale' }),
  usePathname: () => '/plant/kale',
  // Keeps the latest focus effect so a test can play each focus.
  useFocusEffect: (effect: () => void) => {
    mockFocus = effect;
  },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockTasks: unknown[] = [];
jest.mock('../../src/repositories/taskRepository', () => ({
  getHarvestTasks: jest.fn(),
  listTasks: jest.fn(async () => mockTasks),
  setTaskCompleted: jest.fn(async () => ({})),
}));
jest.mock('../../src/repositories/cropNoteRepository', () => ({
  listNotes: jest.fn(async () => [
    { id: 'n', farm_crop_id: 'c', body: 'Looking healthy!', created_at: '2026-04-14T10:00:00Z' },
  ]),
  addNote: jest.fn(async () => ({})),
}));
jest.mock('../../src/features/photos', () => ({
  usePlantPhotos: () => ({ count: mockPhotoCount, refresh: mockRefreshPhotos }),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ crops: mockCrops, addCrop: mockAddCrop, removeCrop: jest.fn() }),
}));
jest.mock('../../src/repositories/plantRepository', () => ({
  getPlantBySlug: jest.fn(async () => ({
    id: 'p1',
    name: 'Kale',
    slug: 'kale',
    description: 'A leafy green.',
    image_url: null,
    created_at: '',
  })),
}));
jest.mock('../../src/repositories/wateringGuidelineRepository', () => ({
  listGuidelines: jest.fn(async () => [
    {
      id: 'g',
      plant_id: 'p1',
      weather: 'warm',
      min_interval_days: 2,
      max_interval_days: 3,
      notes: null,
    },
  ]),
}));
jest.mock('../../src/repositories/templateRepository', () => ({
  getActiveTemplates: jest.fn(async () => [
    {
      id: 't',
      plant_id: 'p1',
      version: 1,
      season: 'spring',
      germination_days: 7,
      maturity_days: 60,
      harvest_start_days: 55,
      harvest_end_days: 90,
      is_active: true,
      care_rules: [],
    },
  ]),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockCrops = [];
  mockPhotoCount = 0;
  mockAddCrop.mockResolvedValue(undefined);
});

describe('PlantDetailsScreen', () => {
  it('shows all information without tabs, and adds it to the garden', async () => {
    await render(<PlantDetailsScreen />);
    expect(await screen.findByText('A leafy green.')).toBeTruthy();
    expect(await screen.findByText('60 days')).toBeTruthy();

    expect(await screen.findByText('Every 2–3 days')).toBeTruthy();
    expect(await screen.findByText('Day 55 to day 90')).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Add to Garden' }));
    expect(mockAddCrop).toHaveBeenCalledWith('p1');

    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('replaces Add to Garden when the plant is already added', async () => {
    mockCrops = [{ id: 'c', plant_id: 'p1', status: 'planned', planting_date: null }];
    await render(<PlantDetailsScreen />);
    expect(await screen.findByText('In your garden')).toBeTruthy();
    expect(screen.getAllByRole('tab').map((t) => t.props.accessibilityState?.selected)).toEqual([
      true,
      false,
    ]);
    expect(screen.queryByRole('button', { name: 'Add to Garden' })).toBeNull();
    expect(await screen.findByText('In your garden')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Set up schedule' })).toBeTruthy();
  });
  it('opens on Your Progress, and keeps Information once the user picks it', async () => {
    mockCrops = [{ id: 'c', plant_id: 'p1', status: 'planned', planting_date: null }];
    const { rerender } = await render(<PlantDetailsScreen />);
    expect(await screen.findByText('In your garden')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Information' }));
    expect(await screen.findByText('A leafy green.')).toBeTruthy();
    await rerender(<PlantDetailsScreen />);
    expect(screen.queryByText('In your garden')).toBeNull();
  });
  it('switches to Your Progress when the crop arrives after the first render', async () => {
    const { rerender } = await render(<PlantDetailsScreen />);
    expect(await screen.findByText('A leafy green.')).toBeTruthy();
    mockCrops = [{ id: 'c', plant_id: 'p1', status: 'planned', planting_date: null }];
    await rerender(<PlantDetailsScreen />);
    expect(await screen.findByText('In your garden')).toBeTruthy();
  });
});

describe('progress tab of a scheduled crop', () => {
  it('shows the overview, ticks a task and lists the latest note', async () => {
    const day = (n: number) => addDays(todayIso(), n);
    mockTasks.splice(
      0,
      mockTasks.length,
      { id: 'a', task_type: 'planting', scheduled_date: day(-10), completed_at: 'x' },
      { id: 'b', task_type: 'harvest_start', scheduled_date: day(10), completed_at: null },
      { id: 'c', task_type: 'watering', scheduled_date: day(1), completed_at: null },
    );
    mockCrops = [{ id: 'c', plant_id: 'p1', status: 'active', planting_date: day(-10) }];
    await render(<PlantDetailsScreen />);
    expect(await screen.findByText('50%')).toBeTruthy();
    expect(screen.getByText('Harvest in ~10 days')).toBeTruthy();
    expect(screen.getByText('Looking healthy!')).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox', { name: /Watering/ }));
    expect(
      screen.getByRole('checkbox', { name: /Watering/ }).props.accessibilityState.checked,
    ).toBe(true);
  });
});
describe('photo gallery row', () => {
  beforeEach(() => {
    mockTasks.splice(0, mockTasks.length);
    mockCrops = [{ id: 'c', plant_id: 'p1', status: 'active', planting_date: todayIso() }];
  });
  it('shows the photo count and opens the gallery', async () => {
    mockPhotoCount = 3;
    await render(<PlantDetailsScreen />);
    const row = await screen.findByRole('button', { name: 'Photo Gallery, 3 photos' });
    expect(screen.getByText('Photo Gallery')).toBeTruthy();
    await fireEvent.press(row);
    expect(mockPush).toHaveBeenCalledWith('/plant/kale/photos');
  });
  it('uses the singular for one photo', async () => {
    mockPhotoCount = 1;
    await render(<PlantDetailsScreen />);
    expect(await screen.findByRole('button', { name: 'Photo Gallery, 1 photo' })).toBeTruthy();
  });
});
describe('photo count freshness', () => {
  it('refreshes the count when the screen regains focus, not on the first focus', async () => {
    mockCrops = [{ id: 'c', plant_id: 'p1', status: 'active', planting_date: todayIso() }];
    mockFocus = null;
    await render(<PlantDetailsScreen />);
    await screen.findByText('Photo Gallery');
    expect(mockRefreshPhotos).not.toHaveBeenCalled();
    await act(async () => mockFocus?.()); // first focus: the load covers it
    expect(mockRefreshPhotos).not.toHaveBeenCalled();
    await act(async () => mockFocus?.()); // back from the gallery
    expect(mockRefreshPhotos).toHaveBeenCalledTimes(1);
  });
});
describe('plantAttributes', () => {
  it('leaves out values the templates lack', () => {
    expect(plantAttributes([])).toEqual([]);
    const t = {
      season: 'fall',
      germination_days: null,
      maturity_days: 30,
      harvest_start_days: null,
    } as GrowingTemplateWithRules;
    expect(plantAttributes([t]).map((a) => a.key)).toEqual(['seasons', 'maturity']);
  });
});
