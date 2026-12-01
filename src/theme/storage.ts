import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeMode } from '@/constants/Colors';

export const THEME_STORAGE_KEY = 'homestead.theme-mode';
/** The light look is the standard. The dark look can be chosen in settings. */
export const DEFAULT_THEME_MODE: ThemeMode = 'light';

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'dark' || value === 'light';
}

/** The saved choice, or the default when nothing valid is saved or storage fails. */
export async function loadThemeMode(): Promise<ThemeMode> {
  try {
    const value = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(value) ? value : DEFAULT_THEME_MODE;
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

/** Saves the choice. A failure is ignored: the choice still applies until the app closes. */
export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // The setting is only a preference. Nothing else depends on it being saved.
  }
}
