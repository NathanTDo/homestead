import {
  Text as DefaultText,
  View as DefaultView,
  StyleSheet,
  TextProps as RNTextProps,
  ViewProps as RNViewProps,
} from 'react-native';

import { fontFamilyForWeight, usePalette, useThemeMode } from '@/theme';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & RNTextProps;
export type ViewProps = ThemeProps & RNViewProps;

/** A color for the current look: the one passed for it, or the theme's own. */
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: 'text' | 'background' | 'tint',
) {
  const { mode } = useThemeMode();
  const palette = usePalette();
  const colorFromProps = props[mode];
  if (colorFromProps) return colorFromProps;
  return { text: palette.text, background: palette.background, tint: palette.accent }[colorName];
}
export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  // Inter picks its weight by family name, so fontWeight is turned into one and then cleared.
  const flat = StyleSheet.flatten(style);
  const fontFamily = flat?.fontFamily ?? fontFamilyForWeight(flat?.fontWeight);
  return (
    <DefaultText style={[{ color }, flat, { fontFamily, fontWeight: 'normal' }]} {...otherProps} />
  );
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const themed = useThemeColor({ light: lightColor, dark: darkColor }, 'background');
  // Transparent by default so nested views do not paint over cards. The navigation theme
  // paints each screen's background. Pass lightColor or darkColor to opt in to a fill.
  const hasFill = lightColor !== undefined || darkColor !== undefined;
  return <DefaultView style={[hasFill && { backgroundColor: themed }, style]} {...otherProps} />;
}
