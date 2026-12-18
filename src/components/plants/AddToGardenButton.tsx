import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';

interface Props {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export function AddToGardenButton({ onPress, loading, disabled }: Props) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add to Garden"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={[styles.button, inactive && styles.inactive]}
    >
      {loading ? (
        <ActivityIndicator color={palette.onAccent} />
      ) : (
        <>
          <Ionicons name="add" size={22} color={palette.onAccent} />
          <Text style={styles.text}>Add to Garden</Text>
        </>
      )}
    </Pressable>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    button: {
      minHeight: 52,
      borderRadius: 26,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: palette.accent,
    },
    inactive: { opacity: 0.5 },
    text: { color: palette.onAccent, fontSize: 16, fontWeight: '600' },
  });
