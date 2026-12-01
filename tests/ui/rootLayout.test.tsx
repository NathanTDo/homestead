import { render, screen } from '@testing-library/react-native';
import RootLayout from '../../app/_layout';

let mockRoute: string = 'loading';
const mockHideAsync = jest.fn();

jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
  // The icon library asks whether its font is loaded.
  isLoaded: () => true,
  loadAsync: jest.fn(),
}));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: () => mockHideAsync(),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-reanimated', () => ({}));
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Text } = require('react-native');
  function Stack() {
    return <Text>NAVIGATION</Text>;
  }
  Stack.Screen = function Screen() {
    return null;
  };
  Stack.Protected = function Protected() {
    return null;
  };
  return {
    DarkTheme: { colors: {} },
    DefaultTheme: { colors: {} },
    ThemeProvider: function ThemeProvider({ children }: { children: React.ReactNode }) {
      return children;
    },
    Stack,
    ErrorBoundary: function ErrorBoundary() {
      return null;
    },
  };
});
jest.mock('../../src/features/auth', () => ({
  AuthProvider: function AuthProvider({ children }: { children: React.ReactNode }) {
    return children;
  },
  useAuth: () => ({
    route: mockRoute,
    refreshProfile: jest.fn(),
    signOut: jest.fn(),
    profileOffline: false,
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('RootLayout', () => {
  it('shows a loading screen, not a blank one, while the session and profile load', async () => {
    mockRoute = 'loading';
    await render(<RootLayout />);
    expect(screen.getByText('Loading')).toBeTruthy();
    expect(screen.getByRole('progressbar')).toBeTruthy();
    expect(screen.queryByText('NAVIGATION')).toBeNull();
  });
  it('hides the splash screen so the loading screen is visible', async () => {
    mockRoute = 'loading';
    await render(<RootLayout />);
    expect(mockHideAsync).toHaveBeenCalled();
  });
  it('shows the app navigation once loaded', async () => {
    mockRoute = 'app';
    await render(<RootLayout />);
    expect(screen.getByText('NAVIGATION')).toBeTruthy();
    expect(screen.queryByText('Loading')).toBeNull();
  });
  it('shows the account error screen with a retry', async () => {
    mockRoute = 'error';
    await render(<RootLayout />);
    expect(screen.getByText('Your account could not be loaded.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByText('NAVIGATION')).toBeNull();
  });
});
