import { StyleSheet } from 'react-native';
import { View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';

interface ProgressBarProps {
  /** How far along, from 0 (empty) to 1 (full). Values outside that range are clamped. */
  progress?: number;
  /** Read out by screen readers, e.g. "Kale milestone progress". */
  label: string;
  color?: string;
  /** The empty part of the bar. The default suits the dark green background. */
  trackColor?: string;
}

/** A thin horizontal bar that fills from the left. */
export function ProgressBar({ progress = 0, label, color, trackColor }: ProgressBarProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const percent = Math.round(clamped * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: trackColor ?? palette.border }]}
    >
      <View
        testID="progress-fill"
        style={[styles.fill, { width: `${percent}%`, backgroundColor: color ?? palette.accent }]}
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
