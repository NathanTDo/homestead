import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorState, LoadingState } from '@/components/common';
import { useTabBarSpace } from '@/components/navigation';
import { GardenPlantCard, GardenProgressCard, SortMenu } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { useFarm } from '@/features/farm';
import { SEASONS } from '@/features/onboarding/survey';
import { usePlantProgress } from '@/features/tasks';
import {
  daysUntil,
  filterBySeason,
  gardenProgress,
  SORT_MODES_BY_SCOPE,
  usePlantSortMode,
  usePlantsByIds,
  useSortContext,
  useSortedPlants,
} from '@/features/plants';
import { usePalette, useThemedStyles, type Palette } from '@/theme';
import type { Plant, Season } from '@/types';
import { todayIso } from '@/utils/dates';

/** The user's own plants. The catalog is only reachable through "Add Plant". */
export default function PlantsScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { farm, crops, removeCrop } = useFarm();
  const { plants, loading, error, offline, reload } = usePlantsByIds(crops.map((c) => c.plant_id));
  const sort = usePlantSortMode('crops');
  // Seasons and harvest dates are needed for the season tabs and the countdowns, whatever the sort.
  const sortContext = useSortContext([sort.mode, 'season', 'harvest'], farm.location, crops);
  const { progressByPlant } = usePlantProgress();
  const [season, setSeason] = useState<Season | null>(null);
  const today = todayIso();
  const sorted = useSortedPlants(
    filterBySeason(plants, season, sortContext.plantSeasons),
    sort.mode,
    sortContext,
  );
  const progress = gardenProgress(crops, progressByPlant);
  const statusOf = (plant: Plant) => {
    const status = crops.find((crop) => crop.plant_id === plant.id)?.status;
    return status === 'planned' ? 'Planned' : undefined;
  };
  const confirmRemove = (plant: Plant) => {
    const crop = crops.find((c) => c.plant_id === plant.id);
    if (!crop) return;
    Alert.alert(`Archive ${plant.name}?`, 'Completed tasks are kept.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: () =>
          removeCrop(crop.id).catch(() => Alert.alert('Could not archive the plant. Try again.')),
      },
    ]);
  };
  const addPlant = () => router.navigate('/catalog');
  const empty = crops.length === 0;

  return (
    // This screen has no header, so it keeps its content below the status bar / notch itself.
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>
          My Garden
        </Text>
        <SortMenu
          name="your plants"
          mode={sort.mode}
          onChange={sort.setMode}
          modes={SORT_MODES_BY_SCOPE.crops}
        />
      </View>
      {empty ? (
        <EmptyGarden onAdd={addPlant} />
      ) : loading ? (
        <LoadingState message="Loading your plants" />
      ) : error ? (
        <ErrorState message="Could not load your plants." offline={offline} onRetry={reload} />
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(plant) => plant.id}
          contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace }]}
          ListHeaderComponent={
            <View>
              <SeasonTabs season={season} onChange={setSeason} />
              <GardenProgressCard {...progress} />
            </View>
          }
          ListEmptyComponent={<Text style={styles.noMatch}>No plants for this season.</Text>}
          renderItem={({ item }) => {
            const harvestDate = sortContext.harvestDates?.get(item.id);
            return (
              <GardenPlantCard
                plant={item}
                percent={progressByPlant?.get(item.id)?.percent ?? 0}
                harvestDays={harvestDate ? daysUntil(harvestDate, today) : null}
                status={statusOf(item)}
                onRemove={confirmRemove}
                onPress={(plant) => router.push(`/plant/${plant.slug}`)}
              />
            );
          }}
          ListFooterComponent={<AddPlantButton onPress={addPlant} />}
        />
      )}
    </View>
  );
}

const SEASON_LABELS: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
};
/** All Plants, then one tab per season. A season shows the plants that can grow in it. */
function SeasonTabs({
  season,
  onChange,
}: {
  season: Season | null;
  onChange: (season: Season | null) => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {[null, ...SEASONS].map((value) => {
        const selected = season === value;
        const label = value ? SEASON_LABELS[value] : 'All Plants';
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onChange(value)}
            style={[styles.tab, selected && styles.tabSelected]}
          >
            <Text style={styles.tabText}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
function AddPlantButton({ onPress }: { onPress: () => void }) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add Plant"
      onPress={onPress}
      style={styles.add}
    >
      <Ionicons name="add" size={22} color={palette.onSurface} />
      <Text style={styles.addText}>Add Plant</Text>
    </Pressable>
  );
}

function EmptyGarden({ onAdd }: { onAdd: () => void }) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.empty}>
      <Ionicons name="leaf-outline" size={64} color={palette.textMuted} />
      <Text style={styles.emptyTitle}>Your garden is waiting to grow.</Text>
      <Text style={styles.emptyHint}>Start building your garden by adding your first plant.</Text>
      <AddPlantButton onPress={onAdd} />
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    add: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 52,
      alignSelf: 'stretch',
      marginTop: 6,
      borderRadius: 999,
      backgroundColor: palette.surface,
    },
    addText: { fontSize: 16, fontWeight: '600', color: palette.onSurface },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
    emptyTitle: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
    tabs: {
      flexDirection: 'row',
      padding: 4,
      marginBottom: 16,
      borderRadius: 20,
      backgroundColor: palette.calendarInside,
    },
    tab: {
      flex: 1,
      minHeight: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 16,
    },
    tabSelected: { backgroundColor: palette.sectionItemTrack },
    tabText: { fontSize: 14, fontWeight: '600', color: palette.calendarInsideText },
    emptyHint: { textAlign: 'center', opacity: 0.7, marginBottom: 12 },
  });

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  title: { fontSize: 30, fontWeight: '700' },
  list: { paddingTop: 4 },
  noMatch: { textAlign: 'center', opacity: 0.7, marginTop: 8 },
});
