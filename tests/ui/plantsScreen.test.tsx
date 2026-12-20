import AsyncStorage from '@react-native-async-storage/async-storage';
import { PortalHost } from '@rn-primitives/portal';
import { Alert, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import PlantsScreen from '../../app/(tabs)/(main)/plants/index';
import * as plantRepository from '../../src/repositories/plantRepository';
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
jest.mock('../../src/repositories/taskRepository', () => ({ getHarvestTasks: jest.fn() }));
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
  listPlantsByIds.mockImplementation(async (ids: string[]) =>
    [plant('Kale', 'Leafy green'), plant('Garlic')].filter((p) => ids.includes(p.id)),
  );
});

describe('PlantsScreen (my garden)', () => {
  it('is titled My Garden and has no profile button', async () => {
    await render(<PlantsScreen />);
    expect(screen.getByRole('header', { name: 'My Garden' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Profile' })).toBeNull();
  });
  it('shows only the plants in the collection, with the count', async () => {
    mockCrops = [crop(plant('Kale')), crop(plant('Garlic'), 'active')];
    await render(<PlantsScreen />);
    expect(await screen.findByRole('button', { name: 'Kale' })).toBeTruthy();
    expect(screen.getByText('Leafy green')).toBeTruthy();
    expect(screen.getByText('Growing')).toBeTruthy();
    expect(screen.getByText('2 plants in your collection')).toBeTruthy();
    expect(listPlantsByIds).toHaveBeenCalledWith(expect.arrayContaining(['kale', 'garlic']));
    expect(plantRepository.searchPlants).not.toHaveBeenCalled();
  });

  it('says "1 plant" for a single plant', async () => {
    mockCrops = [crop(plant('Kale'))];
    await render(<PlantsScreen />);
    expect(await screen.findByText('1 plant in your collection')).toBeTruthy();
  });

  it('opens the plant details when a card is tapped', async () => {
    mockCrops = [crop(plant('Kale'))];
    await render(<PlantsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Kale' }));
    expect(mockPush).toHaveBeenCalledWith('/plant/kale');
  });

  it('archives a plant after the user confirms removal', async () => {
    mockCrops = [crop(plant('Kale'))];
    // The menu positions itself from the trigger's measured box, which Jest never measures.
    jest.spyOn(View.prototype, 'measure').mockImplementation((cb: any) => cb(0, 0, 20, 20, 0, 0));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(
      <>
        <PlantsScreen />
        <PortalHost />
      </>,
    );
    await fireEvent.press(await screen.findByLabelText('Options for Kale'));
    await fireEvent.press(await screen.findByLabelText('Archive Kale'));
    const buttons = alert.mock.calls[0][2]!;
    buttons.find((b) => b.text === 'Archive')!.onPress!();
    expect(mockRemoveCrop).toHaveBeenCalledWith('c-kale');
  });

  it('opens the catalog from Add Plant', async () => {
    mockCrops = [crop(plant('Kale'))];
    await render(<PlantsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Plant' }));
    expect(mockPush).toHaveBeenCalledWith('/plants/catalog');
  });

  it('shows a welcoming empty state without loading anything', async () => {
    await render(<PlantsScreen />);
    expect(screen.getByText('Your garden is waiting to grow.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Plant' }));
    expect(mockPush).toHaveBeenCalledWith('/plants/catalog');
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
