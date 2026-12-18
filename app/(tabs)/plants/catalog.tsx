import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useTabBarSpace } from '@/components/navigation';
import { EmptyState, ErrorState, LoadingState, SearchInput } from '@/components/common';
import { PlantCard, SortMenu } from '@/components/plants';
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

export default function PlantCatalogScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const { plants, loading, error, offline, reload } = usePlants(query);
  const { farm, crops } = useFarm();
  const browse = usePlantSortMode('browse');
  const sortContext = useSortContext([browse.mode], farm.location, crops);
  const sorted = useSortedPlants(plants, browse.mode, sortContext);
  const openPlant = (plant: Plant) => router.push(`/plants/${plant.slug}`);

  return (
    <View style={styles.container}>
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
