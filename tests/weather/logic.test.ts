import {
  buildReminders,
  classifyWeather,
  formatInterval,
  farmLocalTime,
  summarizeForecast,
  todayIndexAt,
  wateringAdvice,
  type DailyForecast,
} from '../../src/features/weather/logic';
import type { PlantWateringGuideline } from '../../src/types';
import { forecast, FORECAST_NOW } from './fixtures';

const day = (highF: number, rainInches = 0): DailyForecast => ({
  date: '2026-01-01',
  highF,
  lowF: highF - 10,
  rainInches,
});

describe('classifyWeather', () => {
  it('uses 75°F and 60°F as the band edges', () => {
    expect(classifyWeather(75)).toBe('warm');
    expect(classifyWeather(74.9)).toBe('mild');
    expect(classifyWeather(60)).toBe('mild');
    expect(classifyWeather(59.9)).toBe('cool');
  });
});

describe('summarizeForecast', () => {
  it('returns null for an empty forecast', () => {
    expect(summarizeForecast([])).toBeNull();
  });
  it('classifies by the average high', () => {
    const summary = summarizeForecast([day(80), day(70), day(78)]);
    expect(summary?.condition).toBe('warm');
    expect(summary?.averageHighF).toBe(76);
  });
  it('flags rain over today and tomorrow, not the third day', () => {
    expect(summarizeForecast([day(70, 0.1), day(70, 0.15), day(70)])?.rainExpected).toBe(true);
    expect(summarizeForecast([day(70), day(70), day(70, 2)])?.rainExpected).toBe(false);
    expect(summarizeForecast([day(70, 0.2), day(70), day(70)])?.rainExpected).toBe(false);
  });
});

describe('formatInterval', () => {
  it('formats ranges and single values', () => {
    expect(formatInterval(1, 2)).toBe('Every 1–2 days');
    expect(formatInterval(3, 3)).toBe('Every 3 days');
    expect(formatInterval(1, 1)).toBe('Every day');
  });
});

describe('buildReminders', () => {
  const guideline = (
    plant_id: string,
    weather: PlantWateringGuideline['weather'],
    min: number,
    max: number,
  ): PlantWateringGuideline => ({
    id: `${plant_id}-${weather}`,
    plant_id,
    weather,
    min_interval_days: min,
    max_interval_days: max,
    notes: null,
    created_at: '',
  });
  const plants = [
    { id: 'kale', name: 'Kale' },
    { id: 'garlic', name: 'Garlic' },
  ];
  const guidelines = [
    guideline('kale', 'warm', 2, 3),
    guideline('kale', 'cool', 4, 7),
    guideline('garlic', 'cool', 7, 10),
  ];

  it('picks the guideline for the weather and keeps the plant order', () => {
    const reminders = buildReminders(plants, guidelines, 'cool');
    expect(reminders.map((r) => [r.plantName, r.frequency])).toEqual([
      ['Kale', 'Every 4–7 days'],
      ['Garlic', 'Every 7–10 days'],
    ]);
  });
  it('skips plants with no guideline for that weather', () => {
    expect(buildReminders(plants, guidelines, 'warm').map((r) => r.plantName)).toEqual(['Kale']);
  });
});

describe('wateringAdvice', () => {
  const g = (plant_id: string, weather: 'warm' | 'mild' | 'cool', min: number, max: number) =>
    ({
      id: `${plant_id}-${weather}`,
      plant_id,
      weather,
      min_interval_days: min,
      max_interval_days: max,
      notes: null,
      created_at: '',
    }) as PlantWateringGuideline;
  // Mild weather: kale every 3-4 days, basil (thirsty) every 1-2 days.
  const guidelines = [g('kale', 'mild', 3, 4), g('basil', 'mild', 1, 2)];
  const kale = { plantId: 'kale', plantName: 'Kale', scheduledDate: '2026-12-03' };
  const basil = { plantId: 'basil', plantName: 'Basil', scheduledDate: '2026-12-04' };
  const advise = (
    f: ReturnType<typeof forecast> | null,
    tasks = [kale, basil],
    now = FORECAST_NOW,
  ) => wateringAdvice({ forecast: f, guidelines, tasks, now });

  it('keeps the schedule when the weather is unavailable', () => {
    const a = advise(null);
    expect(a.kind).toBe('keep');
    expect(a.reason).toMatch(/not available/);
  });

  it('keeps the schedule when no watering is due today or tomorrow', () => {
    const later = { ...kale, scheduledDate: '2026-12-05' };
    const earlier = { ...kale, scheduledDate: '2026-12-02' };
    expect(advise(forecast({ hourly: [[1, 1, 90]] }), [later, earlier]).kind).toBe('keep');
  });

  it('keeps the schedule in ordinary weather', () => {
    expect(advise(forecast()).kind).toBe('keep');
  });

  it('postpones when enough rain is likely in the next 24 hours, naming the reason', () => {
    const a = advise(forecast({ hourly: [[2, 0.3, 70]] }), [kale]);
    expect(a).toMatchObject({ kind: 'postpone', plantNames: ['Kale'] });
    expect(a.message).toBe('Consider postponing watering for Kale.');
    expect(a.reason).toContain('0.3 in of rain is forecast in the next 24 hours (70% chance)');
    expect(a.message + a.reason).not.toMatch(/soil|wet|dry/i);
  });

  it('needs 0.25 in and a 50% chance: the band edges', () => {
    expect(advise(forecast({ hourly: [[2, 0.25, 50]] }), [kale]).kind).toBe('postpone');
    expect(advise(forecast({ hourly: [[2, 0.24, 90]] }), [kale]).kind).toBe('keep');
    expect(advise(forecast({ hourly: [[2, 1, 49]] }), [kale]).kind).toBe('keep');
  });

  it('counts only the next 24 hours, from the current hour', () => {
    expect(advise(forecast({ hourly: [[24, 1, 90]] }), [kale]).kind).toBe('keep');
    expect(advise(forecast({ hourly: [[23, 1, 90]] }), [kale]).kind).toBe('postpone');
    // Rain an hour before the current hour is not ahead.
    expect(advise(forecast({ hourly: [[-1, 1, 90]] }), [kale]).kind).toBe('keep');
  });

  it('asks thirsty plants for twice the rain (plant-specific guideline)', () => {
    const f = forecast({ hourly: [[2, 0.3, 70]] });
    const a = advise(f, [kale, basil]);
    expect(a.plantNames).toEqual(['Kale']);
    const heavy = advise(forecast({ hourly: [[2, 0.5, 70]] }), [kale, basil]);
    expect(heavy.plantNames).toEqual(['Kale', 'Basil']);
    expect(heavy.message).toBe('Consider postponing watering for Kale and Basil.');
  });

  it('postpones after recent rain: 0.5 in over the past 2 days, edge included', () => {
    expect(advise(forecast({ rain: [0.25, 0.25] }), [kale]).kind).toBe('postpone');
    expect(advise(forecast({ rain: [0.25, 0.24] }), [kale]).kind).toBe('keep');
    // Today and the day before yesterday do not count as "past 2 days".
    expect(advise(forecast({ rain: [0.5, 0, 0] }), [kale]).kind).toBe('postpone');
    expect(advise(forecast({ rain: [0, 0, 5] }), [kale]).kind).toBe('keep');
    const a = advise(forecast({ rain: [0.3, 0.3] }), [kale]);
    expect(a.reason).toBe('0.6 in of rain fell over the past 2 days.');
    expect(advise(forecast({ rain: [0.3, 0.3] }), [basil]).kind).toBe('keep');
  });

  it('recommends extra attention in heat with little rain, edge included', () => {
    const hot = advise(forecast({ highs: [80, 80, 90, 80, 80] }), [kale, basil]);
    expect(hot).toMatchObject({ kind: 'extra-attention', plantNames: ['Kale', 'Basil'] });
    expect(hot.reason).toContain('90°F');
    expect(advise(forecast({ highs: [80, 80, 89.9, 80, 80] })).kind).toBe('keep');
    // Tomorrow counts; the day after does not.
    expect(advise(forecast({ highs: [80, 80, 80, 95, 80] })).kind).toBe('extra-attention');
    expect(advise(forecast({ highs: [80, 80, 80, 80, 95] })).kind).toBe('keep');
    // Enough rain cancels it.
    expect(advise(forecast({ highs: [80, 80, 95, 80, 80], rain: [0.1, 0] })).kind).toBe('keep');
  });

  it('prefers postponing over extra attention', () => {
    const f = forecast({ highs: [90, 90, 92, 90, 90], hourly: [[2, 0.4, 80]] });
    expect(advise(f, [kale]).kind).toBe('postpone');
  });

  it('uses the farm day at `now`, not the device clock, at a day boundary', () => {
    // 23:30 on 12-03 in Los Angeles (07:30Z on 12-04): today is 12-03 and tomorrow 12-04.
    const due = { ...kale, scheduledDate: '2026-12-04' };
    expect(
      advise(forecast({ rain: [0.25, 0.25] }), [due], Date.parse('2026-12-04T07:30:00Z')).kind,
    ).toBe('postpone');
    // 00:10 on 12-04 there: 12-03 is yesterday. Its rain is recent and its task is not due.
    const f = forecast({ rain: [0, 0.25, 0.25] });
    const after = Date.parse('2026-12-04T08:10:00Z');
    expect(advise(f, [kale], after).kind).toBe('keep');
    expect(advise(f, [due], after).kind).toBe('postpone');
  });
  it('moves "today" forward for a cache saved before midnight in the farm zone', () => {
    // Fetched at 14:15 on 12-03 (todayIndex 2). Now it is 07:00 on 12-04 in the farm.
    const f = forecast({ rain: [0, 0.25, 0.25, 0, 0] });
    expect(f.todayIndex).toBe(2);
    const now = Date.parse('2026-12-04T15:00:00Z');
    expect(todayIndexAt(f, now)).toBe(3);
    // Yesterday's task is not due any more, and yesterday's rain counts as recent (0.5 in).
    expect(advise(f, [kale], now).kind).toBe('keep');
    expect(advise(f, [{ ...kale, scheduledDate: '2026-12-04' }], now).kind).toBe('postpone');
  });
  it('gives no advice when the forecast no longer covers today', () => {
    const f = forecast({ rain: [0.5, 0.5, 0.5, 0.5, 0.5] });
    const a = advise(f, [kale], Date.parse('2026-12-12T12:00:00Z'));
    expect(a.kind).toBe('keep');
    expect(a.reason).toMatch(/too old/);
  });
});
describe('farm time', () => {
  it.each([
    ['America/Los_Angeles', '2026-12-04T07:59:00Z', '2026-12-03T23:59'],
    ['America/Los_Angeles', '2026-12-04T08:00:00Z', '2026-12-04T00:00'],
    ['Pacific/Auckland', '2026-12-03T10:59:00Z', '2026-12-03T23:59'],
    ['Pacific/Auckland', '2026-12-03T11:00:00Z', '2026-12-04T00:00'],
    ['UTC', '2026-12-03T00:00:00Z', '2026-12-03T00:00'],
  ])('%s at %s is %s', (zone, instant, local) => {
    expect(farmLocalTime(zone, Date.parse(instant))).toBe(local);
  });
  it('is null for an unknown zone, and then nothing is today', () => {
    expect(farmLocalTime('Mars/Base', FORECAST_NOW)).toBeNull();
    expect(todayIndexAt({ ...forecast(), timezone: 'Mars/Base' }, FORECAST_NOW)).toBe(-1);
  });
});
