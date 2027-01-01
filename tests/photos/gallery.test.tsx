import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import PlantPhotosScreen from '../../app/(tabs)/plant/[slug]/photos';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { photosStorageKey } from '../../src/features/photos/store';
import { getPlantBySlug } from '../../src/repositories/plantRepository';
import { files } from './fakeFileSystem';

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: mockReplace, canGoBack: () => mockCanGoBack }),
  useLocalSearchParams: () => ({ slug: 'kale' }),
}));
jest.mock('../../src/features/auth', () => ({
  useAuth: () => ({ session: { user: { id: 'u1' } } }),
}));
jest.mock('expo-file-system', () => require('./fakeFileSystem').fakeFileSystem());
const mockPick = jest.fn();
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: (...a: unknown[]) => mockPick(...a),
}));
jest.mock('../../src/repositories/plantRepository', () => ({
  getPlantBySlug: jest.fn(async () => ({
    id: 'p1',
    name: 'Kale',
    slug: 'kale',
    description: null,
    image_url: null,
    created_at: '',
  })),
}));

async function seed(n: number) {
  const records = Array.from({ length: n }, (_, i) => {
    const file = `p1/photo${i}.jpg`;
    files.add(`file:///documents/plant-photos/u1/${file}`);
    return {
      id: `id${i}`,
      plantId: 'p1',
      file,
      addedAt: new Date(2026, 0, 1 + i).toISOString(), // higher i is newer, so listed first
      takenAt: null,
    };
  });
  await AsyncStorage.setItem(photosStorageKey('u1'), JSON.stringify(records));
}

beforeEach(async () => {
  jest.clearAllMocks();
  files.clear();
  mockCanGoBack = true;
  await AsyncStorage.clear();
});

describe('PlantPhotosScreen', () => {
  it('names the plant, goes back, and shows an empty state that adds photos', async () => {
    mockPick.mockResolvedValue({ canceled: true, assets: null });
    await render(<PlantPhotosScreen />);
    expect(await screen.findByText('No photos yet')).toBeTruthy();
    expect(screen.getByText('Kale photos')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Share plant' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Add photos' }));
    expect(mockPick).toHaveBeenCalledTimes(1);
    expect(screen.getByText('No photos yet')).toBeTruthy(); // cancel is a no-op
  });

  it('keeps the back control while the plant loads', async () => {
    let resolve: (plant: unknown) => void = () => {};
    (getPlantBySlug as jest.Mock).mockReturnValueOnce(new Promise((r) => (resolve = r)));
    await render(<PlantPhotosScreen />);
    expect(screen.getByText('Loading plant')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
    await act(async () => resolve(null));
  });
  it('keeps the back control when the plant fails to load', async () => {
    (getPlantBySlug as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    await render(<PlantPhotosScreen />);
    expect(await screen.findByText('Could not load this plant.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
  it('goes to the plant when there is nothing to go back to', async () => {
    mockCanGoBack = false;
    await render(<PlantPhotosScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
    expect(mockReplace).toHaveBeenCalledWith('/plant/kale');
  });

  it('adds picked photos to the grid and reports one that failed', async () => {
    files.add('file:///tmp/a.jpg');
    mockPick.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/a.jpg' }, { uri: 'file:///tmp/missing.jpg' }],
    });
    await render(<PlantPhotosScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add photos' }));
    expect(await screen.findByRole('button', { name: 'Photo 1 of 1' })).toBeTruthy();
    expect(screen.getByText('1 photo could not be added.')).toBeTruthy();
  });

  it('offers Settings when photo access is denied', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    mockPick.mockRejectedValue(new Error('Permission denied'));
    await render(<PlantPhotosScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add photos' }));
    await waitFor(() => expect(alert).toHaveBeenCalled());
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find((b) => b.text === 'Open Settings')?.onPress?.();
    expect(settings).toHaveBeenCalled();
  });

  it('renders one cell per photo', async () => {
    await seed(7);
    await render(<PlantPhotosScreen />);
    expect(await screen.findByRole('button', { name: 'Photo 1 of 7' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Photo \d+ of 7$/ })).toHaveLength(7);
  });

  it('shows a placeholder for a photo that cannot be read, without crashing', async () => {
    await seed(2);
    await render(<PlantPhotosScreen />);
    const cell = await screen.findByRole('button', { name: 'Photo 1 of 2' });
    await fireEvent(screen.getAllByTestId('photo-image')[0], 'error');
    expect(within(cell).getByTestId('photo-missing')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Photo \d+ of 2$/ })).toHaveLength(2);
  });

  describe('viewer', () => {
    async function open(n: number, index = 1) {
      await seed(n);
      await render(<PlantPhotosScreen />);
      await fireEvent.press(await screen.findByRole('button', { name: `Photo ${index} of ${n}` }));
    }

    it('opens at the tapped photo, shows a counter, and closes', async () => {
      await open(3, 2);
      expect(screen.getByText('2 of 3')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
      expect(screen.queryByText('2 of 3')).toBeNull();
    });

    it('changes the counter after a swipe', async () => {
      await open(3);
      await fireEvent(screen.getByTestId('photo-pager'), 'momentumScrollEnd', {
        nativeEvent: { contentOffset: { x: 2 * 750, y: 0 } },
      });
      expect(screen.getByText('3 of 3')).toBeTruthy();
    });

    it('keeps the photo when the delete confirmation is cancelled', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      await open(2);
      await fireEvent.press(screen.getByRole('button', { name: 'Delete photo' }));
      const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
      expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Delete']);
      expect(buttons[0].onPress).toBeUndefined();
      expect(screen.getByText('1 of 2')).toBeTruthy();
      expect(files.size).toBe(2);
    });

    it('deletes the file and record on confirm, then shows a neighbour, then closes when empty', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      await open(2);
      const confirm = async () => {
        await fireEvent.press(screen.getByRole('button', { name: 'Delete photo' }));
        const buttons = alert.mock.calls.at(-1)?.[2] as { text: string; onPress: () => void }[];
        await act(async () => buttons.find((b) => b.text === 'Delete')?.onPress());
      };
      await confirm();
      await waitFor(() => expect(screen.getByText('1 of 1')).toBeTruthy());
      expect(files.size).toBe(1);
      await confirm();
      await waitFor(() => expect(screen.queryByText('1 of 1')).toBeNull());
      expect(files.size).toBe(0);
      expect(await screen.findByText('No photos yet')).toBeTruthy();
    });
  });
});
