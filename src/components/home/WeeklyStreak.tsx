import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { streakMessage, weekDays } from '@/features/streak/logic';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { WeeklyStreak as WeeklyStreakData } from '@/types';
import { SectionCard } from './SectionCard';

/**
 * The home screen's first section: the weekly streak, this week's progress and one marker per
 * day. A done day shows a check, others show their letter, and today has a thick ring, so no
 * state depends on color alone.
 */
export function WeeklyStreak({ streak }: { streak: WeeklyStreakData }) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const count = streak.active_dates.length;
  const weeks = streak.current_streak;
  return (
    <SectionCard title="Weekly Streak">
      <View style={styles.body}>
        <View style={styles.summary}>
          <Ionicons
            name={weeks > 0 ? 'flame' : 'flame-outline'}
            size={32}
            color={palette.sectionBodyText}
            accessibilityElementsHidden
          />
          <Text style={styles.weeks}>{weeks === 1 ? '1 week streak' : `${weeks} week streak`}</Text>
          <Text style={styles.progress}>
            {count}/{streak.target} days
          </Text>
        </View>
        <View style={styles.days}>
          {weekDays(streak).map((day) => (
            <View
              key={day.date}
              accessible
              accessibilityLabel={`${day.name}${day.isToday ? ', today' : ''}, ${
                day.active ? 'active' : day.isFuture ? 'upcoming' : 'no activity'
              }`}
              style={[styles.day, day.active && styles.dayActive, day.isToday && styles.dayToday]}
            >
              {day.active ? (
                <Ionicons name="checkmark" size={20} color={palette.sectionBody} />
              ) : (
                <Text style={styles.dayLetter}>{day.letter}</Text>
              )}
            </View>
          ))}
        </View>
        <Text style={styles.message}>{streakMessage(streak)}</Text>
      </View>
    </SectionCard>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    body: { backgroundColor: 'transparent', paddingVertical: 12, gap: 12 },
    summary: { backgroundColor: 'transparent', flexDirection: 'row', alignItems: 'center', gap: 8 },
    weeks: { flex: 1, fontSize: 18, fontWeight: '600', color: palette.sectionBodyText },
    progress: { fontSize: 16, fontWeight: '600', color: palette.sectionBodyText },
    days: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 4,
    },
    day: {
      flex: 1,
      maxWidth: 44,
      aspectRatio: 1,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.sectionItem,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    dayActive: { backgroundColor: palette.sectionBodyAccent },
    dayToday: { borderColor: palette.sectionBodyText, borderWidth: 3 },
    dayLetter: { fontSize: 14, fontWeight: '600', color: palette.sectionItemText },
    message: { fontSize: 14, color: palette.sectionBodyText, textAlign: 'center' },
  });
