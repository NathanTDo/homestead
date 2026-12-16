import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import type { TextStyle } from 'react-native';

/**
 * Inter, in the three weights the app uses. Android cannot pick a weight of a custom font from
 * `fontWeight`, so each weight is its own family name and `fontFamilyForWeight` does the mapping.
 */
export const FONT_FAMILY = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/** Passed to `useFonts` so the fonts also load where the build did not embed them (web, Expo Go). */
export const FONT_ASSETS = { Inter_400Regular, Inter_600SemiBold, Inter_700Bold };

/** Titles are bold, headings, buttons and emphasized text are semibold, the rest is regular. */
export function fontFamilyForWeight(weight: TextStyle['fontWeight']): string {
  const value = weight === 'bold' ? 700 : Number(weight ?? 400) || 400;
  if (value >= 700) return FONT_FAMILY.bold;
  if (value >= 500) return FONT_FAMILY.semibold;
  return FONT_FAMILY.regular;
}
