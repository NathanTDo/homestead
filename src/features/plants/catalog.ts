import type { Plant, PlantCategory } from '@/types';
export const CATEGORY_LABELS: Record<PlantCategory, string> = {
  leafy: 'Leafy greens',
  root: 'Roots & bulbs',
  herb: 'Herbs',
  legume: 'Legumes',
};
/** The care needs the catalog screen offers as tiles. */
export const CARE_NEEDS = [
  {
    id: 'shade',
    label: 'Shade tolerant',
    icon: 'cloudy-outline',
    test: (p: Plant) => p.light === 'partial_shade',
  },
  {
    id: 'low-water',
    label: 'Low water',
    icon: 'water-outline',
    test: (p: Plant) => p.water === 'low',
  },
  {
    id: 'pet-safe',
    label: 'Pet safe',
    icon: 'heart-outline',
    test: (p: Plant) => p.pet_safe === true,
  },
  {
    id: 'quick',
    label: 'Quick harvest',
    icon: 'flash-outline',
    test: (p: Plant) => p.quick_harvest === true,
  },
] as const;
export type CareNeedId = (typeof CARE_NEEDS)[number]['id'];
/** Applies the chip and the tile on top of an already searched list. Null means no filter. */
export function filterCatalog(
  plants: readonly Plant[],
  category: PlantCategory | null,
  need: CareNeedId | null,
): Plant[] {
  const test = CARE_NEEDS.find((n) => n.id === need)?.test;
  return plants.filter((p) => (!category || p.category === category) && (!test || test(p)));
}
const LIGHT = { full_sun: 'Full sun', partial_shade: 'Partial shade' } as const;
const WATER = { low: 'Low water', medium: 'Medium water', high: 'High water' } as const;
/** The row's care line, e.g. "Full sun · Low water". Empty when the plant has no details. */
export function describeCare(plant: Plant): string {
  return [plant.light && LIGHT[plant.light], plant.water && WATER[plant.water]]
    .filter(Boolean)
    .join(' · ');
}
