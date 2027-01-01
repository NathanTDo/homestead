import { Button, DateField, EmptyState, ErrorState, LoadingState } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { describeCropError } from '@/features/crops';
import { useFarm } from '@/features/farm';
import { usePlant } from '@/features/plants';
import {
  describeScheduleError,
  describeTemplate,
  harvestWindowText,
  useTemplates,
} from '@/features/templates';
import * as cropRepository from '@/repositories/cropRepository';
import { ScheduleRequestError, generateSchedule } from '@/repositories/scheduleRepository';
import { useThemedStyles, type Palette } from '@/theme';
import { formatDate, todayIso, type IsoDate } from '@/utils/dates';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// One scroll container for every state. On iOS "automatic" keeps content below the native header
// and above the home indicator. Android has no such adjustment, so it gets the bottom inset here.
function Frame({ children }: { children: React.ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: Platform.OS === 'ios' ? 0 : bottom,
      }}
    >
      {children}
    </ScrollView>
  );
}

export default function SelectTemplateScreen() {
  const styles = useThemedStyles(createStyles);
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { crops, refreshCrops } = useFarm();
  const {
    data: plant,
    loading: plantLoading,
    error: plantError,
    offline: plantOffline,
    reload: reloadPlant,
  } = usePlant(slug);
  const crop = plant ? crops.find((c) => c.plant_id === plant.id) : undefined;
  const {
    templates,
    loading: templatesLoading,
    error: templatesError,
    offline: templatesOffline,
    reload: reloadTemplates,
  } = useTemplates(plant?.id ?? null);

  const [chosenTemplateId, setChosenTemplateId] = useState<string | null>(null);
  const [chosenDate, setChosenDate] = useState<IsoDate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCount, setCreatedCount] = useState<number | null>(null);

  if (plantLoading || (plant && templatesLoading)) {
    return (
      <Frame>
        <LoadingState message="Loading growing information" />
      </Frame>
    );
  }
  if (plantError || templatesError) {
    return (
      <Frame>
        <ErrorState
          message="Could not load growing information."
          offline={plantError ? plantOffline : templatesOffline}
          onRetry={plantError ? reloadPlant : reloadTemplates}
        />
      </Frame>
    );
  }
  if (!plant || !crop) {
    return (
      <Frame>
        <EmptyState
          fullScreen
          icon="leaf-outline"
          message="Add this plant to your farm before setting up a schedule"
        />
      </Frame>
    );
  }
  if (createdCount !== null) {
    return (
      <Frame>
        <View style={styles.center}>
          <Text style={styles.successTitle}>Schedule created</Text>
          <Text style={styles.message}>
            {createdCount} tasks were added for {plant.name}.
          </Text>
          <Button title="Back to Plants" onPress={() => router.dismissTo('/plants')} />
        </View>
      </Frame>
    );
  }
  if (crop.status === 'active') {
    const planted = templates.find((t) => t.id === crop.template_id);
    return (
      <Frame>
        <View style={styles.center}>
          <Text style={styles.successTitle}>Schedule already created</Text>
          <Text style={styles.message}>
            {planted ? `${capitalize(planted.season)} season` : 'Season set'}
            {crop.planting_date ? `, planting on ${formatDate(crop.planting_date)}` : ''}.
          </Text>
        </View>
      </Frame>
    );
  }
  if (templates.length === 0) {
    return (
      <Frame>
        <EmptyState
          fullScreen
          icon="leaf-outline"
          message={`There is no growing information for ${plant.name} yet`}
        />
      </Frame>
    );
  }

  // The user's choice wins. Otherwise use the only template, or what the crop already has.
  const selected =
    templates.find((t) => t.id === chosenTemplateId) ??
    (templates.length === 1 ? templates[0] : templates.find((t) => t.id === crop.template_id)) ??
    null;
  const plantingDate = chosenDate ?? crop.planting_date;
  const ready = selected !== null && plantingDate !== null;
  const harvest = selected && plantingDate ? harvestWindowText(selected, plantingDate) : null;

  async function handleSubmit() {
    if (!selected || !plantingDate || !crop) return;
    setBusy(true);
    setError(null);
    try {
      await cropRepository.updateCropSchedule(crop.id, {
        templateId: selected.id,
        templateVersion: selected.version,
        plantingDate,
      });
      const result = await generateSchedule(crop.id);
      await refreshCrops();
      setCreatedCount(result.tasks.length);
    } catch (e) {
      setError(
        e instanceof ScheduleRequestError ? describeScheduleError(e.code) : describeCropError(e),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame>
      <View style={styles.content}>
        <Stack.Screen options={{ title: plant.name }} />
        <Text accessibilityRole="alert" style={styles.disclaimer}>
          Illustrative data, not verified. Check these numbers against a local growing guide.
        </Text>
        <Text style={styles.heading}>
          {templates.length === 1 ? 'Growing season' : 'Choose a season'}
        </Text>

        {templates.map((template) => {
          const isSelected = selected?.id === template.id;
          return (
            <Pressable
              key={template.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setChosenTemplateId(template.id)}
              style={[styles.card, isSelected && styles.cardSelected]}
            >
              <Text style={styles.season}>{capitalize(template.season)}</Text>
              {describeTemplate(template).map((line) => (
                <Text key={line} style={styles.line}>
                  {line}
                </Text>
              ))}
            </Pressable>
          );
        })}

        <View style={styles.dateSection}>
          <DateField label="Planting date" value={plantingDate} onChange={setChosenDate} />
          <Button title="Use today" variant="link" onPress={() => setChosenDate(todayIso())} />
          {harvest ? <Text style={styles.harvest}>{harvest}</Text> : null}
        </View>

        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Button title="Create schedule" onPress={handleSubmit} loading={busy} disabled={!ready} />
        {!ready ? (
          <Text style={styles.hint}>
            {selected ? 'Choose a planting date to continue.' : 'Choose a season to continue.'}
          </Text>
        ) : null}
      </View>
    </Frame>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
    message: { textAlign: 'center', opacity: 0.7 },
    successTitle: { textAlign: 'center', fontSize: 22, fontWeight: 'bold' },
    content: { padding: 24, paddingBottom: 40 },
    heading: { fontSize: 20, fontWeight: '600', marginBottom: 12 },
    card: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      padding: 14,
      marginBottom: 10,
    },
    cardSelected: { borderColor: palette.accent, borderWidth: 2 },
    season: { fontSize: 17, fontWeight: '600', marginBottom: 4 },
    line: { fontSize: 14, opacity: 0.8, lineHeight: 20 },
    disclaimer: {
      fontSize: 14,
      fontWeight: '600',
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      padding: 12,
      marginBottom: 16,
    },
    dateSection: { marginBottom: 8 },
    harvest: { fontSize: 14, opacity: 0.8, marginTop: 4 },
    error: { color: palette.danger, marginBottom: 12 },
    hint: { textAlign: 'center', opacity: 0.6, marginTop: 8 },
  });
