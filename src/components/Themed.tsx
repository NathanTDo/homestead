import {
  Text as DefaultText,
  View as DefaultView,
  StyleSheet,
  TextProps as RNTextProps,
  ViewProps as RNViewProps,
} from 'react-native';

import { fontFamilyForWeight, usePalette } from '@/theme';

type ThemeProps = {
  lightColor?: string;
};

export type TextProps = ThemeProps & RNTextProps;
export type ViewProps = ThemeProps & RNViewProps;

/** A color: the one passed, or the theme's own. */
export function useThemeColor(
  props: { light?: string },
  colorName: 'text' | 'background' | 'tint',
) {
  const palette = usePalette();
  const colorFromProps = props.light;
  if (colorFromProps) return colorFromProps;
  return { text: palette.text, background: palette.background, tint: palette.accent }[colorName];
}
export function Text(props: TextProps) {
  const { style, lightColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor }, 'text');

  // Inter picks its weight by family name, so fontWeight is turned into one and then cleared.
  const flat = StyleSheet.flatten(style);
  const fontFamily = flat?.fontFamily ?? fontFamilyForWeight(flat?.fontWeight);
  return (
    <DefaultText style={[{ color }, flat, { fontFamily, fontWeight: 'normal' }]} {...otherProps} />
  );
}

export function View(props: ViewProps) {
  const { style, lightColor, ...otherProps } = props;
  const themed = useThemeColor({ light: lightColor }, 'background');
  // Transparent by default so nested views do not paint over cards. The navigation theme
  // paints each screen's background. Pass lightColor to opt in to a fill.
  const hasFill = lightColor !== undefined;
  return <DefaultView style={[hasFill && { backgroundColor: themed }, style]} {...otherProps} />;
}
