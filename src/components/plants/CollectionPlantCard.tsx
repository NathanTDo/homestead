import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemText,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Plant } from '@/types';
import { PlantImage } from './PlantImage';

interface CollectionPlantCardProps {
  plant: Plant;
  /** The crop's status, e.g. "Planned" or "Growing". */
  status?: string;
  onPress: (plant: Plant) => void;
  /** Called from the card's ⋮ button. */
  onRemove: (plant: Plant) => void;
}

/** One plant in the user's collection: a thumbnail beside its name, description and status. */
export function CollectionPlantCard({
  plant,
  status,
  onPress,
  onRemove,
}: CollectionPlantCardProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={plant.name}
      onPress={() => onPress(plant)}
      style={styles.card}
    >
      <View style={styles.thumb}>
        <PlantImage plant={plant} size={76} />
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        {plant.description ? (
          <Text style={styles.secondary} numberOfLines={3}>
            {plant.description}
          </Text>
        ) : null}
        {status ? <Text style={styles.status}>{status}</Text> : null}
      </View>
      <View style={styles.menu}>
        <DropdownMenu>
          <DropdownMenuTrigger
            accessibilityRole="button"
            accessibilityLabel={`Options for ${plant.name}`}
            hitSlop={12}
          >
            <Ionicons name="ellipsis-vertical" size={18} color={palette.sectionItemText} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              accessibilityLabel={`Archive ${plant.name}`}
              onPress={() => onRemove(plant)}
            >
              <DropdownMenuItemText destructive>Archive</DropdownMenuItemText>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </View>
    </Pressable>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 16,
      marginBottom: 12,
      minHeight: 120,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.sectionItemTrack,
      backgroundColor: '#FFFFFF',
    },
    thumb: { padding: 6, borderRadius: 14, backgroundColor: palette.sectionItemTrack },
    menu: { position: 'absolute', top: 10, right: 10, backgroundColor: 'transparent' },
    body: { flex: 1, paddingRight: 20, backgroundColor: 'transparent' },
    name: { fontSize: 16, fontWeight: '600', color: palette.sectionItemText },
    secondary: { fontSize: 13, marginTop: 2, color: palette.sectionItemText, opacity: 0.6 },
    status: { fontSize: 12, marginTop: 4, fontWeight: '600', color: palette.sectionItemText },
  });
