import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { usePalette } from '@/theme';

/** The home screen's header: the leaf logo, the "Homestead" title and the profile button. */
export function HomeHeader({ onPressProfile }: { onPressProfile: () => void }) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <Ionicons
        name="leaf"
        size={30}
        color={palette.text}
        style={styles.logo}
        accessibilityElementsHidden
      />
      <Text accessibilityRole="header" style={styles.title}>
        Homestead
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Profile"
        hitSlop={12}
        onPress={onPressProfile}
        style={styles.cog}
      >
        <Ionicons name="person-circle-outline" size={30} color={palette.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'center', marginVertical: 12 },
  logo: { position: 'absolute', left: 0 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  cog: { position: 'absolute', right: 0 },
});
