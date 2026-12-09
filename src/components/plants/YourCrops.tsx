import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { MAX_ACTIVE_CROPS } from '@/features/crops';
import type { PlantSortMode } from '@/features/plants/sort';
import type { Plant } from '@/types';
import { PlantImage } from './PlantImage';
import { SortMenu } from './SortMenu';

interface YourCropsProps {
  /** The plants for the user's planned and active crops. */
  plants: readonly Plant[];
  onPressPlant: (plant: Plant) => void;
  sort: { mode: PlantSortMode; onChange: (mode: PlantSortMode) => void };
}

/** The user's selected plants with an "X / 5" counter. */
export function YourCrops({ plants, onPressPlant, sort }: YourCropsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Your Crops</Text>
        <View style={styles.right}>
          <Text accessibilityLabel={`${plants.length} of ${MAX_ACTIVE_CROPS} crops selected`}>
            {plants.length} / {MAX_ACTIVE_CROPS}
          </Text>
          <SortMenu name="your crops" mode={sort.mode} onChange={sort.onChange} />
        </View>
      </View>
      {plants.length === 0 ? (
        <Text style={styles.empty}>Add plants to get started</Text>
      ) : (
        <View style={styles.row}>
          {plants.map((plant) => (
            <Pressable
              key={plant.id}
              accessibilityRole="button"
              accessibilityLabel={plant.name}
              onPress={() => onPressPlant(plant)}
              style={styles.item}
            >
              <PlantImage plant={plant} size={56} />
              <Text style={styles.name} numberOfLines={1}>
                {plant.name}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text style={styles.browse}>Browse All</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 8, paddingBottom: 4 },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 18, fontWeight: '600' },
  empty: { opacity: 0.6, paddingHorizontal: 8, paddingTop: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: 8 },
  item: { alignItems: 'center', width: 76, paddingVertical: 4 },
  name: { fontSize: 12, marginTop: 4 },
  browse: { fontSize: 18, fontWeight: '600', paddingHorizontal: 8, paddingTop: 20 },
});
