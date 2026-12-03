import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Text } from '@/components/Themed';
import { type Palette, useThemedStyles } from '@/theme';

/** How long a notice stays before it goes away on its own. */
export const SNACKBAR_DURATION_MS = 5000;

interface SnackbarProps {
  message: string;
  /** A button at the right of the message, e.g. "Undo". */
  action?: { label: string; onPress: () => void };
  /** Called when the notice times out, so the screen can clear it. */
  onDismiss: () => void;
  /** Distance from the bottom of the screen, to sit above the tab bar. */
  bottomOffset?: number;
}

/**
 * A short notice at the bottom of the screen with an optional action. It goes away after a few
 * seconds. A new message restarts the timer, so give each notice its own `key`.
 */
export function Snackbar({ message, action, onDismiss, bottomOffset = 16 }: SnackbarProps) {
  const styles = useThemedStyles(createStyles);

  useEffect(() => {
    const timer = setTimeout(onDismiss, SNACKBAR_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutDown}
      accessibilityLiveRegion="polite"
      style={[styles.bar, { bottom: bottomOffset }]}
    >
      <Text style={styles.message}>{message}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          hitSlop={8}
          onPress={action.onPress}
          style={styles.action}
        >
          <Text style={styles.actionText}>{action.label}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    bar: {
      position: 'absolute',
      left: 16,
      right: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingLeft: 16,
      paddingRight: 8,
      borderRadius: 14,
      backgroundColor: palette.text,
      shadowColor: '#000',
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 6,
    },
    message: { flex: 1, paddingVertical: 14, fontSize: 15, color: palette.background },
    action: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
    actionText: {
      fontSize: 15,
      fontWeight: '700',
      textDecorationLine: 'underline',
      paddingHorizontal: 8,
      color: palette.background,
    },
  });
