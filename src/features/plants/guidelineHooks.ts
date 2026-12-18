import { useAsyncData } from '@/hooks/useAsyncData';
import * as wateringGuidelineRepository from '@/repositories/wateringGuidelineRepository';

export function usePlantGuidelines(plantId: string | null) {
  return useAsyncData(
    () => wateringGuidelineRepository.listGuidelines(plantId ? [plantId] : []),
    `guidelines:${plantId}`,
  );
}
