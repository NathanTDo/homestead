import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlantPhoto } from '@/features/photos';

interface Props {
  photos: PlantPhoto[];
  startIndex: number;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
}

function FullPhoto({ uri, width }: { uri: string; width: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.page, { width }]}>
      {failed ? (
        <View testID="photo-missing" accessibilityLabel="Photo unavailable">
          <Ionicons name="image-outline" size={64} color="#999" />
        </View>
      ) : (
        <Image
          source={{ uri }}
          resizeMode="contain"
          onError={() => setFailed(true)}
          style={styles.image}
        />
      )}
    </View>
  );
}

/** Full-screen photos to swipe through. Only the current photo and its neighbours are mounted. */
export function PhotoViewer({ photos, startIndex, onClose, onDelete }: Props) {
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [position, setPosition] = useState(startIndex);
  const index = Math.min(position, photos.length - 1);
  const photo = photos[index];
  if (!photo) return null; // The last photo was deleted. The screen closes the viewer.

  function confirmDelete() {
    Alert.alert(
      'Delete this photo?',
      'It will be removed from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            onDelete(photo.id).catch(() =>
              Alert.alert('Could not delete the photo', 'Please try again.'),
            ),
        },
      ],
    );
  }

  return (
    <Modal animationType="fade" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={[styles.bar, { paddingTop: top + 8 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            style={styles.button}
          >
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          <Text accessibilityRole="header" style={styles.counter}>
            {index + 1} of {photos.length}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete photo"
            onPress={confirmDelete}
            style={styles.button}
          >
            <Ionicons name="trash-outline" size={24} color="#fff" />
          </Pressable>
        </View>
        {/* Keyed by length so the list reopens at the right photo after a delete. */}
        <FlatList
          key={photos.length}
          testID="photo-pager"
          data={photos}
          keyExtractor={(p) => p.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          initialNumToRender={1}
          windowSize={3}
          maxToRenderPerBatch={1}
          removeClippedSubviews
          onMomentumScrollEnd={(e) =>
            setPosition(Math.round(e.nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item }) => <FullPhoto uri={item.uri} width={width} />}
          style={{ marginBottom: bottom }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  counter: { color: '#fff', fontSize: 16, fontWeight: '600' },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
});
