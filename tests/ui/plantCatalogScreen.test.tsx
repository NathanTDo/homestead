import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import PlantCatalogScreen from '../../app/(tabs)/(main)/catalog';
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

const plant = (name: string, extra: Partial<Plant> = {}): Plant => ({
  id: name.toLowerCase(),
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
  ...extra,
});
const PLANTS = [
  plant('Garlic', {
    scientific_name: 'Allium sativum',
    category: 'root',
    light: 'full_sun',
    water: 'low',
  }),
  plant('Kale', { category: 'leafy', light: 'partial_shade', water: 'low', pet_safe: true }),
  plant('Kohlrabi', { category: 'root', pet_safe: true }),
  plant('Bok Choy', { category: 'leafy', light: 'partial_shade', water: 'high' }),
];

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
    await fireEvent.changeText(screen.getByLabelText('Search by name or species'), 'KO');
    expect(screen.getByRole('button', { name: 'Kohlrabi' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Garlic' })).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search by name or species'), 'zzz');
    expect(screen.getByText('No plants match your search')).toBeTruthy();
    expect(screen.getByText('Try a different name or filter.')).toBeTruthy();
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
  it('shows the title, the plant count and each plant with its details', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    expect(screen.getByRole('header', { name: 'Plant Catalog' })).toBeTruthy();
    expect(screen.getByText('4 plants to explore')).toBeTruthy();
    expect(screen.getByText('Allium sativum')).toBeTruthy();
    expect(screen.getByText('Full sun · Low water')).toBeTruthy();
  });
  it('searches by scientific name too', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    await fireEvent.changeText(screen.getByLabelText('Search by name or species'), 'allium');
    expect(screen.getByRole('button', { name: 'Garlic' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Kale' })).toBeNull();
  });
  it('filters by a category chip, and All clears it', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    await fireEvent.press(screen.getByRole('button', { name: 'Roots & bulbs' }));
    expect(screen.getByRole('button', { name: 'Kohlrabi' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Kale' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByRole('button', { name: 'Kale' })).toBeTruthy();
  });
  it('counts plants for each care need, and a tile filters the list and toggles off', async () => {
    await render(<PlantCatalogScreen />);
    await screen.findByRole('button', { name: 'Garlic' });
    const tile = screen.getByRole('button', { name: 'Low water' });
    expect(within(tile).getByText('2 plants')).toBeTruthy();
    await fireEvent.press(tile);
    expect(screen.getByRole('button', { name: 'Kale' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Bok Choy' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Low water' }));
    expect(screen.getByRole('button', { name: 'Bok Choy' })).toBeTruthy();
  });
  it('shows a floating search button only after the search field has scrolled out of view', async () => {
    await render(<PlantCatalogScreen />);
    const field = await screen.findByLabelText('Search by name or species');
    expect(screen.queryByRole('button', { name: 'Search plants' })).toBeNull();
    await fireEvent(field.parent!, 'layout', { nativeEvent: { layout: { y: 60, height: 50 } } });
    const scroll = screen.getByTestId('catalog-scroll');
    await fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { y: 200 } } });
    await fireEvent.press(screen.getByRole('button', { name: 'Search plants' }));
    await fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { y: 0 } } });
    expect(screen.queryByRole('button', { name: 'Search plants' })).toBeNull();
  });
});
