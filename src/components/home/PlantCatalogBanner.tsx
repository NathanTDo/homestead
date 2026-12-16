import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';

interface PlantCatalogBannerProps {
  /** Opens the plant catalog and search. */
  onPress: () => void;
}

/** The "Grow something new" banner: opens the plant catalog. */
export function PlantCatalogBanner({ onPress }: PlantCatalogBannerProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Grow something new. Browse our plant catalog"
      onPress={onPress}
      style={styles.banner}
    >
      <MaterialCommunityIcons name="sprout" size={40} color={palette.text} />
      <View style={styles.bannerText}>
        <Text style={styles.bannerTitle}>Grow something new</Text>
        <Text style={styles.bannerSub}>Browse our plant catalog</Text>
      </View>
      <View style={styles.arrow}>
        <MaterialCommunityIcons name="arrow-right" size={18} color={palette.text} />
      </View>
    </Pressable>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    banner: {
      marginTop: 16,
      padding: 16,
      borderRadius: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: palette.sectionItemTrack,
    },
    bannerText: { flex: 1, backgroundColor: 'transparent' },
    bannerTitle: { fontSize: 17, fontWeight: '600', color: palette.text },
    bannerSub: { fontSize: 14, color: palette.textMuted },
    arrow: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.background,
    },
  });
