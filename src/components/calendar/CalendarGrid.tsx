import { memo } from 'react';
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

export const CalendarGrid = memo(function CalendarGrid({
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
                key={cell.date}
                cell={cell}
                indicator={cellIndicator(tasksByDate.get(cell.date) ?? [], {
                  hideHarvestMarkers: segments[index] !== null,
                })}
                taskCount={tasksByDate.get(cell.date)?.length ?? 0}
                isToday={cell.date === today}
                harvest={segments[index]}
                onPress={onSelectDate}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
});

const WEEKDAY_HEIGHT = 30;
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
      height: WEEKDAY_HEIGHT,
      lineHeight: WEEKDAY_HEIGHT,
    },
  });
