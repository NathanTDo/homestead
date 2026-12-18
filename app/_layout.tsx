import '../global.css';
import { PortalHost } from '@rn-primitives/portal';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { Button, ErrorState, LoadingState } from '@/components/common';
import { View } from '@/components/Themed';
import {
  AppThemeProvider,
  FONT_ASSETS,
  type Palette,
  type ThemeMode,
  usePalette,
  useThemeMode,
  useThemedStyles,
} from '@/theme';
import { AuthProvider, useAuth } from '@/features/auth';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

// Prevent the splash screen from auto-hiding until fonts and the auth state are ready.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FONT_ASSETS,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  if (!loaded) {
    return null;
  }

  return (
    // Swipe gestures (task rows) only work inside this root view.
    <GestureHandlerRootView style={rootStyles.root}>
      <AppThemeProvider>
        <AuthProvider>
          <RootLayoutNav />
        </AuthProvider>
      </AppThemeProvider>
    </GestureHandlerRootView>
  );
}

// Colors for screen backgrounds, headers and the tab bar, for the current look.
function buildNavigationTheme(palette: Palette, mode: ThemeMode): Theme {
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.panel,
      text: palette.text,
      border: palette.border,
      notification: palette.accent,
    },
  };
}
function RootLayoutNav() {
  const palette = usePalette();
  const { mode } = useThemeMode();
  const navigationTheme = useMemo(() => buildNavigationTheme(palette, mode), [palette, mode]);
  const styles = useThemedStyles(createStyles);
  const { route, refreshProfile, signOut, profileOffline: offline } = useAuth();

  // The loading screen below is visible, so the splash screen can go as soon as this renders.
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {route === 'loading' ? (
        // Shown while the session and profile load, so the screen is never blank.
        <View style={[styles.fullScreen, { backgroundColor: palette.background }]}>
          <LoadingState safeArea message="Loading" />
        </View>
      ) : route === 'error' ? (
        <View style={[styles.fullScreen, { backgroundColor: palette.background }]}>
          <ErrorState
            safeArea
            message="Your account could not be loaded."
            offline={offline}
            onRetry={refreshProfile}
          >
            <Button title="Sign out" variant="link" onPress={signOut} />
          </ErrorState>
        </View>
      ) : (
        // Stack.Protected redirects automatically when a guard changes, for example
        // after sign-in, sign-out, or finishing onboarding.
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={route === 'auth'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={route === 'onboarding'}>
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>
          <Stack.Protected guard={route === 'app'}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>
        </Stack>
      )}
      <PortalHost />
    </ThemeProvider>
  );
}

const rootStyles = StyleSheet.create({
  root: { flex: 1 },
});
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    fullScreen: { flex: 1 },
  });
