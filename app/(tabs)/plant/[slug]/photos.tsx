import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Linking, StyleSheet, useWindowDimensions } from 'react-native';
import { Button, EmptyState, ErrorState, LoadingState } from '@/components/common';
import { PhotoThumb, PhotoViewer } from '@/components/photos';
import { PlantDetailsHeader } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import { DENIED_MESSAGE, pickPhotos, UNAVAILABLE_MESSAGE, usePlantPhotos } from '@/features/photos';
import { usePlant } from '@/features/plants';

const COLUMNS = 3;
const GAP = 4;
const PADDING = 16;

/** The photos a user has added for one plant. They stay on this device. */
export default function PlantPhotosScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { data: plant, loading, error, offline, reload } = usePlant(slug);
  const gallery = usePlantPhotos(plant?.id ?? null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const size = Math.floor((width - PADDING * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(`/plant/${slug}`);
  }

  async function addPhotos() {
    setMessage(null);
    setAdding(true);
    try {
      const picked = await pickPhotos();
      if (picked.status === 'denied') {
        Alert.alert('Photo access is off', DENIED_MESSAGE, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
      } else if (picked.status === 'unavailable') {
        setMessage(UNAVAILABLE_MESSAGE);
      } else if (picked.status === 'picked') {
        const { failed } = await gallery.add(picked.assets);
        if (failed > 0) {
          setMessage(`${failed} ${failed === 1 ? 'photo' : 'photos'} could not be added.`);
        }
      }
    } catch {
      setMessage('Could not save your photos. Try again.');
    } finally {
      setAdding(false);
    }
  }

  const header = (
    <PlantDetailsHeader
      plantName={plant ? `${plant.name} photos` : 'Photos'}
      description={null}
      onBack={goBack}
      hideShare
    />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <LoadingState message="Loading plant" />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.screen}>
        {header}
        <ErrorState message="Could not load this plant." offline={offline} onRetry={reload} />
      </View>
    );
  }
  if (!plant) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState icon="help-circle-outline" message="That plant could not be found" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}
      {gallery.loading ? (
        <LoadingState message="Loading photos" />
      ) : gallery.error ? (
        <ErrorState message="Could not load your photos." onRetry={gallery.reload} />
      ) : (
        <>
          {message ? (
            <Text accessibilityRole="alert" style={styles.message}>
              {message}
            </Text>
          ) : null}
          {gallery.count === 0 ? (
            <EmptyState
              icon="images-outline"
              message="No photos yet"
              hint="Photos stay on this device only."
              action={{ label: 'Add photos', onPress: addPhotos }}
            />
          ) : (
            <>
              <View style={styles.add}>
                <Button title="Add photos" onPress={addPhotos} loading={adding} />
              </View>
              <FlatList
                data={gallery.photos}
                keyExtractor={(p) => p.id}
                numColumns={COLUMNS}
                // With columns, the list asks for the height of a row, not of a photo.
                getItemLayout={(_, row) => ({
                  length: size + GAP,
                  offset: (size + GAP) * row,
                  index: row,
                })}
                initialNumToRender={18}
                maxToRenderPerBatch={18}
                windowSize={5}
                removeClippedSubviews
                contentContainerStyle={styles.grid}
                columnWrapperStyle={styles.row}
                renderItem={({ item, index }) => (
                  <PhotoThumb
                    uri={item.uri}
                    size={size}
                    label={`Photo ${index + 1} of ${gallery.count}`}
                    onPress={() => setViewing(index)}
                  />
                )}
              />
            </>
          )}
        </>
      )}
      {viewing !== null && gallery.count > 0 ? (
        <PhotoViewer
          photos={gallery.photos}
          startIndex={Math.min(viewing, gallery.count - 1)}
          onClose={() => setViewing(null)}
          onDelete={gallery.remove}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  add: { paddingHorizontal: PADDING, paddingBottom: 8 },
  grid: { paddingHorizontal: PADDING, paddingBottom: 32 },
  row: { gap: GAP, marginBottom: GAP },
  message: { textAlign: 'center', paddingHorizontal: PADDING, paddingBottom: 8 },
});
