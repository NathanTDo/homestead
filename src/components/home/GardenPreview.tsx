import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { EMPTY_PROGRESS, isHarvestSoon, type TaskProgress } from '@/features/tasks';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';
import { PlantPreviewCard } from './PlantPreviewCard';

interface GardenPreviewProps {
  /** The farm's plants, in the order to show them. */
  plants: readonly Plant[];
  /** Task progress by plant id. Null while it is loading or could not be loaded. */
  progressByPlant?: ReadonlyMap<string, TaskProgress> | null;
  /** "YYYY-MM-DD" of today, for "harvest soon". */
  today: string;
  onPressPlant: (plant: Plant) => void;
  /** Opens the full plant list. */
  onViewAll: () => void;
}

/** The home screen's "Your Garden" card: a row of plants that scrolls sideways. */
export function GardenPreview({
  plants,
  progressByPlant = null,
  today,
  onPressPlant,
  onViewAll,
}: GardenPreviewProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Your Garden
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View all"
          hitSlop={8}
          onPress={onViewAll}
          style={styles.action}
        >
          <Text style={styles.actionText}>View all</Text>
          <Ionicons name="arrow-forward" size={16} color={palette.sectionBodyText} />
        </Pressable>
      </View>
      {plants.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No plants on your farm yet</Text>
          <Text style={styles.emptyHint}>Add plants to see them here.</Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {plants.map((plant) => (
            <PlantPreviewCard
              key={plant.id}
              plant={plant}
              harvestSoon={isHarvestSoon(progressByPlant?.get(plant.id) ?? EMPTY_PROGRESS, today)}
              onPress={() => onPressPlant(plant)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    card: { marginTop: 16, padding: 16, borderRadius: 24, backgroundColor: palette.sectionBody },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 12,
    },
    title: { fontSize: 20, fontWeight: '600', color: palette.sectionBodyText },
    action: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    actionText: {
      fontSize: 14,
      fontWeight: '600',
      color: palette.sectionBodyText,
      textDecorationLine: 'underline',
    },
    row: { gap: 10 },
    empty: { alignItems: 'center', paddingVertical: 12, gap: 6 },
    emptyText: { fontSize: 16, color: palette.sectionBodyText },
    emptyHint: { fontSize: 14, color: palette.sectionBodyText, opacity: 0.6 },
  });
