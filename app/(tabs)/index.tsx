import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorState, LoadingState } from '@/components/common';
import { PlantOverview } from '@/components/home';
import { Text, View } from '@/components/Themed';
import { WeatherWidget } from '@/components/weather';
import { useFarm } from '@/features/farm';
import { usePlants } from '@/features/plants';
import type { Plant } from '@/types';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { farm, crops } = useFarm();
  const { allPlants, loading, error, offline, reload } = usePlants('');
  const location = (farm.location ?? '').trim() || null;

  const farmPlants = crops
    .map((crop) => allPlants.find((plant) => plant.id === crop.plant_id))
    .filter((plant): plant is Plant => plant !== undefined);

  return (
    <ScrollView style={{ paddingTop: insets.top }} contentContainerStyle={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Home
      </Text>
      <View style={styles.row}>
        {/* The left half is left free for upcoming home screen content. */}
        <View style={styles.half} />
        <View style={styles.half}>
          <WeatherWidget location={location} />
        </View>
      </View>
      {loading ? (
        <LoadingState fullScreen={false} message="Loading your plants" />
      ) : error ? (
        <ErrorState
          fullScreen={false}
          message="Could not load your plants."
          offline={offline}
          onRetry={reload}
        />
      ) : (
        <PlantOverview
          plants={farmPlants}
          onPressPlant={(plant) => router.push(`/plants/${plant.slug}`)}
          onViewAll={() => router.push('/plants')}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 24, paddingHorizontal: 16 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginVertical: 12 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
