import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { useTabBarSpace } from '@/components/navigation';
import { EmptyState, ErrorState, LoadingState, SearchInput } from '@/components/common';
import { PlantRow, SortMenu } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { useFarm } from '@/features/farm';
import {
  CARE_NEEDS,
  CATEGORY_LABELS,
  filterCatalog,
  SORT_MODES_BY_SCOPE,
  usePlantSortMode,
  usePlants,
  useSortContext,
  useSortedPlants,
} from '@/features/plants';
import type { CareNeedId } from '@/features/plants';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Plant, PlantCategory } from '@/types';
const CATEGORIES = Object.keys(CATEGORY_LABELS) as PlantCategory[];
export default function PlantCatalogScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);
  // Where the search field ends, and whether the page has scrolled past it.
  const searchBottom = useRef(0);
  const [pastSearch, setPastSearch] = useState(false);
  const goToSearch = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    searchRef.current?.focus();
  };
  const [category, setCategory] = useState<PlantCategory | null>(null);
  const [need, setNeed] = useState<CareNeedId | null>(null);
  const { plants: searched, allPlants, loading, error, offline, reload } = usePlants(query);
  const { farm, crops } = useFarm();
  const browse = usePlantSortMode('browse');
  const sortContext = useSortContext([browse.mode], farm.location, crops);
  const sorted = useSortedPlants(filterCatalog(searched, category, need), browse.mode, sortContext);
  const openPlant = (plant: Plant) => router.push(`/plant/${plant.slug}`);
  const filtering = query.trim() !== '' || category !== null || need !== null;
  const header = (
    <View>
      <Text accessibilityRole="header" style={styles.section}>
        Browse by care need
      </Text>
      <View style={styles.tiles}>
        {CARE_NEEDS.map((n) => {
          const selected = need === n.id;
          return (
            <Pressable
              key={n.id}
              accessibilityRole="button"
              accessibilityLabel={n.label}
              accessibilityState={{ selected }}
              onPress={() => setNeed(selected ? null : n.id)}
              style={[styles.tile, selected && styles.selected]}
            >
              <View style={styles.tileIcon}>
                <Ionicons name={n.icon} size={22} color={palette.accent} />
              </View>
              <View style={styles.tileText}>
                <Text style={[styles.tileLabel, selected && styles.selectedText]}>{n.label}</Text>
                <Text style={[styles.tileCount, selected && styles.selectedText]}>
                  {allPlants.filter(n.test).length} plants
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.sectionRow}>
        <Text accessibilityRole="header" style={styles.sectionInline}>
          All plants
        </Text>
        <SortMenu modes={SORT_MODES_BY_SCOPE.browse} mode={browse.mode} onChange={browse.setMode} />
      </View>
    </View>
  );
  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <ScrollView
        ref={scrollRef}
        testID="catalog-scroll"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: tabBarSpace }}
        scrollEventThrottle={16}
        onScroll={(e) => setPastSearch(e.nativeEvent.contentOffset.y > searchBottom.current)}
      >
        <View>
          <Text accessibilityRole="header" style={styles.title}>
            Plant Catalog
          </Text>
          <Text style={styles.subtitle}>
            {allPlants.length} {allPlants.length === 1 ? 'plant' : 'plants'} to explore
          </Text>
        </View>
        <View
          style={styles.search}
          onLayout={(e) =>
            (searchBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height)
          }
        >
          <SearchInput
            inputRef={searchRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name or species"
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
        >
          {[null, ...CATEGORIES].map((c) => {
            const selected = category === c;
            const label = c ? CATEGORY_LABELS[c] : 'All';
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => setCategory(c)}
                style={[styles.chip, selected && styles.selected]}
              >
                <Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {header}
        {loading ? (
          <LoadingState message="Loading plants" />
        ) : error ? (
          <ErrorState message="Could not load plants." offline={offline} onRetry={reload} />
        ) : sorted.length === 0 ? (
          <EmptyState
            icon="search-outline"
            message={filtering ? 'No plants match your search' : 'No plants available yet'}
            hint={filtering ? 'Try a different name or filter.' : undefined}
          />
        ) : (
          sorted.map((plant) => <PlantRow key={plant.id} plant={plant} onPress={openPlant} />)
        )}
      </ScrollView>
      {pastSearch ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search plants"
          onPress={goToSearch}
          style={[styles.searchButton, { bottom: tabBarSpace - 8 }]}
        >
          <Ionicons name="search" size={24} color={palette.onAccent} />
        </Pressable>
      ) : null}
    </View>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16 },
    title: { fontSize: 26, fontWeight: '800', marginTop: 8 },
    subtitle: { fontSize: 14, opacity: 0.7, marginTop: 2 },
    search: { paddingTop: 12, paddingBottom: 4 },
    searchButton: {
      position: 'absolute',
      right: 16,
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.accent,
      elevation: 4,
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
    chipScroll: { flexGrow: 0, flexShrink: 0, marginTop: 12 },
    chips: { gap: 8, paddingBottom: 4 },
    chip: {
      paddingHorizontal: 18,
      height: 40,
      justifyContent: 'center',
      borderRadius: 20,
      backgroundColor: palette.card,
    },
    chipText: { fontSize: 15, fontWeight: '600', color: palette.cardText },
    selected: { backgroundColor: palette.accent },
    selectedText: { color: palette.onAccent },
    section: { fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 10 },
    sectionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 16,
      marginBottom: 10,
    },
    sectionInline: { fontSize: 18, fontWeight: '700' },
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      flexBasis: '48%',
      flexGrow: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: 16,
      backgroundColor: palette.card,
    },
    tileIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.background,
    },
    tileText: { flex: 1, backgroundColor: 'transparent' },
    tileLabel: { fontSize: 15, fontWeight: '700', color: palette.cardText },
    tileCount: { fontSize: 12, color: palette.cardText, opacity: 0.7 },
  });
