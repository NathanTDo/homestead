import AsyncStorage from '@react-native-async-storage/async-storage';
import { FRESH_MS, getFarmForecast, MAX_STALE_MS } from '../../src/features/weather/cache';
import { rawForecast } from './fixtures';

const fetchMock = jest.fn();
const ok = () => ({ ok: true, status: 200, json: async () => rawForecast() });
const NOW = 1_800_000_000_000;

beforeEach(async () => {
  await AsyncStorage.clear();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

it('fetches, caches, then serves the cache while fresh', async () => {
  fetchMock.mockResolvedValue(ok());
  const first = await getFarmForecast(38.581, -121.491, { now: NOW });
  expect(first.stale).toBe(false);
  // Same rounded point, 29 minutes later: no new request.
  const second = await getFarmForecast(38.584, -121.494, { now: NOW + FRESH_MS - 60_000 });
  expect(second).toMatchObject({ stale: false, fetchedAt: NOW });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('refetches once the cache is no longer fresh', async () => {
  fetchMock.mockResolvedValue(ok());
  await getFarmForecast(1, 2, { now: NOW });
  const again = await getFarmForecast(1, 2, { now: NOW + FRESH_MS });
  expect(again.fetchedAt).toBe(NOW + FRESH_MS);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('uses a separate entry for a point more than ~1 km away', async () => {
  fetchMock.mockResolvedValue(ok());
  await getFarmForecast(1, 2, { now: NOW });
  await getFarmForecast(1.05, 2, { now: NOW });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('serves the old forecast as stale when the network fails', async () => {
  fetchMock.mockResolvedValueOnce(ok());
  await getFarmForecast(1, 2, { now: NOW });
  fetchMock.mockRejectedValueOnce(new Error('Network request failed'));
  const result = await getFarmForecast(1, 2, { now: NOW + FRESH_MS + 1 });
  expect(result).toMatchObject({ stale: true, fetchedAt: NOW });
});

it('throws when the network fails and the cache is missing or too old', async () => {
  fetchMock.mockRejectedValue(new Error('Network request failed'));
  await expect(getFarmForecast(1, 2, { now: NOW })).rejects.toThrow('Network');
  fetchMock.mockResolvedValueOnce(ok());
  await getFarmForecast(3, 4, { now: NOW });
  await expect(getFarmForecast(3, 4, { now: NOW + MAX_STALE_MS })).rejects.toThrow('Network');
});

it('does not cache a malformed response', async () => {
  fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({}) });
  await expect(getFarmForecast(1, 2, { now: NOW })).rejects.toThrow('unexpected');
  expect(await AsyncStorage.getAllKeys()).toHaveLength(0);
});

it('shares one request between concurrent calls', async () => {
  fetchMock.mockResolvedValue(ok());
  await Promise.all([getFarmForecast(1, 2), getFarmForecast(1, 2), getFarmForecast(1, 2)]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('ignores a corrupt cache entry', async () => {
  await AsyncStorage.setItem('homestead.weather.v1.1.00,2.00', '{not json');
  fetchMock.mockResolvedValue(ok());
  expect((await getFarmForecast(1, 2, { now: NOW })).stale).toBe(false);
});

it.each([
  ['a truncated forecast', { days: [] }],
  ['an older shape', { temperature: 60 }],
  ['a missing forecast', undefined],
])('ignores a cached entry with %s', async (_name, forecast) => {
  await AsyncStorage.setItem(
    'homestead.weather.v1.1.00,2.00',
    JSON.stringify({ fetchedAt: NOW - 60_000, forecast }),
  );
  fetchMock.mockResolvedValue(ok());
  const result = await getFarmForecast(1, 2, { now: NOW });
  expect(result).toMatchObject({ stale: false, fetchedAt: NOW });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('does not serve a corrupt entry as stale when the network fails', async () => {
  await AsyncStorage.setItem(
    'homestead.weather.v1.1.00,2.00',
    JSON.stringify({ fetchedAt: NOW - FRESH_MS - 1, forecast: { days: [] } }),
  );
  fetchMock.mockRejectedValue(new Error('Network request failed'));
  await expect(getFarmForecast(1, 2, { now: NOW })).rejects.toThrow('Network');
});

it('serves a valid cached entry that went through the same validation', async () => {
  fetchMock.mockResolvedValueOnce(ok());
  const first = await getFarmForecast(1, 2, { now: NOW });
  const second = await getFarmForecast(1, 2, { now: NOW + 60_000 });
  expect(second.forecast).toEqual(first.forecast);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
