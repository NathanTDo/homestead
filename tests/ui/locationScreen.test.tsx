import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Linking } from 'react-native';
import LocationScreen from '../../app/(tabs)/location';

const mockBack = jest.fn();
const mockSave = jest.fn();
let mockFarm: Record<string, unknown> = {};

jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack, push: jest.fn() }) }));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: mockFarm, setLocationDetails: mockSave }),
}));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const L = Location as jest.Mocked<typeof Location>;
const fetchMock = jest.fn();
const perm = (status: string, canAskAgain = true) =>
  ({ status, granted: status === 'granted', canAskAgain, expires: 'never' }) as never;
const found = (...results: object[]) =>
  fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ results }) });
const SACRAMENTO = {
  name: 'Sacramento',
  admin1: 'California',
  country: 'United States',
  latitude: 38.58,
  longitude: -121.49,
};
const PORTLAND_OR = {
  name: 'Portland',
  admin1: 'Oregon',
  country: 'United States',
  latitude: 45.52,
  longitude: -122.68,
};
const PORTLAND_ME = {
  name: 'Portland',
  admin1: 'Maine',
  country: 'United States',
  latitude: 43.66,
  longitude: -70.26,
};

beforeEach(() => {
  jest.clearAllMocks();
  for (const fn of [
    fetchMock,
    mockSave,
    ...Object.values(L).filter((f) => jest.isMockFunction(f)),
  ]) {
    (fn as jest.Mock).mockReset();
  }
  mockFarm = { location: 'Portland, OR', location_source: 'search' };
  mockSave.mockResolvedValue(undefined);
  global.fetch = fetchMock as unknown as typeof fetch;
  // Like the system: the permission is "granted" once the prompt was accepted.
  let granted = false;
  L.getForegroundPermissionsAsync.mockImplementation(async () =>
    perm(granted ? 'granted' : 'undetermined'),
  );
  L.requestForegroundPermissionsAsync.mockImplementation(async () => {
    granted = true;
    return perm('granted');
  });
  L.hasServicesEnabledAsync.mockResolvedValue(true);
  L.getCurrentPositionAsync.mockResolvedValue({
    coords: { latitude: 38.58, longitude: -121.49 },
  } as never);
  L.reverseGeocodeAsync.mockResolvedValue([
    { city: 'Sacramento', region: 'CA', postalCode: '95814', country: 'United States' },
  ] as never);
});

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const startDevice = async () => {
  await render(<LocationScreen />);
  await press('Use my current location');
};
const continueToConfirm = async () => {
  await startDevice();
  await press('Continue');
  await screen.findByText("Is this your farm's location?");
};
const search = async (text: string) => {
  await fireEvent.changeText(screen.getByLabelText('Zip code or city'), text);
  await press('Search');
};

describe('LocationScreen current location', () => {
  it('shows the saved location, its source, and that weather uses it', async () => {
    await render(<LocationScreen />);
    expect(screen.getByText('Portland, OR')).toBeTruthy();
    expect(screen.getByText('Source: Place search')).toBeTruthy();
    expect(screen.getByText('Weather uses this location.')).toBeTruthy();
  });

  it('says so when no location is set', async () => {
    mockFarm = { location: null, location_source: null };
    await render(<LocationScreen />);
    expect(screen.getByText('Not set')).toBeTruthy();
  });

  it('goes back from the back button', async () => {
    await render(<LocationScreen />);
    await press('Back');
    expect(mockBack).toHaveBeenCalled();
  });
});

describe('LocationScreen device location', () => {
  it('explains first and does not prompt until Continue', async () => {
    await startDevice();
    expect(screen.getByText(/only while the app is open/)).toBeTruthy();
    expect(screen.getByText(/approximate/)).toBeTruthy();
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(L.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('cancelling the explanation never prompts', async () => {
    await startDevice();
    await press('Cancel');
    expect(screen.getByRole('button', { name: 'Use my current location' })).toBeTruthy();
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('asks a confirmation after a granted permission, and saves only on confirm', async () => {
    await continueToConfirm();
    expect(L.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(L.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 3 });
    expect(screen.getByText('Sacramento, CA')).toBeTruthy();
    expect(screen.getByText(/may not be at your farm/)).toBeTruthy();
    expect(mockSave).not.toHaveBeenCalled();

    await press('Save as farm location');
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockSave).toHaveBeenCalledWith({
      latitude: 38.58,
      longitude: -121.49,
      city: 'Sacramento',
      region: 'CA',
      postalCode: '95814',
      country: 'United States',
      source: 'device',
    });
  });

  it('cancel on the confirm card saves nothing and returns to the options', async () => {
    await continueToConfirm();
    await press('Cancel');
    expect(mockSave).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Use my current location' })).toBeTruthy();
  });

  it('shows a message and lets the user try again when permission is denied', async () => {
    L.requestForegroundPermissionsAsync.mockResolvedValue(perm('denied'));
    await startDevice();
    await press('Continue');
    expect(await screen.findByText(/permission was not given/)).toBeTruthy();
    expect(L.getCurrentPositionAsync).not.toHaveBeenCalled();
    expect(mockSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('never prompts when blocked, and offers Open Settings', async () => {
    L.getForegroundPermissionsAsync.mockResolvedValue(perm('denied', false));
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await startDevice();
    expect(await screen.findByText(/turned off for Homestead/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    await press('Open Settings');
    expect(openSettings).toHaveBeenCalled();
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('treats a prompt that turns out blocked as blocked', async () => {
    L.getForegroundPermissionsAsync
      .mockResolvedValueOnce(perm('undetermined'))
      .mockResolvedValue(perm('denied', false));
    await startDevice();
    await press('Continue');
    expect(await screen.findByRole('button', { name: 'Open Settings' })).toBeTruthy();
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('says so when location services are off', async () => {
    L.getForegroundPermissionsAsync.mockResolvedValue(perm('granted'));
    L.hasServicesEnabledAsync.mockResolvedValue(false);
    await startDevice();
    await press('Continue');
    expect(await screen.findByText(/Location services are turned off/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open Settings' })).toBeTruthy();
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('says so when the position cannot be read', async () => {
    L.getCurrentPositionAsync.mockRejectedValue(new Error('timeout'));
    await startDevice();
    await press('Continue');
    expect(
      await screen.findByText(
        'Could not find your location. Try again, or search for a place below.',
      ),
    ).toBeTruthy();
  });

  it('still offers a place when the reverse geocode fails, by its coordinates', async () => {
    L.reverseGeocodeAsync.mockRejectedValue(new Error('no network'));
    await continueToConfirm();
    expect(screen.getByText('38.58, -121.49')).toBeTruthy();
  });

  it('keeps the typed search available after a failure', async () => {
    L.requestForegroundPermissionsAsync.mockResolvedValue(perm('denied'));
    await startDevice();
    await press('Continue');
    await screen.findByText(/permission was not given/);
    expect(screen.getByLabelText('Zip code or city')).toBeTruthy();
  });
});

describe('LocationScreen search', () => {
  it('finds a zip code, asks for confirmation, and saves it as a zip location', async () => {
    found(SACRAMENTO);
    await render(<LocationScreen />);
    await search('95814');
    expect(fetchMock.mock.calls[0][0]).toContain('name=95814');
    expect(fetchMock.mock.calls[0][0]).toContain('countryCode=US');
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Sacramento, California, United States' }),
    );
    expect(screen.getByText('Sacramento, California')).toBeTruthy();
    // A searched place is not a device location, so no device warning.
    expect(screen.queryByText(/may not be at your farm/)).toBeNull();
    expect(mockSave).not.toHaveBeenCalled();

    await press('Save as farm location');
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockSave).toHaveBeenCalledWith({
      latitude: 38.58,
      longitude: -121.49,
      city: 'Sacramento',
      region: 'California',
      postalCode: '95814',
      country: 'United States',
      source: 'zip',
    });
  });

  it('searches from the keyboard search key', async () => {
    found(SACRAMENTO);
    await render(<LocationScreen />);
    const field = screen.getByLabelText('Zip code or city');
    expect(field.props.returnKeyType).toBe('search');
    await fireEvent.changeText(field, 'Sacramento');
    await fireEvent(field, 'submitEditing');
    expect(await screen.findByText('California, United States')).toBeTruthy();
  });

  it('lists several results for a city and saves the one the user picks', async () => {
    found(PORTLAND_OR, PORTLAND_ME);
    await render(<LocationScreen />);
    await search('Portland');
    expect(await screen.findByText('Oregon, United States')).toBeTruthy();
    expect(screen.getByText('Maine, United States')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Portland, Maine, United States' }));
    await press('Save as farm location');
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockSave).toHaveBeenCalledWith(
      expect.objectContaining({
        latitude: 43.66,
        region: 'Maine',
        postalCode: null,
        source: 'search',
      }),
    );
  });

  it('saves the confirmed place, not the device position, when the farm is elsewhere', async () => {
    found(PORTLAND_OR);
    await continueToConfirm();
    expect(screen.getByText('Sacramento, CA')).toBeTruthy();
    await press('Cancel');
    await search('Portland, OR');
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Portland, Oregon, United States' }),
    );
    await press('Save as farm location');
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave.mock.calls[0][0]).toMatchObject({
      latitude: 45.52,
      longitude: -122.68,
      source: 'search',
    });
  });

  it('cancel on a searched place saves nothing', async () => {
    found(SACRAMENTO);
    await render(<LocationScreen />);
    await search('Sacramento');
    await fireEvent.press(await screen.findByRole('button', { name: /^Sacramento/ }));
    await press('Cancel');
    expect(mockSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Zip code or city')).toBeTruthy();
  });

  it('says so when nothing matches', async () => {
    found();
    await render(<LocationScreen />);
    await search('Nowheresville');
    expect(await screen.findByText(/No places found/)).toBeTruthy();
  });

  it('asks for more when the search is too short, without calling the network', async () => {
    await render(<LocationScreen />);
    await search('9');
    expect(await screen.findByText('Enter a zip code or a city name.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows an error when the search fails', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Network request failed'));
    await render(<LocationScreen />);
    await search('Sacramento');
    expect(await screen.findByText(/Could not search right now/)).toBeTruthy();
  });

  it('keeps the confirm card and shows an error when saving fails', async () => {
    mockSave.mockRejectedValue(new Error('farm_not_found'));
    found(SACRAMENTO);
    await render(<LocationScreen />);
    await search('Sacramento');
    await fireEvent.press(await screen.findByRole('button', { name: /^Sacramento/ }));
    await press('Save as farm location');
    expect(await screen.findByText('Only the farm owner can change the location.')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('does not fail when a search finishes after the screen is gone', async () => {
    let finish!: (value: unknown) => void;
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    const view = await render(<LocationScreen />);
    await fireEvent.changeText(screen.getByLabelText('Zip code or city'), 'Sacramento');
    // Not awaited: the press only settles when the search does.
    void fireEvent.press(screen.getByRole('button', { name: 'Search' }));
    await view.unmount();
    finish({ ok: true, status: 200, json: async () => ({ results: [SACRAMENTO] }) });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockSave).not.toHaveBeenCalled();
  });
});
