import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import PlantCatalogScreen from '../../app/(tabs)/(main)/plants/catalog';
import * as plantRepository from '../../src/repositories/plantRepository';
import type { FarmCrop, Plant } from '../../src/types';

const mockPush = jest.fn();
let mockCrops: FarmCrop[] = [];

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../../src/repositories/plantRepository', () => ({
  searchPlants: jest.fn(),
  listPlantSeasons: jest.fn(),
}));
jest.mock('../../src/repositories/taskRepository', () => ({ getHarvestTasks: jest.fn() }));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { location: null }, crops: mockCrops }),
}));

const searchPlants = plantRepository.searchPlants as jest.Mock;
const listPlantSeasons = plantRepository.listPlantSeasons as jest.Mock;

const plant = (name: string): Plant => ({
  id: name.toLowerCase(),
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  description: null,
  image_url: null,
  created_at: '',
});
const PLANTS = ['Garlic', 'Kale', 'Kohlrabi', 'Bok Choy'].map(plant);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockCrops = [];
  searchPlants.mockResolvedValue(PLANTS);
  listPlantSeasons.mockResolvedValue([]);
});

describe('PlantCatalogScreen', () => {
  it('shows a loading state, then every plant', async () => {
    let finish!: (plants: Plant[]) => void;
    searchPlants.mockReturnValue(new Promise<Plant[]>((resolve) => (finish = resolve)));
    await render(<PlantCatalogScreen />);
    expect(screen.getByText('Loading plants')).toBeTruthy();
    await act(async () => finish(PLANTS));
    expect(await screen.findByRole('button', { name: 'Garlic' })).toBeTruthy();
    for (const p of PLANTS) expect(screen.getByRole('button', { name: p.name })).toBeTruthy();
  });

  it('filters by name, ignoring case, and says so when nothing matches', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    await fireEvent.changeText(screen.getByLabelText('Search plants'), 'KO');
    expect(screen.getByRole('button', { name: 'Kohlrabi' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Garlic' })).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search plants'), 'zzz');
    expect(screen.getByText('No plants match your search')).toBeTruthy();
    expect(screen.getByText('Try a different name.')).toBeTruthy();
  });

  it('opens a plant when its card is tapped', async () => {
    await render(<PlantCatalogScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bok Choy' }));
    expect(mockPush).toHaveBeenCalledWith('/plant/bok-choy');
  });

  it('shows an error with retry, and recovers', async () => {
    searchPlants.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(PLANTS);
    await render(<PlantCatalogScreen />);
    expect(await screen.findByText('Could not load plants.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Garlic' })).toBeTruthy();
  });

  it('shows the offline message when the device is offline', async () => {
    searchPlants.mockRejectedValue(new Error('Network request failed'));
    await render(<PlantCatalogScreen />);
    expect(
      await screen.findByText('You appear to be offline. Check your connection and try again.'),
    ).toBeTruthy();
  });
  it('sorts A-Z by default, then re-sorts and closes the menu when an option is chosen', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    expect(screen.getByRole('button', { name: 'Sort plants, currently A–Z' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sort plants, currently A–Z' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Season' }));
    expect(screen.getByRole('button', { name: 'Sort plants, currently Season' })).toBeTruthy();
  });

  it('does not offer Closest Harvest when browsing', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    await fireEvent.press(screen.getByRole('button', { name: 'Sort plants, currently A–Z' }));
    expect(screen.getByRole('radio', { name: 'Season' })).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Closest Harvest' })).toBeNull();
  });
});
