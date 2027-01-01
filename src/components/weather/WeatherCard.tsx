import { OFFLINE_MESSAGE } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { usePlantsGuidelines } from '@/features/plants/guidelineHooks';
import {
  describeWeatherCode,
  todayIndexAt,
  useFarmWeather,
  wateringAdvice,
  type WateringTask,
} from '@/features/weather';
import type { FarmForecast } from '@/services/weather/forecast';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { Farm } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

interface WeatherCardProps {
  farm: Pick<Farm, 'latitude' | 'longitude' | 'location'>;
  /** Watering tasks not done yet, or null while they load or when loading them failed. */
  wateringTasks: readonly WateringTask[] | null;
  /** Opens the screen where the farm location is set. */
  onChangeLocation: () => void;
}

/**
 * The home weather card (the original widget's look), for the farm's saved location, never the
 * device's. It loads on its own and shows a small note when it fails, so it cannot block the rest
 * of home. The watering line only advises: it never changes or completes a task.
 */
export function WeatherCard({ farm, wateringTasks, onChangeLocation }: WeatherCardProps) {
  const styles = useThemedStyles(createStyles);
  const hasLocation = farm.latitude != null || !!farm.location;
  return (
    <View style={styles.box} accessibilityRole="summary" accessibilityLabel="Weather">
      {hasLocation ? (
        <Forecast farm={farm} wateringTasks={wateringTasks} onChangeLocation={onChangeLocation} />
      ) : (
        <>
          <Note text="No farm location set" />
          <Link label="Set your farm location" onPress={onChangeLocation} />
        </>
      )}
    </View>
  );
}

function Forecast({ farm, wateringTasks, onChangeLocation }: WeatherCardProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { data, loading, error, offline, reload } = useFarmWeather(farm);
  const plantIds = wateringTasks?.map((t) => t.plantId) ?? [];
  // A failed guidelines load only loses the per-plant detail: the advice then uses defaults.
  const guidelines = usePlantsGuidelines(plantIds).data ?? [];
  if (loading) {
    return <ActivityIndicator accessibilityLabel="Loading weather" color={palette.accent} />;
  }
  if (error) {
    return (
      <>
        <Note text={offline ? OFFLINE_MESSAGE : 'Weather is unavailable right now.'} />
        <Link label="Try again" onPress={reload} />
      </>
    );
  }
  if (!data) {
    return (
      <>
        <Note text={`Could not find "${farm.location}"`} />
        <Link label="Change location" onPress={onChangeLocation} />
      </>
    );
  }
  const { forecast, stale, fetchedAt } = data;
  // The cached todayIndex is from when it was fetched. Today is the farm's day right now.
  const todayIndex = todayIndexAt(forecast);
  if (todayIndex < 0) {
    return (
      <>
        <Note text="The saved weather is too old to show." />
        <Link label="Try again" onPress={reload} />
      </>
    );
  }
  const today = forecast.days[todayIndex];
  const { label, icon } = describeWeatherCode(forecast.current.weatherCode, {
    isDay: forecast.current.isDay,
    windMph: forecast.current.windMph,
  });
  const advice = wateringTasks
    ? wateringAdvice({ forecast, guidelines, tasks: wateringTasks })
    : null;
  return (
    <>
      <View style={styles.summary}>
        <View style={styles.summaryLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Change farm location, now ${farm.location ?? 'not named'}`}
            onPress={onChangeLocation}
            hitSlop={8}
            style={[styles.target, styles.placeRow]}
          >
            <Text style={styles.place} numberOfLines={1}>
              {farm.location}
            </Text>
            <Ionicons name="location-outline" size={20} color={palette.text} />
          </Pressable>
          <Text style={styles.temperature}>{Math.round(forecast.current.temperatureF)}°</Text>
          <Text style={styles.condition}>{label}</Text>
          <Text style={styles.highLow}>
            H: {Math.round(today.highF)}° L: {Math.round(today.lowF)}°
          </Text>
        </View>
        <Ionicons
          name={icon}
          size={72}
          color={iconColor(icon, palette.text)}
          accessibilityLabel={label}
        />
      </View>
      <View style={styles.week}>
        {forecast.days.slice(todayIndex, todayIndex + 7).map((day) => {
          const d = describeWeatherCode(day.weatherCode);
          return (
            <View key={day.date} style={styles.day} accessibilityLabel={`${day.date} ${d.label}`}>
              <Text style={styles.dayName}>{dayName(day.date)}</Text>
              <Ionicons name={d.icon} size={20} color={iconColor(d.icon, palette.text)} />
              <Text style={styles.dayHigh}>{Math.round(day.highF)}°</Text>
              <Text style={styles.dayLow}>{Math.round(day.lowF)}°</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.extra}>
        <Note text={rainLine(forecast, todayIndex)} />
        {stale ? <Note text={`Offline. Showing the forecast saved ${ago(fetchedAt)}.`} /> : null}
        {advice ? (
          <View accessibilityLabel="Watering advice" style={styles.advice}>
            <Text style={styles.adviceMessage}>{advice.message}</Text>
            <Note text={advice.reason} />
            {advice.kind !== 'keep' ? (
              <Note text="Based on the forecast, not on your soil." />
            ) : null}
          </View>
        ) : null}
      </View>
    </>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={styles.target}>
      <Text style={styles.retry}>{label}</Text>
    </Pressable>
  );
}

function Note({ text }: { text: string }) {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.note}>{text}</Text>;
}

/** Sunny icons are yellow, the rest take the text color. */
const iconColor = (icon: string, fallback: string) =>
  icon.includes('sunny') ? SUN_YELLOW : fallback;
const SUN_YELLOW = '#E8B730';

/** "Mon" for a YYYY-MM-DD date; parsed at noon so the weekday never shifts with timezone. */
const dayName = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

/** Today's rain chance and amount, or tomorrow's when today is dry. */
function rainLine({ days }: FarmForecast, todayIndex: number): string {
  const next = [days[todayIndex], days[todayIndex + 1]].find((d) => d && d.rainChancePct >= 20);
  if (!next) return 'No rain expected today or tomorrow.';
  const when = next === days[todayIndex] ? 'today' : 'tomorrow';
  return `Rain ${when}: ${next.rainChancePct}% chance, ${Math.round(next.rainInches * 100) / 100} in.`;
}

function ago(fetchedAt: number): string {
  const minutes = Math.max(1, Math.round((Date.now() - fetchedAt) / 60000));
  return minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`;
}

// The original WeatherWidget styles, plus `target`, `extra` and the advice lines.
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    box: {
      backgroundColor: palette.panel,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: palette.border,
      padding: 20,
      minHeight: 180,
      marginTop: 16,
      justifyContent: 'center',
    },
    place: { flexShrink: 1, fontSize: 24, fontWeight: '700' },
    summary: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    summaryLeft: { backgroundColor: 'transparent', flex: 1 },
    placeRow: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      alignItems: 'center',
      // After `target`: on a row, its center would put the city in the middle, not on the left.
      justifyContent: 'flex-start',
      alignSelf: 'flex-start',
      gap: 6,
    },
    // 44 pt tall to tap.
    target: { minHeight: 44, justifyContent: 'center' },
    temperature: { fontSize: 56, fontWeight: '700', lineHeight: 64 },
    condition: { fontSize: 16, color: palette.textMuted },
    highLow: { fontSize: 13, marginTop: 2, color: palette.textMuted },
    week: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: palette.border,
    },
    day: { backgroundColor: 'transparent', flex: 1, alignItems: 'center', gap: 4 },
    dayName: { fontSize: 12, color: palette.textMuted },
    dayHigh: { fontSize: 13, fontWeight: '600' },
    dayLow: { fontSize: 13, color: palette.textMuted },
    extra: { backgroundColor: 'transparent', marginTop: 12, gap: 6 },
    advice: { backgroundColor: 'transparent', gap: 2 },
    adviceMessage: { fontSize: 13, fontWeight: '600' },
    note: { fontSize: 13, color: palette.textMuted },
    retry: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
  });
