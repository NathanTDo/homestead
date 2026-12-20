import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorState, LoadingState } from '@/components/common';
import { useTabBarSpace } from '@/components/navigation';
import { CollectionPlantCard, SortMenu } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { useFarm } from '@/features/farm';
import {
  SORT_MODES_BY_SCOPE,
  usePlantSortMode,
  usePlantsByIds,
  useSortContext,
  useSortedPlants,
} from '@/features/plants';
import { usePalette, useThemedStyles, type Palette } from '@/theme';
import type { Plant } from '@/types';

/** The user's own plants. The catalog is only reachable through "Add Plant". */
export default function PlantsScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { farm, crops, removeCrop } = useFarm();
  const { plants, loading, error, offline, reload } = usePlantsByIds(crops.map((c) => c.plant_id));
  const sort = usePlantSortMode('crops');
  const sortContext = useSortContext([sort.mode], farm.location, crops);
  const sorted = useSortedPlants(plants, sort.mode, sortContext);
  const statusOf = (plant: Plant) => {
    const status = crops.find((crop) => crop.plant_id === plant.id)?.status;
    return status === 'active' ? 'Growing' : status === 'planned' ? 'Planned' : undefined;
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
  const addPlant = () => router.push('/plants/catalog');
  const empty = crops.length === 0;

  return (
    // This screen has no header, so it keeps its content below the status bar / notch itself.
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Text accessibilityRole="header" style={styles.title}>
        My Garden
      </Text>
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
            <View style={styles.summaryRow}>
              <Text style={styles.summary}>
                {plants.length} {plants.length === 1 ? 'plant' : 'plants'} in your collection
              </Text>
              <SortMenu
                name="your plants"
                mode={sort.mode}
                onChange={sort.setMode}
                modes={SORT_MODES_BY_SCOPE.crops}
              />
            </View>
          }
          renderItem={({ item }) => (
            <CollectionPlantCard
              plant={item}
              status={statusOf(item)}
              onRemove={confirmRemove}
              onPress={(plant) => router.push(`/plant/${plant.slug}`)}
            />
          )}
          ListFooterComponent={<AddPlantButton onPress={addPlant} />}
        />
      )}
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
    emptyHint: { textAlign: 'center', opacity: 0.7, marginBottom: 12 },
  });

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center', marginVertical: 12 },
  list: { paddingTop: 4 },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summary: { opacity: 0.7 },
});
