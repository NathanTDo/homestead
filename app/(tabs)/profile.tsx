import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/navigation';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import { useAuth } from '@/features/auth';
import { useFarm } from '@/features/farm';

/**
 * The user's own page, apart from settings: who they are and how they are doing. Streaks are
 * the first thing planned for it, so for now it shows their name, their farm and a place for
 * the streak.
 */
export default function ProfileScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const { profile, session } = useAuth();
  const { farm } = useFarm();

  const email = profile?.email ?? session?.user.email ?? '';
  const name = profile?.display_name?.trim() || email;
  const initial = name.charAt(0).toUpperCase();

  return (
    <ScrollView
      style={{ paddingTop: insets.top }}
      contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
    >
      <Text accessibilityRole="header" style={styles.screenTitle}>
        Profile
      </Text>
      <View style={styles.identity}>
        <View accessibilityElementsHidden style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.farm}>{farm.name}</Text>
      </View>
      <View style={styles.streak}>
        <Ionicons name="flame-outline" size={32} color={palette.cardText} />
        <View style={styles.streakText}>
          <Text accessibilityRole="header" style={styles.streakTitle}>
            Streak
          </Text>
          <Text style={styles.streakHint}>Coming soon. Your streak will show here.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: 16 },
    screenTitle: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginVertical: 12 },
    identity: { alignItems: 'center', marginTop: 8, marginBottom: 24 },
    avatar: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: palette.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { fontSize: 36, fontWeight: 'bold', color: palette.cardText },
    name: { fontSize: 20, fontWeight: 'bold', marginTop: 12 },
    farm: { fontSize: 14, opacity: 0.6, marginTop: 4 },
    // The same light card color as the calendar.
    streak: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      borderRadius: 16,
      backgroundColor: palette.card,
    },
    streakText: { backgroundColor: 'transparent', flex: 1 },
    streakTitle: { fontSize: 18, fontWeight: '600', color: palette.cardText },
    streakHint: { fontSize: 14, color: palette.cardText, opacity: 0.6, marginTop: 2 },
  });
