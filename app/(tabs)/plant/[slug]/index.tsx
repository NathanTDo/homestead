import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, EmptyState, ErrorState, LoadingState } from '@/components/common';
import {
  AddToGardenButton,
  CropProgress,
  FadeIn,
  PlantAttributeGrid,
  PlantCareContent,
  PlantDetailsHeader,
  PlantDetailsTabs,
  PlantFeaturesContent,
  PlantImage,
  type DetailTab,
} from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { MAX_ACTIVE_CROPS, canAddCrop, describeCropError, useCropProgress } from '@/features/crops';
import { useFarm } from '@/features/farm';
import { usePlantPhotos } from '@/features/photos';
import { plantAttributes, usePlant } from '@/features/plants';
import { usePlantGuidelines } from '@/features/plants/guidelineHooks';
import { useTemplates } from '@/features/templates';
import { formatDate } from '@/utils/dates';
import { type Palette, useThemedStyles } from '@/theme';
import type { FarmCrop, Plant } from '@/types';

/** The progress tab: schedule status for a planned crop, the full overview once it is scheduled. */
function ProgressTab({
  plant,
  crop,
  onComplete,
}: {
  plant: Plant;
  crop: FarmCrop;
  onComplete: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { overview, today, notes, toggleTask, addNote } = useCropProgress(crop.id);
  const { count, refresh: refreshPhotos } = usePlantPhotos(plant.id);
  // Back from the gallery, the count may have changed. The first focus is covered by the load.
  const hasFocusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) refreshPhotos();
      hasFocusedOnce.current = true;
    }, [refreshPhotos]),
  );
  if (crop.status === 'active' && overview) {
    return (
      <CropProgress
        plant={plant}
        overview={overview}
        today={today}
        notes={notes}
        onToggleTask={toggleTask}
        onViewAll={() => router.push('/calendar')}
        onAddNote={addNote}
        onComplete={onComplete}
        photoCount={count}
        onOpenPhotos={() => router.push(`/plant/${plant.slug}/photos`)}
      />
    );
  }
  return (
    <View style={styles.stack}>
      <Text style={styles.added}>
        {crop.status === 'active' ? 'Schedule created' : 'In your garden'}
      </Text>
      {crop.status === 'active' && crop.planting_date ? (
        <Text style={styles.note}>Planting on {formatDate(crop.planting_date)}</Text>
      ) : (
        <Button
          title="Set up schedule"
          onPress={() => router.push(`/plant/${plant.slug}/select-template`)}
        />
      )}
    </View>
  );
}

export default function PlantDetailsScreen() {
  const styles = useThemedStyles(createStyles);
  const { bottom } = useSafeAreaInsets();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { data: plant, loading, error, offline, reload } = usePlant(slug);
  const { crops, addCrop, removeCrop } = useFarm();
  const { templates } = useTemplates(plant?.id ?? null);
  const { data: guidelines } = usePlantGuidelines(plant?.id ?? null);
  const [picked, setPicked] = useState<DetailTab | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading) {
    return <LoadingState message="Loading plant" />;
  }
  if (error) {
    return <ErrorState message="Could not load this plant." offline={offline} onRetry={reload} />;
  }
  if (!plant) {
    return (
      <EmptyState fullScreen icon="help-circle-outline" message="That plant could not be found" />
    );
  }

  const crop = crops.find((c) => c.plant_id === plant.id);
  // Until the user picks a tab, a plant in the collection opens on its progress (crops may load late).
  const tab: DetailTab = crop ? (picked ?? 'Your Progress') : 'Information';
  const full = !canAddCrop(crops.length);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(describeCropError(e));
    } finally {
      setBusy(false);
    }
  }

  function confirmRemove() {
    if (!plant || !crop) return;
    Alert.alert('Remove from your farm?', `${plant.name} will be removed from your crops.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => run(() => removeCrop(crop.id)) },
    ]);
  }

  function confirmComplete() {
    if (!plant || !crop) return;
    Alert.alert('Mark as complete?', `${plant.name} will be archived. Its task history is kept.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Complete', onPress: () => run(() => removeCrop(crop.id)) },
    ]);
  }
  return (
    <View style={styles.screen}>
      <PlantDetailsHeader
        plantName={plant.name}
        description={plant.description}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <PlantImage plant={plant} size={200} />
        </View>
        {crop ? <PlantDetailsTabs value={tab} onChange={setPicked} /> : null}
        <FadeIn key={tab}>
          {crop && tab === 'Your Progress' ? (
            <ProgressTab plant={plant} crop={crop} onComplete={confirmComplete} />
          ) : (
            <View style={styles.stack}>
              <Text accessibilityRole="header" style={styles.name}>
                {plant.name}
              </Text>
              <PlantAttributeGrid attributes={plantAttributes(templates)} />
              {plant.description ? (
                <Text style={styles.description}>{plant.description}</Text>
              ) : null}
              <PlantCareContent guidelines={guidelines ?? []} templates={templates} />
              <PlantFeaturesContent templates={templates} />
            </View>
          )}
        </FadeIn>
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: Math.max(bottom, 16) + 20 }]}>
        {crop ? (
          <>
            <Button title="Remove" variant="link" onPress={confirmRemove} loading={busy} />
          </>
        ) : (
          <>
            <AddToGardenButton
              onPress={() => run(() => addCrop(plant.id))}
              loading={busy}
              disabled={full}
            />
            {full ? (
              <Text style={styles.note}>
                Your farm has {MAX_ACTIVE_CROPS} crops. Remove one to add another.
              </Text>
            ) : null}
          </>
        )}
        {actionError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {actionError}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    screen: { flex: 1 },
    content: { padding: 16, gap: 16 },
    hero: {
      height: 260,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.panel,
    },
    stack: { gap: 14 },
    name: { fontSize: 24, fontWeight: '700' },
    description: { fontSize: 15, lineHeight: 22, color: palette.textMuted },
    actions: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
    added: { textAlign: 'center', fontSize: 16, fontWeight: '600' },
    note: { textAlign: 'center', opacity: 0.7 },
    error: { color: palette.danger, textAlign: 'center' },
  });
