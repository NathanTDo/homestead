import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import PlantsScreen from '../../app/(tabs)/(main)/plants/index';
import * as plantRepository from '../../src/repositories/plantRepository';
import * as taskRepository from '../../src/repositories/taskRepository';
import { addDays, todayIso } from '../../src/utils/dates';
import type { FarmCrop, Plant } from '../../src/types';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
let mockCrops: FarmCrop[] = [];
const mockRemoveCrop = jest.fn().mockResolvedValue(undefined);

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, navigate: mockNavigate }) }));
jest.mock('../../src/repositories/plantRepository', () => ({
  listPlantsByIds: jest.fn(),
  searchPlants: jest.fn(),
  listPlantSeasons: jest.fn(),
}));
jest.mock('../../src/repositories/taskRepository', () => ({
  getHarvestTasks: jest.fn(),
  getProgressRows: jest.fn(),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { location: null }, crops: mockCrops, removeCrop: mockRemoveCrop }),
}));

const listPlantsByIds = plantRepository.listPlantsByIds as jest.Mock;
const plant = (name: string, description: string | null = null): Plant => ({
  id: name.toLowerCase(),
  name,
  slug: name.toLowerCase(),
  description,
  image_url: null,
  scientific_name: null,
  category: null,
  light: null,
  water: null,
  pet_safe: null,
  quick_harvest: null,
  created_at: '',
});
const crop = (p: Plant, status: FarmCrop['status'] = 'planned') =>
  ({ id: `c-${p.id}`, plant_id: p.id, status }) as FarmCrop;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockCrops = [];
  (plantRepository.listPlantSeasons as jest.Mock).mockResolvedValue([]);
  (taskRepository.getHarvestTasks as jest.Mock).mockResolvedValue([]);
  (taskRepository.getProgressRows as jest.Mock).mockResolvedValue([]);
  listPlantsByIds.mockImplementation(async (ids: string[]) =>
    [plant('Kale', 'Leafy green'), plant('Garlic'), plant('Peas')].filter((p) =>
      ids.includes(p.id),
    ),
  );
});

describe('PlantsScreen (my garden)', () => {
  it('is titled My Garden and has no profile button', async () => {
    await render(<PlantsScreen />);
    expect(screen.getByRole('header', { name: 'My Garden' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Profile' })).toBeNull();
  });
  it('shows only the plants in the collection, with Planned for one without a schedule', async () => {
    mockCrops = [crop(plant('Kale')), crop(plant('Garlic'), 'active')];
    await render(<PlantsScreen />);
    expect(await screen.findByRole('button', { name: 'Kale' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Garlic' })).toBeTruthy();
    expect(screen.getByText('Planned')).toBeTruthy();
    expect(listPlantsByIds).toHaveBeenCalledWith(expect.arrayContaining(['kale', 'garlic']));
    expect(plantRepository.searchPlants).not.toHaveBeenCalled();
  });
  it('shows the garden progress: the mean percent and how many plants are growing', async () => {
    mockCrops = [
      crop(plant('Kale'), 'active'),
      crop(plant('Garlic'), 'active'),
      crop(plant('Peas')),
    ];
    const today = todayIso();
    const row = (plant_id: string, task_type: string, scheduled_date: string, done: boolean) => ({
      plant_id,
      task_type,
      scheduled_date,
      completed_at: done ? `${today}T00:00:00Z` : null,
    });
    // Kale: 1 of 2 care tasks done before its milestone (50%). Garlic: 2 of 2 (100%).
    (taskRepository.getProgressRows as jest.Mock).mockResolvedValue([
      row('kale', 'watering', today, true),
      row('kale', 'fertilizing', today, false),
      row('kale', 'harvest_start', addDays(today, 10), false),
      row('garlic', 'watering', today, true),
      row('garlic', 'fertilizing', today, true),
      row('garlic', 'harvest_start', addDays(today, 10), false),
    ]);
    await render(<PlantsScreen />);
    expect(await screen.findByText('50% complete')).toBeTruthy();
    expect(screen.getByText('100% complete')).toBeTruthy();
    expect(screen.getByText('0% complete')).toBeTruthy();
    // (50 + 100 + 0) / 3
    expect(screen.getByText('50%')).toBeTruthy();
    expect(screen.getByText('2 of 3 plants growing')).toBeTruthy();
  });
  it('shows the days to harvest for a plant with a scheduled harvest', async () => {
    mockCrops = [crop(plant('Kale'), 'active')];
    (taskRepository.getHarvestTasks as jest.Mock).mockResolvedValue([
      { plant_id: 'kale', task_type: 'harvest_start', scheduled_date: addDays(todayIso(), 18) },
    ]);
    await render(<PlantsScreen />);
    expect(await screen.findByText('Harvest in ~18 days')).toBeTruthy();
    expect(screen.getByText('~18d')).toBeTruthy();
  });
  it('filters by season tab and returns with All Plants', async () => {
    mockCrops = [crop(plant('Kale')), crop(plant('Garlic'))];
    (plantRepository.listPlantSeasons as jest.Mock).mockResolvedValue([
      { plant_id: 'kale', season: 'spring' },
      { plant_id: 'garlic', season: 'fall' },
    ]);
    await render(<PlantsScreen />);
    await screen.findByRole('button', { name: 'Kale' });
    await fireEvent.press(screen.getByRole('tab', { name: 'Fall' }));
    expect(screen.getByRole('button', { name: 'Garlic' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Kale' })).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Summer' }));
    expect(screen.getByText('No plants for this season.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'All Plants' }));
    expect(screen.getByRole('button', { name: 'Kale' })).toBeTruthy();
  });
  it('opens the plant details when a card is tapped', async () => {
    mockCrops = [crop(plant('Kale'))];
    await render(<PlantsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Kale' }));
    expect(mockPush).toHaveBeenCalledWith('/plant/kale');
  });

  it('archives a plant after the user long presses it and confirms', async () => {
    mockCrops = [crop(plant('Kale'))];
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<PlantsScreen />);
    await fireEvent(await screen.findByRole('button', { name: 'Kale' }), 'longPress');
    const buttons = alert.mock.calls[0][2]!;
    buttons.find((b) => b.text === 'Archive')!.onPress!();
    expect(mockRemoveCrop).toHaveBeenCalledWith('c-kale');
  });
  it('opens the catalog from Add Plant', async () => {
    mockCrops = [crop(plant('Kale'))];
    await render(<PlantsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Plant' }));
    expect(mockNavigate).toHaveBeenCalledWith('/catalog');
  });

  it('shows a welcoming empty state without loading anything', async () => {
    await render(<PlantsScreen />);
    expect(screen.getByText('Your garden is waiting to grow.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Plant' }));
    expect(mockNavigate).toHaveBeenCalledWith('/catalog');
    expect(plantRepository.searchPlants).not.toHaveBeenCalled();
  });

  it('offers Closest Harvest when sorting', async () => {
    mockCrops = [crop(plant('Kale'))];
    await render(<PlantsScreen />);
    await screen.findByRole('button', { name: 'Kale' });
    await fireEvent.press(screen.getByRole('button', { name: 'Sort your plants, currently A–Z' }));
    expect(screen.getByRole('radio', { name: 'Closest Harvest' })).toBeTruthy();
  });

  it('shows an error with retry', async () => {
    mockCrops = [crop(plant('Kale'))];
    listPlantsByIds.mockRejectedValueOnce(new Error('boom'));
    await render(<PlantsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Kale' })).toBeTruthy();
  });
});
