import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_THEME_MODE,
  THEME_STORAGE_KEY,
  loadThemeMode,
  saveThemeMode,
} from '../../src/theme';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));
const getItem = AsyncStorage.getItem as jest.Mock;
const setItem = AsyncStorage.setItem as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('theme storage', () => {
  it('starts in the light look, the standard', () => {
    expect(DEFAULT_THEME_MODE).toBe('light');
  });
  it.each(['dark', 'light'])('loads a saved %s choice', async (mode) => {
    getItem.mockResolvedValue(mode);
    expect(await loadThemeMode()).toBe(mode);
    expect(getItem).toHaveBeenCalledWith(THEME_STORAGE_KEY);
  });
  it('falls back to the default for nothing saved or a value that is not a look', async () => {
    getItem.mockResolvedValue(null);
    expect(await loadThemeMode()).toBe('light');
    getItem.mockResolvedValue('purple');
    expect(await loadThemeMode()).toBe('light');
  });
  it('falls back to the default when storage fails', async () => {
    getItem.mockRejectedValue(new Error('disk'));
    expect(await loadThemeMode()).toBe('light');
  });
  it('saves a choice, and ignores a failure to save', async () => {
    setItem.mockResolvedValue(undefined);
    await saveThemeMode('light');
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'light');
    setItem.mockRejectedValue(new Error('disk'));
    await expect(saveThemeMode('dark')).resolves.toBeUndefined();
  });
});
