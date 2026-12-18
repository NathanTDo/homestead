import { useMemo } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import * as plantRepository from '@/repositories/plantRepository';
import { filterPlants } from './filter';

/** The plant catalog, filtered by name. The full list loads once and is filtered locally. */
export function usePlants(searchQuery: string) {
  const { data, loading, error, offline, reload } = useAsyncData(
    () => plantRepository.searchPlants(),
    'plants',
  );
  const plants = useMemo(() => (data ? filterPlants(data, searchQuery) : []), [data, searchQuery]);
  return { plants, allPlants: data ?? [], loading, error, offline, reload };
}

/** Only the plants with the given ids, so a collection never loads the whole catalog. */
export function usePlantsByIds(ids: readonly string[]) {
  const { data, loading, error, offline, reload } = useAsyncData(
    () => plantRepository.listPlantsByIds(ids),
    `plants-by-ids:${[...ids].sort().join(',')}`,
  );
  return { plants: data ?? [], loading, error, offline, reload };
}

export function usePlant(slug: string) {
  return useAsyncData(() => plantRepository.getPlantBySlug(slug), `plant:${slug}`);
}
