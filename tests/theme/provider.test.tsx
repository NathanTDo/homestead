import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { lightPalette } from '../../src/constants/Colors';
import * as theme from '../../src/theme';
import { AppThemeProvider, usePalette, useThemedStyles, type Palette } from '../../src/theme';

const createStyles = (palette: Palette) =>
  StyleSheet.create({ box: { backgroundColor: palette.background } });

function Probe() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <Text testID="background">{palette.background}</Text>
      <Text testID="styled" style={styles.box}>
        styled
      </Text>
    </>
  );
}

describe('theme', () => {
  it.each([
    ['without a provider', <Probe key="a" />],
    [
      'inside the provider, which renders at once',
      <AppThemeProvider key="b">
        <Probe />
      </AppThemeProvider>,
    ],
  ])('gives the light colors and themed styles %s', async (_name, ui) => {
    await render(ui);
    expect(screen.getByTestId('background').props.children).toBe(lightPalette.background);
    expect(StyleSheet.flatten(screen.getByTestId('styled').props.style).backgroundColor).toBe(
      lightPalette.background,
    );
  });

  it('has no way to switch the look or save a choice', () => {
    expect(Object.keys(theme)).not.toEqual(
      expect.arrayContaining(['useThemeMode', 'saveThemeMode', 'loadThemeMode']),
    );
    expect(theme).not.toHaveProperty('useThemeMode');
    expect(theme).not.toHaveProperty('THEME_STORAGE_KEY');
  });
});
