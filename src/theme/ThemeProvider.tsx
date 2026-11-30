import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PALETTES, type Palette, type ThemeMode } from '@/constants/Colors';
import { DEFAULT_THEME_MODE, loadThemeMode, saveThemeMode } from './storage';

interface ThemeContextValue {
  mode: ThemeMode;
  palette: Palette;
  setMode: (mode: ThemeMode) => void;
}

// Without a provider (for example in a component test) the app uses the standard look.
const ThemeContext = createContext<ThemeContextValue>({
  mode: DEFAULT_THEME_MODE,
  palette: PALETTES[DEFAULT_THEME_MODE],
  setMode: () => {},
});

/**
 * Holds the chosen look (dark or light) and remembers it between launches. It renders nothing
 * until the saved choice has been read, which takes a moment and happens while the splash
 * screen is still showing, so the app never flashes the wrong colors.
 */
export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode | null>(null);

  useEffect(() => {
    let active = true;
    loadThemeMode().then((saved) => {
      // A choice made before the read finished wins over the saved one.
      if (active) setModeState((current) => current ?? saved);
    });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void saveThemeMode(next);
  }, []);

  const value = useMemo<ThemeContextValue | null>(
    () => (mode ? { mode, palette: PALETTES[mode], setMode } : null),
    [mode, setMode],
  );

  if (!value) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** The current look and a way to change it. */
export function useThemeMode() {
  const { mode, setMode } = useContext(ThemeContext);
  return { mode, setMode };
}

/** The colors for the current look. */
export function usePalette(): Palette {
  return useContext(ThemeContext).palette;
}

/**
 * Styles that depend on the current colors. Pass a function defined outside the component, so
 * the styles are rebuilt only when the look changes:
 * `const createStyles = (palette: Palette) => StyleSheet.create({ ... })`.
 */
export function useThemedStyles<T>(createStyles: (palette: Palette) => T): T {
  const palette = usePalette();
  return useMemo(() => createStyles(palette), [createStyles, palette]);
}
