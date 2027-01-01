import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import { View } from '@/components/Themed';
import { usePalette } from '@/theme';

interface Props {
  uri: string;
  size: number;
  label: string;
  onPress: () => void;
}

/** A square thumbnail. A photo that cannot be read shows a placeholder and can still be opened. */
export function PhotoThumb({ uri, size, label, onPress }: Props) {
  const palette = usePalette();
  const [failed, setFailed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ width: size, height: size }}
    >
      {failed ? (
        <View
          testID="photo-missing"
          style={[styles.fill, { backgroundColor: palette.panel }]}
          accessibilityLabel="Photo unavailable"
        >
          <Ionicons name="image-outline" size={28} color={palette.textMuted} />
        </View>
      ) : (
        <Image
          testID="photo-image"
          source={{ uri }}
          resizeMode="cover"
          resizeMethod="resize"
          onError={() => setFailed(true)}
          style={styles.fill}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
