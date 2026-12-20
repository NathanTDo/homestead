import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { describeCare } from '@/features/plants/catalog';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';
import { PlantImage } from './PlantImage';
interface PlantRowProps {
  plant: Plant;
  onPress: (plant: Plant) => void;
}
/** A catalog row: image, name, scientific name and the care line, with a chevron. */
export function PlantRow({ plant, onPress }: PlantRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const care = describeCare(plant);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={plant.name}
      onPress={() => onPress(plant)}
      style={styles.row}
    >
      <PlantImage plant={plant} size={64} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        {plant.scientific_name ? (
          <Text style={styles.scientific} numberOfLines={1}>
            {plant.scientific_name}
          </Text>
        ) : null}
        {care ? <Text style={styles.care}>{care}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={palette.text} />
    </Pressable>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      marginBottom: 10,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.panel,
    },
    text: { flex: 1, backgroundColor: 'transparent' },
    name: { fontSize: 17, fontWeight: '700' },
    scientific: { fontSize: 13, fontStyle: 'italic', opacity: 0.7, marginTop: 1 },
    care: { fontSize: 13, fontWeight: '600', color: palette.accent, marginTop: 3 },
  });
