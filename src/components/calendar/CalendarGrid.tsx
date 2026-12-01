import { StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import {
  WEEKDAY_LABELS,
  cellIndicator,
  harvestSegments,
  type GridWeek,
  type BarRange,
} from '@/features/calendar';
import { type Palette, useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';
import { DateCell } from './DateCell';

interface CalendarGridProps {
  weeks: GridWeek[];
  tasksByDate: ReadonlyMap<string, CalendarTask[]>;
  /** "YYYY-MM-DD" of today, to highlight. */
  today: string;
  /** Windows to draw as a bar under each day's dots. */
  harvestWindows?: readonly BarRange[];
  onSelectDate: (date: string) => void;
}

export function CalendarGrid({
  weeks,
  tasksByDate,
  today,
  harvestWindows = [],
  onSelectDate,
}: CalendarGridProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {WEEKDAY_LABELS.map((label, index) => (
          <Text key={index} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week, weekIndex) => {
        const segments = harvestSegments(week, harvestWindows);
        return (
          <View key={weekIndex} style={styles.row}>
            {week.map((cell, index) => (
              <DateCell
                key={cell?.date ?? `blank-${weekIndex}-${index}`}
                cell={cell}
                indicator={cellIndicator(cell ? (tasksByDate.get(cell.date) ?? []) : [], {
                  hideHarvestMarkers: segments[index] !== null,
                })}
                taskCount={cell ? (tasksByDate.get(cell.date)?.length ?? 0) : 0}
                isToday={cell?.date === today}
                harvest={segments[index]}
                onPress={onSelectDate}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 8,
      paddingVertical: 12,
      borderRadius: 20,
      backgroundColor: palette.calendarInside,
    },
    row: { flexDirection: 'row' },
    weekday: {
      flex: 1,
      textAlign: 'center',
      fontSize: 13,
      fontWeight: '700',
      color: palette.calendarInsideText,
      paddingVertical: 6,
    },
  });
