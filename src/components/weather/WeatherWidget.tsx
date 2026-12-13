import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import { describeWeatherCode, useLocalWeather } from '@/features/weather';
import { OFFLINE_MESSAGE } from '@/components/common';

/** A full-width box with the farm location's name, current temperature, today's high and low, and a 7-day outlook. */
export function WeatherWidget({ location }: { location: string | null }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.box} accessibilityRole="summary" accessibilityLabel="Weather">
      {location ? <Forecast location={location} /> : <Note text="No farm location set" />}
    </View>
  );
}

function Forecast({ location }: { location: string }) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { data, loading, error, offline, reload } = useLocalWeather(location);

  if (loading) {
    return <ActivityIndicator accessibilityLabel="Loading weather" color={palette.accent} />;
  }
  if (error) {
    return (
      <>
        <Note text={offline ? OFFLINE_MESSAGE : 'Could not load the weather.'} />
        <Pressable accessibilityRole="button" onPress={reload}>
          <Text style={styles.retry}>Try again</Text>
        </Pressable>
      </>
    );
  }
  if (!data) return <Note text={`Could not find "${location}"`} />;

  const { label, icon } = describeWeatherCode(data.weatherCode, {
    isDay: data.isDay,
    windMph: data.windMph,
  });
  return (
    <>
      <View style={styles.summary}>
        <View style={styles.summaryLeft}>
          <Text style={styles.place} numberOfLines={1}>
            {data.placeName}
          </Text>
          <Text style={styles.temperature}>{Math.round(data.temperatureF)}°</Text>
        </View>
        <View style={styles.summaryRight}>
          <Ionicons name={icon} size={32} color={palette.text} accessibilityLabel={label} />
          <Text style={styles.condition}>{label}</Text>
          <Text style={styles.highLow}>
            H: {Math.round(data.highF)}° L: {Math.round(data.lowF)}°
          </Text>
        </View>
      </View>
      <View style={styles.week}>
        {data.days.map((day) => {
          const d = describeWeatherCode(day.weatherCode);
          return (
            <View key={day.date} style={styles.day} accessibilityLabel={`${day.date} ${d.label}`}>
              <Text style={styles.dayName}>{dayName(day.date)}</Text>
              <Ionicons name={d.icon} size={20} color={palette.text} />
              <Text style={styles.dayHigh}>{Math.round(day.highF)}°</Text>
              <Text style={styles.dayLow}>{Math.round(day.lowF)}°</Text>
            </View>
          );
        })}
      </View>
    </>
  );
}

/** "Mon" for a YYYY-MM-DD date; parsed at noon so the weekday never shifts with timezone. */
const dayName = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

function Note({ text }: { text: string }) {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.note}>{text}</Text>;
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    box: {
      backgroundColor: palette.panel,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.border,
      padding: 14,
      minHeight: 180,
      marginTop: 16,
      justifyContent: 'center',
    },
    place: { fontSize: 20, fontWeight: '700' },
    summary: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    summaryLeft: { backgroundColor: 'transparent', flex: 1 },
    summaryRight: { backgroundColor: 'transparent', alignItems: 'flex-end' },
    temperature: { fontSize: 38, fontWeight: '300' },
    condition: { fontSize: 13, color: palette.textMuted },
    highLow: { fontSize: 14, marginTop: 2 },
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
    note: { fontSize: 13, color: palette.textMuted },
    retry: { fontSize: 13, fontWeight: '600', marginTop: 8, textDecorationLine: 'underline' },
  });
