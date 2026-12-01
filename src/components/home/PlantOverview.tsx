import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ProgressBar } from '@/components/common';
import { PlantImage } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';
import { SectionCard, createSectionBodyStyles } from './SectionCard';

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
  const body = useThemedStyles(createSectionBodyStyles);
  const [expanded, setExpanded] = useState(false);
  const canExpand = plants.length > PLANT_PREVIEW_COUNT;
  const shown = expanded ? plants : plants.slice(0, PLANT_PREVIEW_COUNT);

  return (
    <SectionCard title="Your Plants" action={{ label: 'View all', onPress: onViewAll }}>
      {plants.length === 0 ? (
        <View style={body.empty}>
          <Text style={[styles.emptyText, body.text]}>No plants on your farm yet</Text>
          <Text style={[styles.emptyHint, body.muted]}>Add plants to see them here.</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onViewAll}>
            <Text style={body.link}>Browse plants</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={body.list}>
            {shown.map((plant) => (
              <Pressable
                key={plant.id}
                accessibilityRole="button"
                accessibilityLabel={plant.name}
                onPress={() => onPressPlant(plant)}
                style={body.row}
              >
                <PlantImage plant={plant} size={56} />
                <View style={styles.rowText}>
                  <Text style={[styles.name, body.itemText]} numberOfLines={1}>
                    {plant.name}
                  </Text>
                  {/* The progress logic is not decided yet, so every bar starts empty. */}
                  <ProgressBar
                    progress={0}
                    label={`${plant.name} milestone progress`}
                    color={palette.sectionBodyAccent}
                    trackColor={palette.sectionItemTrack}
                  />
                </View>
              </Pressable>
            ))}
          </View>
          {canExpand ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setExpanded((value) => !value)}
              style={styles.more}
            >
              <Text style={body.link}>
                {expanded ? 'Show less' : `Show more (${plants.length - PLANT_PREVIEW_COUNT})`}
              </Text>
            </Pressable>
          ) : null}
        </>
      )}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  rowText: { backgroundColor: 'transparent', flex: 1, gap: 8 },
  name: { fontSize: 16, fontWeight: '500' },
  more: { alignItems: 'center', paddingBottom: 12 },
  emptyText: { fontSize: 16 },
  emptyHint: { fontSize: 14 },
});
