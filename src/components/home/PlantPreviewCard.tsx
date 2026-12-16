import { Pressable, StyleSheet } from 'react-native';
import { PlantImage } from '@/components/plants';
import { Text, View } from '@/components/Themed';
import type { Plant } from '@/types';
import { type Palette, useThemedStyles } from '@/theme';

/** Status dots. Fixed colors: green is growing, yellow is harvest soon. */
export const STATUS_COLORS = { growing: '#3FA55B', harvestSoon: '#E8B730' } as const;
export const PLANT_CARD_WIDTH = 132;

interface PlantPreviewCardProps {
  plant: Plant;
  harvestSoon: boolean;
  onPress: () => void;
}

/** A plant tile for the "Your Garden" row: photo, name and a growing status. */
export function PlantPreviewCard({ plant, harvestSoon, onPress }: PlantPreviewCardProps) {
  const styles = useThemedStyles(createStyles);
  const status = harvestSoon ? 'Harvest soon' : 'Growing';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={plant.name}
      accessibilityValue={{ text: status }}
      onPress={onPress}
      style={styles.card}
    >
      <PlantImage plant={plant} size={PLANT_CARD_WIDTH - 16} />
      <Text style={styles.name} numberOfLines={1}>
        {plant.name}
      </Text>
      <View style={styles.statusRow}>
        <View
          style={[
            styles.dot,
            { backgroundColor: harvestSoon ? STATUS_COLORS.harvestSoon : STATUS_COLORS.growing },
          ]}
        />
        <Text style={styles.status} numberOfLines={1}>
          {status}
        </Text>
      </View>
    </Pressable>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    card: {
      width: PLANT_CARD_WIDTH,
      padding: 8,
      gap: 4,
      borderRadius: 18,
      backgroundColor: palette.sectionItem,
    },
    name: { fontSize: 15, fontWeight: '600', color: palette.sectionItemText },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    status: { flex: 1, fontSize: 12, color: palette.sectionItemText, opacity: 0.75 },
  });
