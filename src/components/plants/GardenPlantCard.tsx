import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';
import { PlantImage } from './PlantImage';
interface GardenPlantCardProps {
  plant: Plant;
  /** Whole percent of the current stage. */
  percent: number;
  /** Days until the harvest, or null when no harvest is scheduled. */
  harvestDays: number | null;
  /** Shown instead of the harvest line when there is no schedule, e.g. "Planned". */
  status?: string;
  onPress: (plant: Plant) => void;
  /** Called on long press, or the "Archive" accessibility action. */
  onRemove: (plant: Plant) => void;
}
/** One plant in the user's garden: photo, harvest countdown, stage progress and a chevron. */
export function GardenPlantCard({
  plant,
  percent,
  harvestDays,
  status,
  onPress,
  onRemove,
}: GardenPlantCardProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const harvest =
    harvestDays === null
      ? status
      : harvestDays <= 0
        ? 'Ready to harvest'
        : `Harvest in ~${harvestDays} ${harvestDays === 1 ? 'day' : 'days'}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={plant.name}
      accessibilityActions={[{ name: 'archive', label: 'Archive' }]}
      onAccessibilityAction={() => onRemove(plant)}
      onPress={() => onPress(plant)}
      onLongPress={() => onRemove(plant)}
      style={styles.card}
    >
      <PlantImage plant={plant} size={88} />
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={1}>
            {plant.name}
          </Text>
          {harvestDays !== null ? (
            <View style={styles.pill}>
              <Ionicons name="calendar-outline" size={14} color={palette.calendarInsideText} />
              <Text style={styles.pillText}>~{Math.max(harvestDays, 0)}d</Text>
            </View>
          ) : null}
        </View>
        {harvest ? (
          <View style={styles.line}>
            <Ionicons name="leaf-outline" size={14} color={palette.calendarInsideText} />
            <Text style={styles.harvest}>{harvest}</Text>
          </View>
        ) : null}
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`${plant.name} progress`}
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={styles.track}
        >
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
        <Text style={styles.percent}>{percent}% complete</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={palette.calendarInsideText} />
    </Pressable>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      marginBottom: 12,
      borderRadius: 20,
      backgroundColor: palette.calendarInside,
    },
    body: { flex: 1, gap: 6, backgroundColor: 'transparent' },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      backgroundColor: 'transparent',
    },
    name: { flex: 1, fontSize: 18, fontWeight: '700', color: palette.calendarInsideText },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 14,
      backgroundColor: palette.sectionItemTrack,
    },
    pillText: { fontSize: 13, fontWeight: '600', color: palette.calendarInsideText },
    line: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'transparent' },
    harvest: { fontSize: 14, color: palette.calendarInsideText, opacity: 0.8 },
    track: {
      height: 8,
      borderRadius: 4,
      overflow: 'hidden',
      backgroundColor: palette.sectionItemTrack,
    },
    fill: { height: 8, borderRadius: 4, backgroundColor: palette.calendarInsideText },
    percent: { fontSize: 13, color: palette.calendarInsideText, opacity: 0.8 },
  });
