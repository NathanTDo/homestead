import { useAsyncData } from '@/hooks/useAsyncData';
import * as wateringGuidelineRepository from '@/repositories/wateringGuidelineRepository';

export function usePlantGuidelines(plantId: string | null) {
  return useAsyncData(
    () => wateringGuidelineRepository.listGuidelines(plantId ? [plantId] : []),
    `guidelines:${plantId}`,
  );
}

/** The watering guidelines of several plants (for weather advice). Empty ids load nothing. */
export function usePlantsGuidelines(plantIds: readonly string[]) {
  const ids = [...new Set(plantIds)].sort();
  return useAsyncData(
    () => wateringGuidelineRepository.listGuidelines(ids),
    `guidelines:${ids.join(',')}`,
  );
}
