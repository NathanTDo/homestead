import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { OFFLINE_MESSAGE } from '../../src/components/common';
import HomeScreen from '../../app/(tabs)/index';
import * as plantRepository from '../../src/repositories/plantRepository';
import * as openMeteo from '../../src/services/weather/openMeteo';
import type { FarmCrop, Plant } from '../../src/types';

let mockLocation: string | null = '94103';
let mockCrops: FarmCrop[] = [];
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { name: 'Test Farm', location: mockLocation }, crops: mockCrops }),
}));
jest.mock('../../src/repositories/plantRepository', () => ({ searchPlants: jest.fn() }));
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
const CATALOG = ['Garlic', 'Kale', 'Kohlrabi', 'Bok Choy', 'Peas'].map(plant);
const crop = (p: Plant) => ({ id: `crop-${p.id}`, plant_id: p.id, status: 'planned' }) as FarmCrop;

beforeEach(() => {
  jest.clearAllMocks();
  mockLocation = '94103';
  mockCrops = [];
  (plantRepository.searchPlants as jest.Mock).mockResolvedValue(CATALOG);
  (openMeteo.geocodeLocation as jest.Mock).mockResolvedValue({
    name: 'San Francisco',
    latitude: 1,
    longitude: 2,
  });
  (openMeteo.fetchCurrentWeather as jest.Mock).mockResolvedValue({
    temperatureF: 61.6,
    weatherCode: 61,
    highF: 66.2,
    lowF: 49.4,
  });
});

describe('HomeScreen weather widget', () => {
  it('shows the place, current temperature, condition, high and low', async () => {
    await render(<HomeScreen />);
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
    await render(<HomeScreen />);
    expect(screen.getByLabelText('Loading weather')).toBeTruthy();
  });
  it('says so when the farm has no location, without calling the weather service', async () => {
    mockLocation = null;
    await render(<HomeScreen />);
    expect(screen.getByText('No farm location set')).toBeTruthy();
    expect(openMeteo.geocodeLocation).not.toHaveBeenCalled();
  });
  it('says so when the location cannot be found', async () => {
    (openMeteo.geocodeLocation as jest.Mock).mockResolvedValue(null);
    await render(<HomeScreen />);
    expect(await screen.findByText('Could not find "94103"')).toBeTruthy();
  });
  it('shows an offline message with a retry when the request fails', async () => {
    (openMeteo.fetchCurrentWeather as jest.Mock).mockRejectedValue(
      new Error('Network request failed'),
    );
    await render(<HomeScreen />);
    expect(await screen.findByText(OFFLINE_MESSAGE)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});

describe('HomeScreen plant overview', () => {
  it('shows the weather widget above the plants section', async () => {
    mockCrops = [crop(CATALOG[0])];
    await render(<HomeScreen />);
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
    await render(<HomeScreen />);
    for (const name of ['Garlic', 'Kale', 'Kohlrabi']) {
      expect(await screen.findByRole('button', { name: name })).toBeTruthy();
      expect(screen.getByRole('progressbar', { name: `${name} milestone progress` })).toBeTruthy();
    }
    expect(screen.queryByRole('button', { name: 'Bok Choy' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Peas' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Show more (2)' })).toBeTruthy();
  });
  it('shows every plant after Show more, and goes back with Show less', async () => {
    mockCrops = CATALOG.map(crop);
    await render(<HomeScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Show more (2)' }));
    expect(screen.getByRole('button', { name: 'Bok Choy' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Peas' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.queryByRole('button', { name: 'Peas' })).toBeNull();
  });
  it('separates the plant rows with a line, but not above the first one', async () => {
    mockCrops = CATALOG.slice(0, 3).map(crop);
    await render(<HomeScreen />);
    const border = async (name: string) =>
      StyleSheet.flatten((await screen.findByRole('button', { name })).props.style).borderTopWidth;
    expect(await border('Garlic')).toBeUndefined();
    expect(await border('Kale')).toBeGreaterThan(0);
    expect(await border('Kohlrabi')).toBeGreaterThan(0);
  });
  it('has no Show more button for three plants or fewer', async () => {
    mockCrops = CATALOG.slice(0, 3).map(crop);
    await render(<HomeScreen />);
    await screen.findByRole('button', { name: 'Kohlrabi' });
    expect(screen.queryByText(/Show more/)).toBeNull();
  });
  it('opens the Plants tab from View all and a plant from its row', async () => {
    mockCrops = [crop(CATALOG[1])];
    await render(<HomeScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Kale' }));
    expect(mockPush).toHaveBeenCalledWith('/plants/kale');
    await fireEvent.press(screen.getByRole('button', { name: 'View all' }));
    expect(mockPush).toHaveBeenCalledWith('/plants');
  });
  it('invites the user to add plants when the farm has none', async () => {
    await render(<HomeScreen />);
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
    await render(<HomeScreen />);
    expect(screen.getByText('Loading your plants')).toBeTruthy();
    await act(async () => fail(new Error('Network request failed')));
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Garlic' })).toBeTruthy();
  });
});
