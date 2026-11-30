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
