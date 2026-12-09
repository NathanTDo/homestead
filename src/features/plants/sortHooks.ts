import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import * as plantRepository from '@/repositories/plantRepository';
import * as taskRepository from '@/repositories/taskRepository';
import { geocodeLocation } from '@/services/weather/openMeteo';
import type { FarmCrop, Plant, Season } from '@/types';
import { todayIso } from '@/utils/dates';
import {
  currentSeason,
  DEFAULT_SORT_MODE,
  earliestHarvestDates,
  sortPlants,
  type PlantSortMode,
  type SortContext,
} from './sort';
import { loadSortMode, saveSortMode, type SortScope } from './sortStorage';

/** One list's saved sort mode: A–Z until one is chosen. Writes only to device storage. */
export function usePlantSortMode(scope: SortScope) {
  const [saved, setSaved] = useState<PlantSortMode | null>(null);
  useEffect(() => {
    let active = true;
    loadSortMode(scope).then((mode) => {
      // A choice made before the read finished wins over the saved one.
      if (active) setSaved((current) => current ?? mode);
    });
    return () => {
      active = false;
    };
  }, [scope]);
  const setMode = useCallback(
    (next: PlantSortMode) => {
      setSaved(next);
      void saveSortMode(scope, next);
    },
    [scope],
  );
  return { mode: saved ?? DEFAULT_SORT_MODE, setMode };
}

/**
 * The data the given modes need, loaded once. Lists on one screen share it, so two lists
 * never fetch the same thing twice. A mode nobody uses fetches nothing.
 */
export function useSortContext(
  modes: readonly PlantSortMode[],
  location: string | null,
  crops: readonly FarmCrop[],
): SortContext {
  const seasonMode = modes.includes('season');
  const seasons = useAsyncData(async () => {
    if (!seasonMode) return null;
    const rows = await plantRepository.listPlantSeasons();
    const map = new Map<string, Season[]>();
    for (const row of rows) map.set(row.plant_id, [...(map.get(row.plant_id) ?? []), row.season]);
    return map;
  }, `plant-seasons:${seasonMode}`);
  // The place decides the hemisphere. Without a known place the northern one is assumed.
  const place = useAsyncData(
    async () => (seasonMode && location ? geocodeLocation(location) : null),
    `plant-sort-place:${seasonMode ? location : ''}`,
  );

  const harvestMode = modes.includes('harvest');
  // Crops changing (added, removed, scheduled) changes the harvest schedule, so it refetches.
  const cropKey = crops.map((c) => `${c.id}:${c.status}:${c.planting_date}`).join(',');
  const harvest = useAsyncData(
    async () => (harvestMode ? taskRepository.getHarvestTasks() : []),
    `plant-harvest:${harvestMode}:${cropKey}`,
  );

  const today = todayIso();
  const season = currentSeason(today, place.data?.latitude);
  return useMemo(
    () => ({
      plantSeasons: seasons.data ?? undefined,
      currentSeason: season,
      harvestDates: harvest.data ? earliestHarvestDates(harvest.data, today) : undefined,
    }),
    [seasons.data, season, harvest.data, today],
  );
}

/** The plants in the chosen order, derived on render and never stored. */
export function useSortedPlants(
  plants: readonly Plant[],
  mode: PlantSortMode,
  context: SortContext,
) {
  return useMemo(() => sortPlants(plants, mode, context), [plants, mode, context]);
}
