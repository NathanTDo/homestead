import { fetchFarmForecast, parseForecast } from '../../src/services/weather/forecast';
import { searchPlaces } from '../../src/services/weather/openMeteo';
import { rawForecast } from './fixtures';

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});
const respond = (body: unknown, ok = true, status = 200) =>
  fetchMock.mockResolvedValueOnce({ ok, status, json: async () => body });

describe('fetchFarmForecast', () => {
  it('asks for the documented fields, units and days, with timezone auto by default', async () => {
    respond(rawForecast());
    await fetchFarmForecast(38.58, -121.49);
    const p = new URL(fetchMock.mock.calls[0][0]).searchParams;
    expect(p.get('latitude')).toBe('38.58');
    expect(p.get('current')).toBe('temperature_2m,weather_code,is_day,wind_speed_10m');
    expect(p.get('hourly')).toBe('precipitation_probability,precipitation');
    expect(p.get('daily')).toBe(
      'precipitation_sum,precipitation_probability_max,temperature_2m_max,temperature_2m_min,weather_code',
    );
    expect(p.get('wind_speed_unit')).toBe('mph');
    expect(p.get('temperature_unit')).toBe('fahrenheit');
    expect(p.get('precipitation_unit')).toBe('inch');
    expect(p.get('past_days')).toBe('2');
    expect(p.get('forecast_days')).toBe('7');
    expect(p.get('timezone')).toBe('auto');
  });

  it('sends a stored time zone', async () => {
    respond(rawForecast());
    await fetchFarmForecast(1, 2, 'Pacific/Auckland');
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get('timezone')).toBe(
      'Pacific/Auckland',
    );
  });

  it('throws on a non-2xx response', async () => {
    respond({}, false, 503);
    await expect(fetchFarmForecast(1, 2)).rejects.toThrow('503');
  });

  it('aborts after 10 seconds as a timeout', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) =>
          init.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
          ),
        ),
    );
    const result = expect(fetchFarmForecast(1, 2)).rejects.toThrow('timed out');
    await jest.advanceTimersByTimeAsync(10000);
    await result;
    jest.useRealTimers();
  });
});

describe('parseForecast', () => {
  it('maps the response and finds today from current.time in the farm time zone', () => {
    const f = parseForecast(rawForecast());
    expect(f.timezone).toBe('America/Los_Angeles');
    expect(f.days).toHaveLength(9);
    expect(f.todayIndex).toBe(2);
    expect(f.days[2]).toEqual({
      date: '2026-12-03',
      highF: 64,
      lowF: 47,
      rainInches: 0,
      rainChancePct: 0,
      weatherCode: 3,
    });
    expect(f.current).toEqual({
      time: '2026-12-03T14:15',
      temperatureF: 61.2,
      weatherCode: 3,
      isDay: true,
      windMph: 5,
    });
    expect(f.hours).toHaveLength(216);
  });

  it('treats missing rain values as none', () => {
    const raw = rawForecast();
    raw.daily.precipitation_sum[1] = null as never;
    raw.daily.precipitation_probability_max[1] = null as never;
    expect(parseForecast(raw).days[1]).toMatchObject({ rainInches: 0, rainChancePct: 0 });
  });

  it.each([
    ['not an object', null],
    ['no current', rawForecast({ current: undefined })],
    ['no timezone', rawForecast({ timezone: undefined })],
    [
      'today missing from daily',
      rawForecast({ current: { time: '2027-01-01T10:00', temperature_2m: 1, weather_code: 0 } }),
    ],
    [
      'array length mismatch',
      rawForecast({ daily: { ...rawForecast().daily, precipitation_sum: [0] } }),
    ],
    [
      'non-numeric value',
      rawForecast({ daily: { ...rawForecast().daily, temperature_2m_max: ['a', 1, 2, 3, 4] } }),
    ],
    [
      'null temperature',
      rawForecast({ daily: { ...rawForecast().daily, temperature_2m_max: [null, 1, 2, 3, 4] } }),
    ],
  ])('rejects a malformed response: %s', (_name, raw) => {
    expect(() => parseForecast(raw)).toThrow('unexpected response');
  });
});

describe('searchPlaces', () => {
  const result = {
    name: 'Sacramento',
    latitude: 38.58,
    longitude: -121.49,
    admin1: 'California',
    country: 'United States',
    country_code: 'US',
    postcodes: ['95814'],
    timezone: 'America/Los_Angeles',
  };

  it('returns structured results for a city, using the whole text', async () => {
    respond({ results: [result, { name: 'bad' }] });
    const places = await searchPlaces(' Sacramento, CA ');
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get('name')).toBe('Sacramento, CA');
    expect(places).toEqual([
      {
        name: 'Sacramento',
        region: 'California',
        country: 'United States',
        countryCode: 'US',
        postcodes: ['95814'],
        latitude: 38.58,
        longitude: -121.49,
        timezone: 'America/Los_Angeles',
      },
    ]);
  });

  it('searches a US zip with the US filter and returns several matches', async () => {
    respond({ results: [result, { ...result, name: 'West Sacramento' }] });
    const places = await searchPlaces('95814-1234');
    const p = new URL(fetchMock.mock.calls[0][0]).searchParams;
    expect(p.get('name')).toBe('95814');
    expect(p.get('countryCode')).toBe('US');
    expect(places).toHaveLength(2);
  });

  it('returns an empty list for short text (no network) or no matches', async () => {
    expect(await searchPlaces(' a ')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    respond({});
    expect(await searchPlaces('zzzzzz')).toEqual([]);
  });

  it('throws when the service fails', async () => {
    respond({}, false, 500);
    await expect(searchPlaces('Portland')).rejects.toThrow('500');
  });
});
