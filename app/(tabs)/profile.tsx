import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { PRIVACY_POLICY_URL } from '@/constants/links';
import * as authRepository from '@/repositories/authRepository';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import { useAuth } from '@/features/auth';
import { useFarm } from '@/features/farm';

/**
 * The user's own page: who they are, how they are doing, and their settings (farm location,
 * sign out). Streaks are planned, so for now it keeps a place for them. It is pushed
 * over the tabs from the home screen button, so swiping back or the back button returns there.
 */
export default function ProfileScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, session, signOut } = useAuth();
  const { farm } = useFarm();

  const email = profile?.email ?? session?.user.email ?? '';
  const name = profile?.display_name?.trim() || email;
  const initial = name.charAt(0).toUpperCase();
  const [deleting, setDeleting] = useState(false);
  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await authRepository.deleteAccount();
    } catch {
      setDeleting(false);
      return Alert.alert('Could not delete account', 'Check your connection and try again.');
    }
    // The account is gone, so a failed sign out only leaves a stale local session.
    await signOut().catch(() => undefined);
  };
  const confirmDelete = () =>
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account, farm, crops and tasks. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: deleteAccount },
      ],
    );

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.titleRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={26} color={palette.text} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.screenTitle}>
          Profile
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
        keyboardShouldPersistTaps="handled"
      >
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Farm location, ${farm.location ?? 'not set'}. Change`}
          onPress={() => router.push('/location')}
          style={styles.location}
        >
          <View style={styles.locationText}>
            <Text style={styles.locationLabel}>Farm location</Text>
            <Text numberOfLines={1}>{farm.location ?? 'Not set'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.actions}>
          <Button
            title="Privacy policy"
            variant="link"
            onPress={() => WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
          />
          <Button title="Sign out" onPress={signOut} />
          <Button
            title="Delete account"
            variant="link"
            onPress={confirmDelete}
            loading={deleting}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    content: { paddingHorizontal: 16 },
    titleRow: { justifyContent: 'center', marginVertical: 12 },
    screenTitle: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
    back: { position: 'absolute', left: 16, zIndex: 1 },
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
    location: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 24,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.panel,
    },
    locationText: { backgroundColor: 'transparent', flex: 1 },
    locationLabel: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
    actions: { marginTop: 24 },
    streakText: { backgroundColor: 'transparent', flex: 1 },
    streakTitle: { fontSize: 18, fontWeight: '600', color: palette.cardText },
    streakHint: { fontSize: 14, color: palette.cardText, opacity: 0.6, marginTop: 2 },
  });
