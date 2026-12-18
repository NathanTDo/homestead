import { Ionicons } from '@expo/vector-icons';
import { Pressable, Share, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';

interface Props {
  plantName: string;
  description: string | null;
  onBack: () => void;
}

/** Back button, centered plant-name title and a share button. */
export function PlantDetailsHeader({ plantName, description, onBack }: Props) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={onBack}
        style={styles.button}
      >
        <Ionicons name="chevron-back" size={22} color={palette.text} />
      </Pressable>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {plantName}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Share plant"
        onPress={() =>
          Share.share({ message: description ? `${plantName}: ${description}` : plantName })
        }
        style={styles.button}
      >
        <Ionicons name="share-outline" size={22} color={palette.text} />
      </Pressable>
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    button: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.panel,
    },
    title: { flex: 1, paddingHorizontal: 8, textAlign: 'center', fontSize: 18, fontWeight: '600' },
  });
