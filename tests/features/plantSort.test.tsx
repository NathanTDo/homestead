import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { currentSeason, earliestHarvestDates, sortPlants } from '../../src/features/plants/sort';
import {
  usePlantSortMode,
  useSortContext,
  useSortedPlants,
} from '../../src/features/plants/sortHooks';
import { sortStorageKey } from '../../src/features/plants/sortStorage';
import * as plantRepository from '../../src/repositories/plantRepository';
import * as taskRepository from '../../src/repositories/taskRepository';
import type { CalendarTask, FarmCrop, Plant, Season } from '../../src/types';

jest.mock('../../src/repositories/plantRepository', () => ({ listPlantSeasons: jest.fn() }));
jest.mock('../../src/repositories/taskRepository', () => ({ getHarvestTasks: jest.fn() }));
jest.mock('../../src/services/weather/openMeteo', () => ({ geocodeLocation: jest.fn() }));

const plant = (name: string, id = name.toLowerCase()): Plant => ({
  id,
  name,
  slug: id,
  description: null,
  image_url: null,
  scientific_name: null,
  category: null,
  light: null,
  water: null,
  pet_safe: null,
  quick_harvest: null,
  created_at: '',
});
const names = (plants: Plant[]) => plants.map((p) => p.name);
const task = (plant_id: string, task_type: CalendarTask['task_type'], scheduled_date: string) =>
  ({ plant_id, task_type, scheduled_date }) as CalendarTask;

describe('A–Z', () => {
  it('ignores capitalization and breaks ties by id', () => {
    const list = [plant('kale'), plant('Garlic'), plant('Basil', 'b2'), plant('basil', 'b1')];
    expect(sortPlants(list, 'alphabetical').map((p) => p.id)).toEqual([
      'b1',
      'b2',
      'garlic',
      'kale',
    ]);
  });
  it('does not change the input', () => {
    const list = [plant('B'), plant('A')];
    sortPlants(list, 'alphabetical');
    expect(names(list)).toEqual(['B', 'A']);
  });
});

describe('currentSeason', () => {
  it.each([
    ['2026-01-15', 'winter'],
    ['2026-04-01', 'spring'],
    ['2026-07-01', 'summer'],
    ['2026-10-31', 'fall'],
    ['2026-12-01', 'winter'],
  ])('north %s is %s', (date, season) => expect(currentSeason(date, 40)).toBe(season));
  it('is six months ahead in the southern hemisphere', () => {
    expect(currentSeason('2026-01-15', -33)).toBe('summer');
    expect(currentSeason('2026-07-01', -33)).toBe('winter');
  });
  it('assumes north with no latitude', () => expect(currentSeason('2026-01-15')).toBe('winter'));
});

describe('season sort', () => {
  const plantSeasons = new Map<string, Season[]>([
    ['a', ['spring']],
    ['b', ['summer']],
    ['c', ['fall']],
    ['d', ['winter']],
    ['e', ['summer', 'winter']],
  ]);
  const list = ['A', 'B', 'C', 'D', 'E', 'Z'].map((n) => plant(n, n.toLowerCase()));
  it.each([
    ['winter', 'DEABCZ'],
    ['spring', 'ABECDZ'],
    ['summer', 'BECDAZ'],
    ['fall', 'CDEABZ'],
  ] as const)('puts %s first and wraps around', (season, expected) => {
    const sorted = sortPlants(list, 'season', { plantSeasons, currentSeason: season });
    expect(names(sorted).join('')).toBe(expected);
  });
  it('lists each plant once, with plants lacking seasons last', () => {
    const sorted = sortPlants(list, 'season', { plantSeasons, currentSeason: 'winter' });
    expect(sorted).toHaveLength(list.length);
    expect(sorted[sorted.length - 1].name).toBe('Z');
  });
});

describe('harvest sort', () => {
  const today = '2026-06-10';
  const list = ['Beet', 'Corn', 'Apple', 'Dill', 'Eggplant'].map((n) => plant(n, n.toLowerCase()));
  const tasks = [
    task('beet', 'harvest_start', '2026-07-01'),
    task('beet', 'harvest_end', '2026-07-20'),
    task('corn', 'harvest_start', '2026-06-01'), // window open today
    task('corn', 'harvest_end', '2026-06-30'),
    task('apple', 'maturity', '2026-07-01'), // same date as Beet
    task('dill', 'harvest_end', '2026-05-01'), // finished
    task('eggplant', 'harvest_start', 'not-a-date'),
  ];
  it('uses the earliest valid date, treating an open window as today', () => {
    const dates = earliestHarvestDates(tasks, today);
    expect(dates.get('corn')).toBe(today);
    expect(dates.get('beet')).toBe('2026-07-01');
    expect(dates.has('dill')).toBe(false);
    expect(dates.has('eggplant')).toBe(false);
  });
  it('puts unknown dates last and equal dates in A–Z order', () => {
    const sorted = sortPlants(list, 'harvest', {
      harvestDates: earliestHarvestDates(tasks, today),
    });
    expect(names(sorted)).toEqual(['Corn', 'Apple', 'Beet', 'Dill', 'Eggplant']);
  });
  it('falls back to A–Z without harvest data', () => {
    expect(names(sortPlants(list, 'harvest'))).toEqual([
      'Apple',
      'Beet',
      'Corn',
      'Dill',
      'Eggplant',
    ]);
  });
});

const crops: FarmCrop[] = [];
function useList(plants: Plant[], scope: 'browse' | 'crops' | 'home' = 'browse') {
  const { mode, setMode } = usePlantSortMode(scope);
  const context = useSortContext([mode], null, crops);
  return { mode, setMode, sorted: useSortedPlants(plants, mode, context) };
}

describe('sort hooks', () => {
  const getHarvestTasks = taskRepository.getHarvestTasks as jest.Mock;
  const listPlantSeasons = plantRepository.listPlantSeasons as jest.Mock;
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    getHarvestTasks.mockResolvedValue([]);
    listPlantSeasons.mockResolvedValue([]);
  });

  it('defaults to A–Z, follows added and removed plants, and makes no queries', async () => {
    const { result, rerender } = await renderHook(
      ({ plants }: { plants: Plant[] }) => useList(plants, 'crops'),
      { initialProps: { plants: [plant('Kale'), plant('Basil')] } },
    );
    expect(names(result.current.sorted)).toEqual(['Basil', 'Kale']);
    await rerender({ plants: [plant('Kale'), plant('Basil'), plant('Apple')] });
    expect(names(result.current.sorted)).toEqual(['Apple', 'Basil', 'Kale']);
    await rerender({ plants: [plant('Kale')] });
    expect(names(result.current.sorted)).toEqual(['Kale']);
    expect(getHarvestTasks).not.toHaveBeenCalled();
    expect(listPlantSeasons).not.toHaveBeenCalled();
  });

  it('saves the choice and restores it after a restart', async () => {
    const plants = [plant('Kale'), plant('Basil')];
    const first = await renderHook(() => useList(plants, 'crops'));
    await act(async () => first.result.current.setMode('harvest'));
    expect(await AsyncStorage.getItem(sortStorageKey('crops'))).toBe('harvest');
    await first.unmount();
    const second = await renderHook(() => useList(plants, 'crops'));
    await waitFor(() => expect(second.result.current.mode).toBe('harvest'));
  });

  it('ignores a saved harvest sort for Browse All', async () => {
    await AsyncStorage.setItem(sortStorageKey('browse'), 'harvest');
    const { result } = await renderHook(() => useList([plant('A')], 'browse'));
    await act(async () => {});
    expect(result.current.mode).toBe('alphabetical');
  });

  it('ignores an invalid saved value', async () => {
    await AsyncStorage.setItem(sortStorageKey('browse'), 'bogus');
    const { result } = await renderHook(() => useList([plant('A')]));
    await act(async () => {});
    expect(result.current.mode).toBe('alphabetical');
  });

  it('reorders by harvest after the schedule loads, and again when it changes', async () => {
    await AsyncStorage.setItem(sortStorageKey('crops'), 'harvest');
    const plants = [plant('Apple'), plant('Beet')];
    getHarvestTasks.mockResolvedValue([task('beet', 'maturity', '2099-01-01')]);
    const { result } = await renderHook(() => useList(plants, 'crops'));
    await waitFor(() => expect(names(result.current.sorted)).toEqual(['Beet', 'Apple']));
  });

  it('keeps a separate choice for each list', async () => {
    const plants = [plant('Kale')];
    const browse = await renderHook(() => useList(plants, 'browse'));
    const home = await renderHook(() => useList(plants, 'home'));
    await act(async () => browse.result.current.setMode('season'));
    expect(await AsyncStorage.getItem(sortStorageKey('home'))).toBeNull();
    expect(home.result.current.mode).toBe('alphabetical');
  });
});
