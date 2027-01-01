import * as Location from 'expo-location';
import { Linking } from 'react-native';
import {
  describeLocation,
  fromDevice,
  fromPlace,
  getDeviceLocation,
  getPermissionState,
  openLocationSettings,
  requestPermission,
  toPermissionState,
} from '../../src/features/location';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));
const L = Location as jest.Mocked<typeof Location>;
const perm = (status: string, canAskAgain = true) =>
  ({ status, granted: status === 'granted', canAskAgain, expires: 'never' }) as never;

beforeEach(() => jest.resetAllMocks());

describe('permission state', () => {
  it('maps the responses', () => {
    expect(toPermissionState(perm('granted'))).toBe('granted');
    expect(toPermissionState(perm('undetermined'))).toBe('undetermined');
    expect(toPermissionState(perm('denied', true))).toBe('denied');
    expect(toPermissionState(perm('denied', false))).toBe('blocked');
  });

  it('reads the state without prompting', async () => {
    L.getForegroundPermissionsAsync.mockResolvedValue(perm('undetermined'));
    expect(await getPermissionState()).toBe('undetermined');
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('requests on demand', async () => {
    L.getForegroundPermissionsAsync.mockResolvedValue(perm('undetermined'));
    L.requestForegroundPermissionsAsync.mockResolvedValue(perm('granted'));
    expect(await requestPermission()).toBe('granted');
  });

  it('never prompts again when the system will not ask', async () => {
    L.getForegroundPermissionsAsync.mockResolvedValue(perm('denied', false));
    expect(await requestPermission()).toBe('blocked');
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('opens the app settings', async () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await openLocationSettings();
    expect(open).toHaveBeenCalled();
  });
});

describe('getDeviceLocation', () => {
  const coords = { latitude: 38.58, longitude: -121.49 } as never;
  const granted = () => L.getForegroundPermissionsAsync.mockResolvedValue(perm('granted'));

  it('reads a balanced-accuracy position and reverse geocodes it', async () => {
    granted();
    L.hasServicesEnabledAsync.mockResolvedValue(true);
    L.getCurrentPositionAsync.mockResolvedValue({ coords } as never);
    L.reverseGeocodeAsync.mockResolvedValue([
      { city: 'Sacramento', region: 'CA', postalCode: '95814', country: 'United States' },
    ] as never);
    expect(await getDeviceLocation()).toEqual({
      latitude: 38.58,
      longitude: -121.49,
      city: 'Sacramento',
      region: 'CA',
      postalCode: '95814',
      country: 'United States',
      source: 'device',
    });
    expect(L.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 3 });
  });

  it('still returns the coordinates when reverse geocoding fails', async () => {
    granted();
    L.hasServicesEnabledAsync.mockResolvedValue(true);
    L.getCurrentPositionAsync.mockResolvedValue({ coords } as never);
    L.reverseGeocodeAsync.mockRejectedValue(new Error('no network'));
    const loc = await getDeviceLocation();
    expect(loc).toMatchObject({ latitude: 38.58, city: null, source: 'device' });
    expect(describeLocation(loc)).toBe('38.58, -121.49');
  });

  it('fails without permission, without prompting', async () => {
    L.getForegroundPermissionsAsync.mockResolvedValue(perm('denied'));
    await expect(getDeviceLocation()).rejects.toThrow('location_permission_denied');
    expect(L.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('fails when location services are off', async () => {
    granted();
    L.hasServicesEnabledAsync.mockResolvedValue(false);
    await expect(getDeviceLocation()).rejects.toThrow('location_services_disabled');
  });

  it('fails as unavailable when the position cannot be read or takes too long', async () => {
    granted();
    L.hasServicesEnabledAsync.mockResolvedValue(true);
    L.getCurrentPositionAsync.mockRejectedValue(new Error('boom'));
    await expect(getDeviceLocation()).rejects.toThrow('location_unavailable');
    jest.useFakeTimers();
    L.getCurrentPositionAsync.mockReturnValue(new Promise(() => {}));
    const result = expect(getDeviceLocation()).rejects.toThrow('location_unavailable');
    await jest.advanceTimersByTimeAsync(15000);
    await result;
    jest.useRealTimers();
  });
});

describe('location mapping', () => {
  it('falls back to the subregion when the address has no city', () => {
    expect(
      fromDevice({ latitude: 1, longitude: 2 }, { city: null, subregion: ' Yolo County ' }).city,
    ).toBe('Yolo County');
  });

  const place = {
    name: 'Sacramento',
    region: 'California',
    country: 'United States',
    countryCode: 'US',
    postcodes: ['95814', '95815'],
    latitude: 38.58,
    longitude: -121.49,
    timezone: 'America/Los_Angeles',
  };

  it('keeps the typed zip for a zip search', () => {
    expect(fromPlace(place, ' 95814-1234 ')).toMatchObject({ postalCode: '95814', source: 'zip' });
  });

  it('does not guess a postal code for a name search', () => {
    expect(fromPlace(place, 'Sacramento')).toMatchObject({ postalCode: null, source: 'search' });
  });

  it('describes a location', () => {
    expect(describeLocation(fromPlace(place, 'Sacramento'))).toBe('Sacramento, California');
  });
});
