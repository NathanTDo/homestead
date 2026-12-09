import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { PlantImage, SortMenu } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import type { PlantSortMode } from '@/features/plants';
import { EMPTY_PROGRESS, type TaskProgress } from '@/features/tasks/logic';
import { usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';
import { MilestoneProgress } from './MilestoneProgress';
import { SectionCard, createSectionBodyStyles } from './SectionCard';

/** How many plants show before "Show more" is tapped. */
export const PLANT_PREVIEW_COUNT = 3;

interface PlantOverviewProps {
  /** The farm's plants, in the order to show them. */
  plants: readonly Plant[];
  /** Task progress by plant id. Null while it is loading or could not be loaded. */
  progressByPlant?: ReadonlyMap<string, TaskProgress> | null;
  onPressPlant: (plant: Plant) => void;
  /** Opens the full plant list. */
  onViewAll: () => void;
  /** The current sort and how to change it. No sort button without it. */
  sort?: { mode: PlantSortMode; onChange: (mode: PlantSortMode) => void };
}

/** The home screen's "Your Plants" section: a few plants, each with a progress bar. */
export function PlantOverview({
  plants,
  progressByPlant = null,
  onPressPlant,
  onViewAll,
  sort,
}: PlantOverviewProps) {
  const palette = usePalette();
  const body = useThemedStyles(createSectionBodyStyles);
  const [expanded, setExpanded] = useState(false);
  const canExpand = plants.length > PLANT_PREVIEW_COUNT;
  const shown = expanded ? plants : plants.slice(0, PLANT_PREVIEW_COUNT);

  return (
    <SectionCard
      title="Your Plants"
      action={{ label: 'View all', onPress: onViewAll }}
      trailing={
        sort ? (
          <SortMenu
            name="your plants"
            mode={sort.mode}
            onChange={sort.onChange}
            color={palette.sectionLabelText}
          />
        ) : null
      }
    >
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
                  <MilestoneProgress
                    label={`${plant.name} milestone progress`}
                    progress={
                      progressByPlant ? (progressByPlant.get(plant.id) ?? EMPTY_PROGRESS) : null
                    }
                    textColor={palette.sectionItemText}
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
