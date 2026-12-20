import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

const BUTTON_HEIGHT = 48;
const BAR_PADDING = 6;
const MIN_BOTTOM_GAP = 4;
/** Room left between the last piece of content and the bar. */
const CONTENT_GAP = 16;
/**
 * How much space a screen should leave at the bottom, so its last content can scroll up above
 * the bar. Use it as the bottom padding of a screen's scroll content.
 */
export function useTabBarSpace(): number {
  const { bottom } = useSafeAreaInsets();
  return BUTTON_HEIGHT + BAR_PADDING + Math.max(bottom, MIN_BOTTOM_GAP) + CONTENT_GAP;
}

/**
 * The app's tab bar: one bar across the bottom of the screen, with an icon and the tab name for
 * each tab, in the same light color as the calendar. It sits over the bottom of the screen, so
 * screens leave room for it with `useTabBarSpace`.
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
        {options.tabBarIcon?.({ focused, color, size: 24 })}
        <Text style={[styles.label, { color }]} numberOfLines={1}>
          {options.title ?? route.name}
        </Text>
        {options.tabBarBadge !== undefined ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{options.tabBarBadge}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View
      testID="tab-bar"
      role="tablist"
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_GAP) }]}
    >
      {state.routes.map(renderButton)}
    </View>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    // The navigation color, across the whole width, down to the bottom edge of the screen.
    bar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      paddingHorizontal: 8,
      paddingTop: BAR_PADDING,
      backgroundColor: palette.nav,
    },
    button: {
      flex: 1,
      height: BUTTON_HEIGHT,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { fontSize: 11, fontWeight: '600' },
    buttonFocused: { backgroundColor: palette.navSelected },
    badge: {
      position: 'absolute',
      top: -2,
      right: 8,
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
