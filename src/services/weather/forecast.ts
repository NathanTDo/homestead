/**
 * Forecast by coordinates from Open-Meteo: the current temperature, 2 past days (recent
 * rain), today and 6 more days (the 7-day outlook), plus hourly rain. Temperatures are in °F and rain in inches.
 * Every date and time in the response is in the farm's own time zone (`timezone`), so "today"
 * comes from `current.time`, never from the device clock.
 */
import type { DailyForecast } from '@/features/weather/logic';
import { getJson } from './openMeteo';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export interface ForecastDay extends DailyForecast {
  /** Highest hourly chance of rain that day, 0 to 100. */
  rainChancePct: number;
  /** WMO weather code for the day, see describeWeatherCode. */
  weatherCode: number;
}

export interface ForecastHour {
  /** Local time, "YYYY-MM-DDTHH:00". */
  time: string;
  rainChancePct: number;
  rainInches: number;
}

export interface FarmForecast {
  /** The farm's IANA time zone, as resolved by Open-Meteo. */
  timezone: string;
  current: {
    /** Local time of the reading, "YYYY-MM-DDTHH:MM". */
    time: string;
    temperatureF: number;
    /** WMO weather code, see describeWeatherCode. */
    weatherCode: number;
    /** Daylight at the farm, for the night icons. */
    isDay: boolean;
    windMph: number;
  };
  /** Two past days, today, and six more days. */
  days: ForecastDay[];
  /** Index of the farm's local today in `days`. */
  todayIndex: number;
  hours: ForecastHour[];
}

const BAD_RESPONSE = 'Weather service returned an unexpected response';

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** An array of `length` numbers or nulls. Throws when the shape is wrong. */
function series(value: unknown, length: number): (number | null)[] {
  if (
    !Array.isArray(value) ||
    value.length !== length ||
    !value.every((n) => n === null || (typeof n === 'number' && Number.isFinite(n)))
  ) {
    throw new Error(BAD_RESPONSE);
  }
  return value as (number | null)[];
}

/** Checks the raw Open-Meteo response and maps it. Throws an Error on a malformed response. */
export function parseForecast(raw: unknown): FarmForecast {
  if (!isObject(raw) || !isObject(raw.current) || !isObject(raw.daily) || !isObject(raw.hourly)) {
    throw new Error(BAD_RESPONSE);
  }
  const { current, daily, hourly } = raw;
  const timezone = raw.timezone;
  const dates = daily.time;
  const hourTimes = hourly.time;
  if (
    typeof timezone !== 'string' ||
    typeof current.time !== 'string' ||
    typeof current.temperature_2m !== 'number' ||
    typeof current.weather_code !== 'number' ||
    typeof current.is_day !== 'number' ||
    typeof current.wind_speed_10m !== 'number' ||
    !Array.isArray(dates) ||
    !dates.every((d) => typeof d === 'string') ||
    !Array.isArray(hourTimes) ||
    !hourTimes.every((t) => typeof t === 'string')
  ) {
    throw new Error(BAD_RESPONSE);
  }
  const high = series(daily.temperature_2m_max, dates.length);
  const low = series(daily.temperature_2m_min, dates.length);
  const rain = series(daily.precipitation_sum, dates.length);
  const chance = series(daily.precipitation_probability_max, dates.length);
  const codes = series(daily.weather_code, dates.length);
  const hourRain = series(hourly.precipitation, hourTimes.length);
  const hourChance = series(hourly.precipitation_probability, hourTimes.length);
  const todayIndex = (dates as string[]).indexOf(current.time.slice(0, 10));
  if (todayIndex < 0) throw new Error(BAD_RESPONSE);
  const days = (dates as string[]).map((date, i) => {
    // Temperatures are needed to judge the weather; a missing rain value counts as none.
    if (high[i] === null || low[i] === null || codes[i] === null) throw new Error(BAD_RESPONSE);
    return {
      date,
      highF: high[i] as number,
      lowF: low[i] as number,
      rainInches: rain[i] ?? 0,
      rainChancePct: chance[i] ?? 0,
      weatherCode: codes[i] as number,
    };
  });
  return {
    timezone,
    current: {
      time: current.time,
      temperatureF: current.temperature_2m,
      weatherCode: current.weather_code,
      isDay: current.is_day === 1,
      windMph: current.wind_speed_10m,
    },
    days,
    todayIndex,
    hours: (hourTimes as string[]).map((time, i) => ({
      time,
      rainChancePct: hourChance[i] ?? 0,
      rainInches: hourRain[i] ?? 0,
    })),
  };
}

/** Checks a forecast read from storage with the same rules as a fresh response. Throws when it is bad. */
export function revalidateForecast(f: FarmForecast): FarmForecast {
  return parseForecast({
    timezone: f.timezone,
    current: {
      time: f.current.time,
      temperature_2m: f.current.temperatureF,
      weather_code: f.current.weatherCode,
      is_day: f.current.isDay ? 1 : 0,
      wind_speed_10m: f.current.windMph,
    },
    daily: {
      time: f.days.map((d) => d.date),
      temperature_2m_max: f.days.map((d) => d.highF),
      temperature_2m_min: f.days.map((d) => d.lowF),
      precipitation_sum: f.days.map((d) => d.rainInches),
      precipitation_probability_max: f.days.map((d) => d.rainChancePct),
      weather_code: f.days.map((d) => d.weatherCode),
    },
    hourly: {
      time: f.hours.map((h) => h.time),
      precipitation: f.hours.map((h) => h.rainInches),
      precipitation_probability: f.hours.map((h) => h.rainChancePct),
    },
  });
}

/**
 * The forecast at a point. `timezone` defaults to "auto", which resolves the zone from the
 * coordinates.
 */
export async function fetchFarmForecast(
  latitude: number,
  longitude: number,
  timezone = 'auto',
): Promise<FarmForecast> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code,is_day,wind_speed_10m',
    hourly: 'precipitation_probability,precipitation',
    daily:
      'precipitation_sum,precipitation_probability_max,temperature_2m_max,temperature_2m_min,weather_code',
    temperature_unit: 'fahrenheit',
    precipitation_unit: 'inch',
    wind_speed_unit: 'mph',
    past_days: '2',
    forecast_days: '7',
    timezone,
  });
  return parseForecast(await getJson<unknown>(`${FORECAST_URL}?${params.toString()}`));
}
