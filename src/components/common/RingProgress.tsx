import { StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';

interface RingProgressProps {
  /** 0 to 100. Values outside that range are clamped. */
  progress: number;
  label: string;
  valueText: string;
  /** Shown in the middle. */
  children?: string;
  color: string;
  trackColor: string;
  size?: number;
  thickness?: number;
}

/**
 * A circular progress bar that fills clockwise from the top. No SVG library is installed, so each
 * half of the ring is a clipped circle whose half-colored border is rotated into place.
 */
export function RingProgress({
  progress,
  label,
  valueText,
  children,
  color,
  trackColor,
  size = 64,
  thickness = 7,
}: RingProgressProps) {
  const percent = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
  const half = size / 2;
  const circle = {
    position: 'absolute' as const,
    width: size,
    height: size,
    borderRadius: half,
    borderWidth: thickness,
    borderColor: 'transparent',
    borderTopColor: color,
    borderRightColor: color,
    backgroundColor: 'transparent',
  };
  // Rotation -135 hides the arc in the right half, 45 fills it. The left half goes 45 to -135.
  const rightAngle = -135 + (Math.min(percent, 50) / 50) * 180;
  const leftAngle = 45 + ((Math.max(percent, 50) - 50) / 50) * 180;
  const track = {
    position: 'absolute' as const,
    width: size,
    height: size,
    borderRadius: half,
    borderWidth: thickness,
    borderColor: trackColor,
  };
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent), text: valueText }}
      style={[styles.box, { width: size, height: size }]}
    >
      <View style={track} />
      <View style={[styles.clip, { left: half, width: half, height: size }]}>
        <View style={[circle, { left: -half, transform: [{ rotate: `${rightAngle}deg` }] }]} />
      </View>
      <View style={[styles.clip, { left: 0, width: half, height: size }]}>
        <View style={[circle, { left: 0, transform: [{ rotate: `${leftAngle}deg` }] }]} />
      </View>
      {children ? <Text style={[styles.center, { color }]}>{children}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  clip: { position: 'absolute', top: 0, overflow: 'hidden', backgroundColor: 'transparent' },
  center: { fontSize: 14, fontWeight: '700', backgroundColor: 'transparent' },
});
