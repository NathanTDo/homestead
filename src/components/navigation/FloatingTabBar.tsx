import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

/** The route shown as its own round button, apart from the main bar. */
export const SEPARATE_ROUTE = 'profile';

/** Screens in the tab navigator that have no button in the bar. Settings opens from the home screen. */
export const HIDDEN_ROUTES: readonly string[] = ['settings'];

const BUTTON_SIZE = 56;
const BAR_SIZE = 72;
const BUTTON_GAP = 10;
const TOP_GAP = 8;
const MIN_BOTTOM_GAP = 24;
const SIDE_GAP = 20;
/** Room left between the last piece of content and the bars. */
const CONTENT_GAP = 16;

/**
 * How much space a screen should leave at the bottom, so its last content can scroll up above
 * the floating bars. Use it as the bottom padding of a screen's scroll content.
 */
export function useTabBarSpace(): number {
  const { bottom } = useSafeAreaInsets();
  return BAR_SIZE + TOP_GAP + Math.max(bottom, MIN_BOTTOM_GAP) + CONTENT_GAP;
}

/**
 * The app's tab bar: a rounded bar with a round button for each main tab, and a separate round
 * button for the profile. Both sit together in the middle of the screen and float over it in the
 * same light color as the calendar, with nothing behind them.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const renderButton = (route: (typeof state.routes)[number]) => {
    const { options } = descriptors[route.key];
    const focused = state.routes[state.index]?.key === route.key;
    const color = focused ? palette.navSelectedIcon : palette.navIcon;

    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };
    const onLongPress = () => emitter.emit({ type: 'tabLongPress', target: route.key });

    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={options.tabBarAccessibilityLabel ?? options.title ?? route.name}
        testID={options.tabBarButtonTestID}
        onPress={onPress}
        onLongPress={onLongPress}
        style={[styles.button, focused && styles.buttonFocused]}
      >
        {options.tabBarIcon?.({ focused, color, size: 28 })}
        {options.tabBarBadge !== undefined ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{options.tabBarBadge}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  const visible = state.routes.filter((route) => !HIDDEN_ROUTES.includes(route.name));
  const mainRoutes = visible.filter((route) => route.name !== SEPARATE_ROUTE);
  const separateRoutes = visible.filter((route) => route.name === SEPARATE_ROUTE);

  return (
    // `box-none` lets touches in the gaps around the bar reach the screen underneath.
    <View
      pointerEvents="box-none"
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_GAP) }]}
    >
      <View testID="tab-bar" role="tablist" style={styles.bar}>
        {mainRoutes.map(renderButton)}
      </View>
      {separateRoutes.length > 0 ? (
        <View testID="tab-bar-separate" role="tablist" style={[styles.bar, styles.roundBar]}>
          {separateRoutes.map(renderButton)}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    // The bars float over the screen: there is no background behind them, only the bars.
    container: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      // The bars sit together in the middle of the screen.
      justifyContent: 'center',
      gap: 12,
      paddingHorizontal: SIDE_GAP,
      paddingTop: TOP_GAP,
      backgroundColor: 'transparent',
    },
    // The navigation color, as wide as its buttons need.
    bar: {
      height: BAR_SIZE,
      borderRadius: BAR_SIZE / 2,
      backgroundColor: palette.nav,
      flexDirection: 'row',
      alignItems: 'center',
      gap: BUTTON_GAP,
      paddingHorizontal: 10,
    },
    // The profile button is a circle: the same height as the bar, and as wide.
    roundBar: { width: BAR_SIZE, justifyContent: 'center', paddingHorizontal: 0 },
    button: {
      width: BUTTON_SIZE,
      height: BUTTON_SIZE,
      borderRadius: BUTTON_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonFocused: { backgroundColor: palette.navSelected },
    badge: {
      position: 'absolute',
      top: -2,
      right: -6,
      minWidth: 18,
      height: 16,
      paddingHorizontal: 4,
      borderRadius: 8,
      backgroundColor: palette.navSelected,
      borderWidth: 1,
      borderColor: palette.nav,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: { color: palette.navSelectedIcon, fontSize: 10, fontWeight: 'bold' },
  });
