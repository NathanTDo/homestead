import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';

/** How long the bar takes to move to a new value. */
export const PROGRESS_ANIMATION_MS = 300;

interface ProgressBarProps {
  /** How far along, from 0 (empty) to 100 (full). Values outside that range are clamped. */
  progress?: number;
  /** Read out by screen readers, e.g. "Kale milestone progress". */
  label: string;
  /** Read out with the value instead of the bare percentage, e.g. "3 of 5 tasks completed". */
  valueText?: string;
  color?: string;
  /** The empty part of the bar. The default suits the dark green background. */
  trackColor?: string;
}

/**
 * A thin horizontal bar that fills from the left. It slides to a new value. A new value that
 * arrives mid-slide starts from where the bar is, so quick changes do not queue up animations.
 */
export function ProgressBar({
  progress = 0,
  label,
  valueText,
  color,
  trackColor,
}: ProgressBarProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const percent = Number.isFinite(progress) ? Math.min(100, Math.max(0, Math.round(progress))) : 0;
  const width = useSharedValue(percent);
  useEffect(() => {
    width.value = withTiming(percent, { duration: PROGRESS_ANIMATION_MS });
  }, [percent, width]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: percent,
        text: valueText ?? `${percent} percent`,
      }}
      style={[styles.track, { backgroundColor: trackColor ?? palette.border }]}
    >
      <Animated.View
        testID="progress-fill"
        style={[styles.fill, { backgroundColor: color ?? palette.accent }, fillStyle]}
      />
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    track: {
      height: 8,
      borderRadius: 4,
      overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: 4 },
  });
