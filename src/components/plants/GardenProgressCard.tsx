import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
const SIZE = 104;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
interface GardenProgressCardProps {
  percent: number;
  growing: number;
  total: number;
}
/** The garden's overall progress: a ring with the percent, and how many plants are growing. */
export function GardenProgressCard({ percent, growing, total }: GardenProgressCardProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View
      accessible
      accessibilityLabel={`Garden progress ${percent} percent. ${growing} of ${total} plants growing`}
      style={styles.card}
    >
      <View style={styles.ring}>
        <Svg width={SIZE} height={SIZE} style={styles.svg}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={palette.sectionItemTrack}
            strokeWidth={STROKE}
            fill="none"
          />
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={palette.calendarInsideText}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${(CIRCUMFERENCE * percent) / 100} ${CIRCUMFERENCE}`}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>
        <Ionicons name="leaf-outline" size={20} color={palette.calendarInsideText} />
        <Text style={styles.percent}>{percent}%</Text>
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>Garden Progress</Text>
        <Text style={styles.detail}>
          {growing} of {total} {total === 1 ? 'plant' : 'plants'} growing
        </Text>
      </View>
    </View>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 20,
      padding: 16,
      marginBottom: 16,
      borderRadius: 24,
      backgroundColor: palette.calendarInside,
    },
    ring: {
      width: SIZE,
      height: SIZE,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    svg: { position: 'absolute' },
    percent: { fontSize: 24, fontWeight: '700', color: palette.calendarInsideText },
    text: { flex: 1, backgroundColor: 'transparent' },
    title: { fontSize: 20, fontWeight: '700', color: palette.calendarInsideText },
    detail: { fontSize: 14, marginTop: 6, color: palette.calendarInsideText, opacity: 0.75 },
  });
