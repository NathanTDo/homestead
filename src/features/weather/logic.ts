import type { FarmForecast } from '@/services/weather/forecast';
import type { PlantWateringGuideline, WeatherCondition } from '@/types';

export interface DailyForecast {
  date: string;
  highF: number;
  lowF: number;
  rainInches: number;
}

export interface ForecastSummary {
  condition: WeatherCondition;
  /** Average of the daily highs, rounded. */
  averageHighF: number;
  today: DailyForecast;
  /** Rain is expected today or tomorrow. */
  rainExpected: boolean;
  rainInches: number;
}

/** Average high at or above this is warm weather. Matches the bands used in the seed data. */
export const WARM_FROM_F = 75;
/** Average high at or above this (and below warm) is mild weather. Below it is cool. */
export const MILD_FROM_F = 60;
/** Rain over today and tomorrow at or above this much is enough to skip a watering. */
export const RAIN_SKIP_INCHES = 0.25;

export function classifyWeather(averageHighF: number): WeatherCondition {
  if (averageHighF >= WARM_FROM_F) return 'warm';
  if (averageHighF >= MILD_FROM_F) return 'mild';
  return 'cool';
}

/** Reduces a short forecast (today first) to a weather condition and a rain flag. */
export function summarizeForecast(days: readonly DailyForecast[]): ForecastSummary | null {
  if (days.length === 0) return null;
  const average = days.reduce((sum, d) => sum + d.highF, 0) / days.length;
  const rainInches = days.slice(0, 2).reduce((sum, d) => sum + d.rainInches, 0);
  return {
    condition: classifyWeather(average),
    averageHighF: Math.round(average),
    today: days[0],
    rainExpected: rainInches >= RAIN_SKIP_INCHES,
    rainInches: Math.round(rainInches * 100) / 100,
  };
}

export interface WateringReminder {
  plantId: string;
  plantName: string;
  /** "Every 1–2 days" or "Every 3 days". */
  frequency: string;
  notes: string | null;
}

export function formatInterval(min: number, max: number): string {
  if (min === max) return min === 1 ? 'Every day' : `Every ${min} days`;
  return `Every ${min}–${max} days`;
}

/** One reminder per plant that has a guideline for the current weather, in the given order. */
export function buildReminders(
  plants: readonly { id: string; name: string }[],
  guidelines: readonly PlantWateringGuideline[],
  condition: WeatherCondition,
): WateringReminder[] {
  return plants.flatMap((plant) => {
    const g = guidelines.find((x) => x.plant_id === plant.id && x.weather === condition);
    return g
      ? [
          {
            plantId: plant.id,
            plantName: plant.name,
            frequency: formatInterval(g.min_interval_days, g.max_interval_days),
            notes: g.notes,
          },
        ]
      : [];
  });
}

/** Rain in the next 24 hours at or above this is enough to skip a watering of most plants. */
export const RAIN_AHEAD_INCHES = RAIN_SKIP_INCHES;
/** Rain that fell over the past 2 days is enough to skip when it reaches twice that. */
export const RECENT_RAIN_FACTOR = 2;
/** Rain ahead only counts when the chance of rain is at least this high (percent). */
export const RAIN_CHANCE_PCT = 50;
/**
 * Plants whose guideline waters them at least every 2 days in the current weather are the
 * thirsty ones. Light rain does not cover them, so they need twice as much rain to skip.
 */
export const THIRSTY_MAX_INTERVAL_DAYS = 2;
/** A high at or above this (°F) today or tomorrow, with little rain, calls for extra attention. */
export const HOT_F = 90;
/** Rain below this (inches) over the past 2 days and next 24 hours counts as dry. */
export const DRY_INCHES = 0.1;

export interface WateringTask {
  plantId: string;
  plantName: string;
  /** "YYYY-MM-DD", the day the user plans to water, in the farm's time zone. */
  scheduledDate: string;
}

export type WateringAdviceKind = 'postpone' | 'extra-attention' | 'keep';

export interface WateringAdvice {
  kind: WateringAdviceKind;
  /** A recommendation for the user. Never a claim about the soil. */
  message: string;
  /** The weather facts behind the recommendation. */
  reason: string;
  /** The plants the recommendation is about (empty for `keep`). */
  plantNames: string[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const inches = (n: number) => `${round2(n)} in`;

function nameList(names: readonly string[]): string {
  const shown = names.length > 3 ? [...names.slice(0, 3), `${names.length - 3} more`] : [...names];
  return shown.length === 1 ? shown[0] : `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
}

const keep = (reason: string): WateringAdvice => ({
  kind: 'keep',
  message: 'Keep your regular watering schedule.',
  reason,
  plantNames: [],
});

/** The farm's local time, "YYYY-MM-DDTHH:MM", at `now`. Null if the zone is not known here. */
export function farmLocalTime(timezone: string, now: number): string | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(now);
    const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  } catch {
    return null;
  }
}

/**
 * Index of the farm's local today (at `now`) in the forecast's days, or -1 when the forecast
 * does not cover today any more. The cached `todayIndex` is the day it was fetched, not today.
 */
export function todayIndexAt(forecast: FarmForecast, now: number = Date.now()): number {
  const local = farmLocalTime(forecast.timezone, now);
  return local ? forecast.days.findIndex((d) => d.date === local.slice(0, 10)) : -1;
}

/** Rain over the 24 hours from the current farm hour, falling back to today and tomorrow. */
function rainAhead(
  forecast: FarmForecast,
  localNow: string,
  todayIndex: number,
): { inches: number; chancePct: number } {
  const from = `${localNow.slice(0, 13)}:00`;
  const hours = forecast.hours.filter((h) => h.time >= from).slice(0, 24);
  if (hours.length > 0) {
    return {
      inches: round2(hours.reduce((sum, h) => sum + h.rainInches, 0)),
      chancePct: Math.max(...hours.map((h) => h.rainChancePct)),
    };
  }
  const days = forecast.days.slice(todayIndex, todayIndex + 2);
  return {
    inches: round2(days.reduce((sum, d) => sum + d.rainInches, 0)),
    chancePct: Math.max(0, ...days.map((d) => d.rainChancePct)),
  };
}

/**
 * Suggests what to do with the watering tasks due today or tomorrow, given recent and forecast
 * weather and each plant's guideline. It only recommends: it never changes or completes a task,
 * and it makes no claim about how wet the soil is. Without a forecast, or without a task due,
 * it says to keep the schedule. "Today" is the farm's local day at `now`, so a cached forecast
 * that no longer covers today gives no advice.
 */
export function wateringAdvice({
  forecast,
  guidelines,
  tasks,
  now = Date.now(),
}: {
  forecast: FarmForecast | null;
  guidelines: readonly PlantWateringGuideline[];
  tasks: readonly WateringTask[];
  now?: number;
}): WateringAdvice {
  if (!forecast) return keep('The weather is not available right now.');
  const { days } = forecast;
  const localNow = farmLocalTime(forecast.timezone, now);
  const todayIndex = todayIndexAt(forecast, now);
  if (!localNow || todayIndex < 0) return keep('The saved weather is too old to use.');
  const window = days.slice(todayIndex, todayIndex + 2);
  const last = window[window.length - 1].date;
  const today = days[todayIndex].date;
  const due = tasks.filter((t) => t.scheduledDate >= today && t.scheduledDate <= last);
  if (due.length === 0) return keep('No watering is scheduled for today or tomorrow.');

  // Today and the next two days, as before the forecast grew to the 7-day outlook.
  const summary = summarizeForecast(days.slice(todayIndex, todayIndex + 3));
  const condition = summary?.condition ?? 'mild';
  const recent = round2(
    days.slice(Math.max(0, todayIndex - 2), todayIndex).reduce((sum, d) => sum + d.rainInches, 0),
  );
  const ahead = rainAhead(forecast, localNow, todayIndex);
  const rainLikely = ahead.chancePct >= RAIN_CHANCE_PCT;

  const skipReasons = new Set<string>();
  const postpone = new Map<string, string>();
  for (const task of due) {
    const g = guidelines.find((x) => x.plant_id === task.plantId && x.weather === condition);
    const need =
      g && g.max_interval_days <= THIRSTY_MAX_INTERVAL_DAYS
        ? 2 * RAIN_AHEAD_INCHES
        : RAIN_AHEAD_INCHES;
    if (rainLikely && ahead.inches >= need) {
      skipReasons.add(
        `${inches(ahead.inches)} of rain is forecast in the next 24 hours (${ahead.chancePct}% chance).`,
      );
    } else if (recent >= need * RECENT_RAIN_FACTOR) {
      skipReasons.add(`${inches(recent)} of rain fell over the past 2 days.`);
    } else continue;
    postpone.set(task.plantId, task.plantName);
  }
  if (postpone.size > 0) {
    return {
      kind: 'postpone',
      message: `Consider postponing watering for ${nameList([...postpone.values()])}.`,
      reason: [...skipReasons].join(' '),
      plantNames: [...postpone.values()],
    };
  }

  const hottest = Math.max(...window.map((d) => d.highF));
  if (hottest >= HOT_F && round2(recent + ahead.inches) < DRY_INCHES) {
    const names = [...new Map(due.map((t) => [t.plantId, t.plantName])).values()];
    return {
      kind: 'extra-attention',
      message: `Consider checking on ${nameList(names)} more often and watering on schedule.`,
      reason: `A high of ${Math.round(hottest)}°F is forecast and under ${inches(DRY_INCHES)} of rain fell over the past 2 days or is forecast for the next 24 hours.`,
      plantNames: names,
    };
  }
  return keep('No significant rain or extreme heat is in the forecast.');
}
