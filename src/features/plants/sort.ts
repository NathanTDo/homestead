import { SEASONS } from '@/features/onboarding/survey';
import type { CalendarTask, Plant, Season } from '@/types';
import { parseIsoDate, type IsoDate } from '@/utils/dates';

export type PlantSortMode = 'alphabetical' | 'season' | 'harvest';
export const DEFAULT_SORT_MODE: PlantSortMode = 'alphabetical';
export const SORT_MODE_LABELS: Record<PlantSortMode, string> = {
  alphabetical: 'A–Z',
  season: 'Season',
  harvest: 'Closest Harvest',
};
export const SORT_MODES = Object.keys(SORT_MODE_LABELS) as PlantSortMode[];

export function isPlantSortMode(value: unknown): value is PlantSortMode {
  return typeof value === 'string' && value in SORT_MODE_LABELS;
}

/** Data a sort mode may need. Missing data sorts last. */
export interface SortContext {
  /** Seasons each plant (by id) can be grown in. */
  plantSeasons?: ReadonlyMap<string, readonly Season[]>;
  /** The farm's current season. */
  currentSeason?: Season;
  /** Earliest upcoming harvest date per plant id, from `earliestHarvestDates`. */
  harvestDates?: ReadonlyMap<string, IsoDate>;
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

function byName(a: Plant, b: Plant): number {
  // The id breaks ties between identical names so the order is always the same.
  return collator.compare(a.name, b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/**
 * The meteorological season (Dec-Feb winter, Mar-May spring...) for a date. The southern
 * hemisphere is six months ahead. With no latitude the northern hemisphere is assumed.
 */
export function currentSeason(today: IsoDate, latitude?: number | null): Season {
  const month = parseIsoDate(today).getUTCMonth(); // 0 = January
  const shifted = latitude != null && latitude < 0 ? (month + 6) % 12 : month;
  return SEASONS[Math.floor(((shifted + 10) % 12) / 3)];
}

/** Steps from the current season to the plant's nearest season. Missing metadata is Infinity. */
function seasonDistance(seasons: readonly Season[] | undefined, current: Season): number {
  const from = SEASONS.indexOf(current);
  let best = Infinity;
  for (const season of seasons ?? []) {
    const index = SEASONS.indexOf(season);
    if (index >= 0) best = Math.min(best, (index - from + SEASONS.length) % SEASONS.length);
  }
  return best;
}

const VALID_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value: string) =>
  VALID_DATE.test(value) && !Number.isNaN(parseIsoDate(value).getTime());

/**
 * The earliest upcoming harvest day per plant, from its generated schedule tasks. A window
 * that is open today counts as today. Windows that ended, and invalid dates, are ignored.
 */
export function earliestHarvestDates(
  tasks: readonly CalendarTask[],
  today: IsoDate,
): Map<string, IsoDate> {
  const days = new Map<string, IsoDate[]>();
  for (const task of tasks) {
    if (!isValidDate(task.scheduled_date)) continue;
    if (!['maturity', 'harvest_start', 'harvest_end'].includes(task.task_type)) continue;
    days.set(task.plant_id, [...(days.get(task.plant_id) ?? []), task.scheduled_date]);
  }
  const result = new Map<string, IsoDate>();
  for (const [plantId, dates] of days) {
    const first = dates.reduce((a, b) => (a < b ? a : b));
    const last = dates.reduce((a, b) => (a > b ? a : b));
    if (last >= today) result.set(plantId, first < today ? today : first);
  }
  return result;
}

/** A new array in the chosen order. The input is not changed. */
export function sortPlants(
  plants: readonly Plant[],
  mode: PlantSortMode,
  context: SortContext = {},
): Plant[] {
  const { plantSeasons, currentSeason: season, harvestDates } = context;
  let rank: (plant: Plant) => number | string = () => 0;
  if (mode === 'season' && season) {
    rank = (plant) => seasonDistance(plantSeasons?.get(plant.id), season);
  } else if (mode === 'harvest') {
    // Dates are "YYYY-MM-DD", so string order is date order. "~" sorts after every digit.
    rank = (plant) => harvestDates?.get(plant.id) ?? '~';
  }
  // Rank once per plant, not once per comparison.
  const ranked = plants.map((plant) => ({ plant, rank: rank(plant) }));
  return ranked
    .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : byName(a.plant, b.plant)))
    .map(({ plant }) => plant);
}
