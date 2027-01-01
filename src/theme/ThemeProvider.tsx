import { useMemo } from 'react';
import { lightPalette, type Palette } from '@/constants/Colors';

/** Kept so the root layout and components keep one place to wrap and read colors from. */
export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** The app's colors. There is only one look, so this never changes. */
export function usePalette(): Palette {
  return lightPalette;
}

/** Styles that depend on the colors: `const createStyles = (palette: Palette) => StyleSheet.create({ ... })`. */
export function useThemedStyles<T>(createStyles: (palette: Palette) => T): T {
  const palette = usePalette();
  return useMemo(() => createStyles(palette), [createStyles, palette]);
}
