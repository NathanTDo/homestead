import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, FormField } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { describeLocation, useLocationSetup } from '@/features/location';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { LocationSource } from '@/types';

const SOURCE_LABEL: Record<LocationSource, string> = {
  device: 'Your device location',
  zip: 'Zip code search',
  search: 'Place search',
};

const STEP_MESSAGE = {
  blocked:
    'Location access is turned off for Homestead. Allow it in Settings, or search for a place below.',
  denied: 'Location permission was not given. You can try again, or search for a place below.',
  services_off:
    'Location services are turned off on this device. Turn them on in Settings, or search for a place below.',
  unavailable: 'Could not find your location. Try again, or search for a place below.',
} as const;

/**
 * Sets the farm's location, for the weather. The device location is only a suggestion the user
 * confirms: it may not be where the farm is. Pushed over the tabs, like Profile.
 */
export default function LocationScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const setup = useLocationSetup();
  const { farm, step, candidate } = setup;

  const save = async () => {
    if (await setup.save()) router.back();
  };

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
          Farm location
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.label}>Current location</Text>
          <Text style={styles.value}>{farm.location ?? 'Not set'}</Text>
          {farm.location_source ? (
            <Text style={styles.muted}>Source: {SOURCE_LABEL[farm.location_source]}</Text>
          ) : null}
          <Text style={styles.muted}>Weather uses this location.</Text>
        </View>

        {step === 'confirm' && candidate ? (
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.label}>
              Is this your farm&apos;s location?
            </Text>
            <Text style={styles.value}>{describeLocation(candidate)}</Text>
            {candidate.source === 'device' ? (
              <Text style={styles.muted}>
                Your device may not be at your farm right now. Save this only if it is where your
                farm is, or cancel and search for a place.
              </Text>
            ) : null}
            {setup.saveError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {setup.saveError}
              </Text>
            ) : null}
            <Button title="Save as farm location" onPress={save} loading={setup.saving} />
            <Button title="Cancel" variant="link" onPress={setup.cancel} disabled={setup.saving} />
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.heading}>
                Use my current location
              </Text>
              {step === 'idle' ? (
                <Button title="Use my current location" onPress={setup.startDevice} />
              ) : step === 'explain' ? (
                <>
                  <Text style={styles.muted}>
                    Homestead uses your location once, only while the app is open, to suggest a
                    place for your farm. It is not tracked in the background. An approximate
                    location is enough. You can type a place instead.
                  </Text>
                  <Button title="Continue" onPress={setup.continueDevice} />
                  <Button title="Cancel" variant="link" onPress={setup.cancel} />
                </>
              ) : step === 'locating' ? (
                <ActivityIndicator
                  accessibilityLabel="Finding your location"
                  color={palette.accent}
                />
              ) : (
                <>
                  <Text accessibilityRole="alert" style={styles.muted}>
                    {STEP_MESSAGE[step as keyof typeof STEP_MESSAGE]}
                  </Text>
                  {step === 'blocked' || step === 'services_off' ? (
                    <Button title="Open Settings" onPress={setup.openSettings} />
                  ) : (
                    <Button title="Try again" onPress={setup.startDevice} />
                  )}
                </>
              )}
            </View>

            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.heading}>
                Search for a place
              </Text>
              <FormField
                label="Zip code or city"
                value={setup.query}
                onChangeText={setup.changeQuery}
                placeholder="e.g. 95814 or Sacramento"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={setup.search}
              />
              <Button title="Search" onPress={setup.search} loading={setup.searching} />
              {setup.searchError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {setup.searchError}
                </Text>
              ) : null}
              {setup.results?.length === 0 ? (
                <Text style={styles.muted}>
                  No places found. Check the spelling, or try a zip code.
                </Text>
              ) : null}
              {setup.results?.map((place, i) => {
                const detail = [place.region, place.country].filter(Boolean).join(', ');
                return (
                  <Pressable
                    key={`${place.latitude},${place.longitude},${i}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${place.name}, ${detail}`}
                    onPress={() => setup.choosePlace(place)}
                    style={styles.result}
                  >
                    <Text style={styles.value}>{place.name}</Text>
                    <Text style={styles.muted}>{detail}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    content: { paddingHorizontal: 16, gap: 16 },
    titleRow: { justifyContent: 'center', marginVertical: 12 },
    screenTitle: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
    back: { position: 'absolute', left: 16, zIndex: 1 },
    card: {
      padding: 16,
      borderRadius: 16,
      gap: 6,
      backgroundColor: palette.panel,
      borderWidth: 1,
      borderColor: palette.border,
    },
    section: { gap: 8 },
    heading: { fontSize: 18, fontWeight: '600' },
    label: { fontSize: 14, fontWeight: '600' },
    value: { fontSize: 16 },
    muted: { fontSize: 14, opacity: 0.7 },
    error: { color: palette.danger },
    result: {
      padding: 12,
      borderRadius: 12,
      backgroundColor: palette.panel,
      borderWidth: 1,
      borderColor: palette.border,
    },
  });
