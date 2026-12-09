import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SORT_MODE, isPlantSortMode, SORT_MODES, type PlantSortMode } from './sort';

/** Each list keeps its own choice. */
export type SortScope = 'browse' | 'crops' | 'home';
/** Browse All is the whole catalog, which has no harvest dates, so it cannot sort by harvest. */
export const SORT_MODES_BY_SCOPE: Record<SortScope, readonly PlantSortMode[]> = {
  browse: SORT_MODES.filter((mode) => mode !== 'harvest'),
  crops: SORT_MODES,
  home: SORT_MODES,
};
export const sortStorageKey = (scope: SortScope) => `homestead.plant-sort-mode.${scope}`;

/** The saved choice, or the default when nothing valid is saved or storage fails. */
export async function loadSortMode(scope: SortScope): Promise<PlantSortMode> {
  try {
    const value = await AsyncStorage.getItem(sortStorageKey(scope));
    return isPlantSortMode(value) && SORT_MODES_BY_SCOPE[scope].includes(value)
      ? value
      : DEFAULT_SORT_MODE;
  } catch {
    return DEFAULT_SORT_MODE;
  }
}

/** Saves the choice. A failure is ignored: the choice still applies until the app closes. */
export async function saveSortMode(scope: SortScope, mode: PlantSortMode): Promise<void> {
  try {
    await AsyncStorage.setItem(sortStorageKey(scope), mode);
  } catch {
    // Only a preference. Nothing else depends on it being saved.
  }
}
