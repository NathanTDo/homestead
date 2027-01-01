import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useFarmWeather } from '../../src/features/weather';
import { rawForecast } from './fixtures';

const fetchMock = jest.fn();
const respond = (body: unknown) =>
  fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => body });
const farm = (over = {}) => ({
  latitude: 38.58,
  longitude: -121.49,
  location: 'Sacramento',
  ...over,
});

beforeEach(async () => {
  await AsyncStorage.clear();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

it('loads by the saved coordinates without geocoding', async () => {
  respond(rawForecast());
  const { result } = await renderHook(() => useFarmWeather(farm()));
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.data?.stale).toBe(false);
  expect(result.current.data?.forecast.timezone).toBe('America/Los_Angeles');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][0]).toContain('api.open-meteo.com');
});

it('geocodes a farm that only has a location text', async () => {
  respond({ results: [{ name: 'Portland', latitude: 45.5, longitude: -122.6 }] });
  respond(rawForecast());
  const { result } = await renderHook(() =>
    useFarmWeather(farm({ latitude: null, longitude: null, location: 'Portland' })),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.data?.forecast.days).toHaveLength(9);
  expect(fetchMock.mock.calls[0][0]).toContain('geocoding-api');
});

it('geocodes the text when the database has no coordinate columns yet', async () => {
  respond({ results: [{ name: 'Portland', latitude: 45.5, longitude: -122.6 }] });
  respond(rawForecast());
  // Before the structured-location migration, `select('*')` returns no latitude or longitude.
  const legacy = { location: 'Portland' } as Parameters<typeof useFarmWeather>[0];
  const { result } = await renderHook(() => useFarmWeather(legacy));
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toBe(false);
  expect(result.current.data?.forecast.days).toHaveLength(9);
});

it('returns null without calling the network when the farm has no location', async () => {
  const { result } = await renderHook(() =>
    useFarmWeather(farm({ latitude: null, longitude: null, location: null })),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.data).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

it('reports an offline error when there is no cache, without throwing', async () => {
  fetchMock.mockRejectedValueOnce(new Error('Network request failed'));
  const { result } = await renderHook(() => useFarmWeather(farm()));
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current).toMatchObject({ error: true, offline: true, data: null });
});
