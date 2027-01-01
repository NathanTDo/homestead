// Jest setup file.
// Screens read safe area insets, which need a provider on a real device. In tests they get zeros.
/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
// The saved light/dark choice is kept in AsyncStorage, which needs a native module. Tests use
// the library's in-memory version.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Swipe gestures need native modules. The library ships a mock for tests.
require('react-native-gesture-handler/jestSetup');
// The swipeable row needs real gestures and animations, which Jest does not run. Tests render
// its content and call its `onSwipeableOpen` directly, as a finished swipe would.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  const Swipeable = ({ children, testID, onSwipeableOpen }: Record<string, any>) =>
    React.createElement(View, { testID: testID ?? 'swipeable', onSwipeableOpen }, children);
  return { __esModule: true, default: Swipeable, SwipeDirection: { LEFT: 'left', RIGHT: 'right' } };
});

// Reanimated needs native code for its worklets. Tests use the libraries' mocks. Reanimated's
// mock loads the real module first, so the CSS animation hookup, which throws in Jest, is skipped.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
// The package resolves to its built files, and its mock to its sources, so both are covered.
jest.mock('react-native-reanimated/lib/module/css/native/proxy', () => ({
  ...jest.requireActual('react-native-reanimated/lib/module/css/native/proxy'),
  setCSSEventHandler: () => {},
}));
jest.mock('react-native-reanimated/src/css/native/proxy', () => ({
  ...jest.requireActual('react-native-reanimated/src/css/native/proxy'),
  setCSSEventHandler: () => {},
}));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Jest does not load .env. Suites that import the Supabase client only need these to exist; no test calls the network.
process.env.EXPO_PUBLIC_SUPABASE_URL ??= 'http://127.0.0.1:54321';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??= 'test-anon-key';
