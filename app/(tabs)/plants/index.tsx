import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/navigation';
import { EmptyState, ErrorState, LoadingState, SearchInput } from '@/components/common';
import { PlantCard, SortMenu, YourCrops } from '@/components/plants';
import { View } from '@/components/Themed';
import { useFarm } from '@/features/farm';
import {
  SORT_MODES_BY_SCOPE,
  usePlantSortMode,
  usePlants,
  useSortContext,
  useSortedPlants,
} from '@/features/plants';
import type { Plant } from '@/types';

export default function PlantsScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const { plants, allPlants, loading, error, offline, reload } = usePlants(query);
  const { farm, crops } = useFarm();
  const browse = usePlantSortMode('browse');
  const cropSort = usePlantSortMode('crops');
  const sortContext = useSortContext([browse.mode, cropSort.mode], farm.location, crops);
  const sorted = useSortedPlants(plants, browse.mode, sortContext);
  const cropPlants = useMemo(
    () =>
      crops
        .map((crop) => allPlants.find((plant) => plant.id === crop.plant_id))
        .filter((plant): plant is Plant => plant !== undefined),
    [crops, allPlants],
  );
  const sortedCrops = useSortedPlants(cropPlants, cropSort.mode, sortContext);
  const openPlant = (plant: Plant) => router.push(`/plants/${plant.slug}`);

  return (
    // This screen has no header, so it keeps its content below the status bar / notch itself.
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.search}>
        <View style={styles.searchField}>
          <SearchInput value={query} onChangeText={setQuery} placeholder="Search plants" />
        </View>
        <SortMenu modes={SORT_MODES_BY_SCOPE.browse} mode={browse.mode} onChange={browse.setMode} />
      </View>

      {loading ? (
        <LoadingState message="Loading plants" />
      ) : error ? (
        <ErrorState message="Could not load plants." offline={offline} onRetry={reload} />
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(plant) => plant.id}
          numColumns={2}
          contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <YourCrops
              plants={sortedCrops}
              onPressPlant={openPlant}
              sort={{ mode: cropSort.mode, onChange: cropSort.setMode }}
            />
          }
          renderItem={({ item }) => <PlantCard plant={item} onPress={openPlant} />}
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              message={query.trim() ? 'No plants match your search' : 'No plants available yet'}
              hint={query.trim() ? 'Try a different name.' : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  search: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 8, gap: 4 },
  searchField: { flex: 1 },
  list: { paddingHorizontal: 8, paddingBottom: 24 },
});
