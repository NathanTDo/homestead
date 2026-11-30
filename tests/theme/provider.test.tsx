import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, StyleSheet, Text } from 'react-native';
import { darkPalette, lightPalette } from '../../src/constants/Colors';
import {
  AppThemeProvider,
  THEME_STORAGE_KEY,
  usePalette,
  useThemeMode,
  useThemedStyles,
  type Palette,
} from '../../src/theme';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));
const getItem = AsyncStorage.getItem as jest.Mock;
const setItem = AsyncStorage.setItem as jest.Mock;

const createStyles = (palette: Palette) =>
  StyleSheet.create({ box: { backgroundColor: palette.background } });

function Probe() {
  const { mode, setMode } = useThemeMode();
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <Text testID="mode">{mode}</Text>
      <Text testID="background">{palette.background}</Text>
      <Text testID="styled" style={styles.box}>
        styled
      </Text>
      <Pressable accessibilityRole="button" onPress={() => setMode('light')}>
        <Text>to light</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setMode('dark')}>
        <Text>to dark</Text>
      </Pressable>
    </>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  getItem.mockResolvedValue(null);
  setItem.mockResolvedValue(undefined);
});

describe('AppThemeProvider', () => {
  it('uses the light look without a provider', async () => {
    await render(<Probe />);
    expect(screen.getByTestId('mode').props.children).toBe('light');
    expect(screen.getByTestId('background').props.children).toBe(lightPalette.background);
  });

  it('renders nothing until the saved choice is read, then the light look by default', async () => {
    let finish!: (value: string | null) => void;
    getItem.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await render(
      <AppThemeProvider>
        <Probe />
      </AppThemeProvider>,
    );
    expect(screen.queryByTestId('mode')).toBeNull();
    await act(async () => finish(null));
    expect(screen.getByTestId('mode').props.children).toBe('light');
  });

  it('starts in the saved look', async () => {
    getItem.mockResolvedValue('dark');
    await render(
      <AppThemeProvider>
        <Probe />
      </AppThemeProvider>,
    );
    expect(await screen.findByText('dark')).toBeTruthy();
    expect(screen.getByTestId('background').props.children).toBe(darkPalette.background);
    expect(getItem).toHaveBeenCalledWith(THEME_STORAGE_KEY);
  });

  it('changes the colors and the themed styles, and saves the choice', async () => {
    await render(
      <AppThemeProvider>
        <Probe />
      </AppThemeProvider>,
    );
    await screen.findByTestId('mode');
    expect(StyleSheet.flatten(screen.getByTestId('styled').props.style).backgroundColor).toBe(
      lightPalette.background,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'to dark' }));
    expect(screen.getByTestId('mode').props.children).toBe('dark');
    expect(StyleSheet.flatten(screen.getByTestId('styled').props.style).backgroundColor).toBe(
      darkPalette.background,
    );
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'dark');
    await fireEvent.press(screen.getByRole('button', { name: 'to light' }));
    expect(setItem).toHaveBeenLastCalledWith(THEME_STORAGE_KEY, 'light');
  });
});
