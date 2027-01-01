import type { FarmForecast } from '../../src/services/weather/forecast';

/** Raw Open-Meteo response for 9 days (2 past, today, 6 ahead) starting 2026-12-01. */
export function rawForecast(overrides: Record<string, unknown> = {}) {
  const dates = Array.from({ length: 9 }, (_, i) => `2026-12-0${i + 1}`);
  const hours = dates.flatMap((d) =>
    Array.from({ length: 24 }, (_, h) => `${d}T${String(h).padStart(2, '0')}:00`),
  );
  return {
    timezone: 'America/Los_Angeles',
    current: {
      time: '2026-12-03T14:15',
      temperature_2m: 61.2,
      weather_code: 3,
      is_day: 1,
      wind_speed_10m: 5,
    },
    daily: {
      time: dates,
      temperature_2m_max: [60, 62, 64, 66, 65, 63, 67, 60, 62],
      temperature_2m_min: [45, 46, 47, 48, 47, 46, 45, 44, 45],
      precipitation_sum: dates.map(() => 0),
      precipitation_probability_max: dates.map(() => 0),
      weather_code: dates.map(() => 3),
    },
    hourly: {
      time: hours,
      precipitation: hours.map(() => 0),
      precipitation_probability: hours.map(() => 0),
    },
    ...overrides,
  };
}

/** 2026-12-03 14:15 in America/Los_Angeles, the time of the fixture's current reading. */
export const FORECAST_NOW = Date.parse('2026-12-03T22:15:00Z');

/** A parsed forecast where today is 2026-12-03 and `rain`/`high` override the daily values. */
export function forecast(
  opts: {
    highs?: number[];
    rain?: number[];
    /** Rain per hour for the hour(s) from 15:00 today, as [hourIndexFromNow, inches, chance]. */
    hourly?: [number, number, number][];
    currentTime?: string;
  } = {},
): FarmForecast {
  const raw = rawForecast();
  raw.current.time = opts.currentTime ?? raw.current.time;
  const days = raw.daily.time.map((date, i) => ({
    date,
    highF: opts.highs?.[i] ?? raw.daily.temperature_2m_max[i],
    lowF: 40,
    rainInches: opts.rain?.[i] ?? 0,
    rainChancePct: 0,
    weatherCode: 3,
  }));
  const start = raw.hourly.time.indexOf(`${raw.current.time.slice(0, 13)}:00`);
  const hours = raw.hourly.time.map((time) => ({ time, rainChancePct: 0, rainInches: 0 }));
  for (const [offset, rainInches, rainChancePct] of opts.hourly ?? []) {
    hours[start + offset] = { ...hours[start + offset], rainInches, rainChancePct };
  }
  return {
    timezone: raw.timezone,
    current: { time: raw.current.time, temperatureF: 61, weatherCode: 3, isDay: true, windMph: 5 },
    days,
    todayIndex: days.findIndex((d) => d.date === raw.current.time.slice(0, 10)),
    hours,
  };
}
