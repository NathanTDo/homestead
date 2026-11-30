import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ProgressBar } from '@/components/common';
import { PlantImage } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';

/** How many plants show before "Show more" is tapped. */
export const PLANT_PREVIEW_COUNT = 3;

interface PlantOverviewProps {
  /** The farm's plants, in the order to show them. */
  plants: readonly Plant[];
  onPressPlant: (plant: Plant) => void;
  /** Opens the full plant list. */
  onViewAll: () => void;
}

/** The home screen's "Your Plants" section: a few plants, each with a progress bar. */
export function PlantOverview({ plants, onPressPlant, onViewAll }: PlantOverviewProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const [expanded, setExpanded] = useState(false);
  const canExpand = plants.length > PLANT_PREVIEW_COUNT;
  const shown = expanded ? plants : plants.slice(0, PLANT_PREVIEW_COUNT);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Your Plants
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onViewAll}>
          <Text style={styles.link}>View all</Text>
        </Pressable>
      </View>

      {plants.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No plants on your farm yet</Text>
          <Text style={styles.emptyHint}>Add plants to see them here.</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onViewAll}>
            <Text style={styles.link}>Browse plants</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {shown.map((plant, index) => (
            <Pressable
              key={plant.id}
              accessibilityRole="button"
              accessibilityLabel={plant.name}
              onPress={() => onPressPlant(plant)}
              style={[styles.row, index > 0 && styles.rowDivider]}
            >
              <PlantImage plant={plant} size={56} />
              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>
                  {plant.name}
                </Text>
                {/* The progress logic is not decided yet, so every bar starts empty. */}
                <ProgressBar
                  progress={0}
                  label={`${plant.name} milestone progress`}
                  color={palette.cardAccent}
                  trackColor={palette.cardTrack}
                />
              </View>
            </Pressable>
          ))}
          {canExpand ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setExpanded((value) => !value)}
              style={styles.more}
            >
              <Text style={styles.link}>
                {expanded ? 'Show less' : `Show more (${plants.length - PLANT_PREVIEW_COUNT})`}
              </Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: {
      marginTop: 16,
      padding: 14,
      borderRadius: 16,
      // The same light card color as the calendar.
      backgroundColor: palette.card,
    },
    header: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    title: { fontSize: 18, fontWeight: '600', color: palette.cardText },
    link: {
      fontSize: 14,
      fontWeight: '600',
      color: palette.cardText,
      textDecorationLine: 'underline',
    },
    row: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
    },
    rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.cardDivider },
    rowText: { backgroundColor: 'transparent', flex: 1, gap: 8 },
    name: { fontSize: 16, fontWeight: '500', color: palette.cardText },
    more: { alignItems: 'center', paddingTop: 10 },
    empty: { backgroundColor: 'transparent', alignItems: 'center', paddingVertical: 12, gap: 6 },
    emptyText: { fontSize: 16, color: palette.cardText },
    emptyHint: { fontSize: 14, color: palette.cardText, opacity: 0.6 },
  });
