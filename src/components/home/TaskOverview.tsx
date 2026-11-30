import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { type Palette, useThemedStyles } from '@/theme';
import { TASK_TYPE_ICONS, getTaskColor } from '@/constants/taskTypes';
import { describeTaskDate } from '@/features/tasks';
import type { CalendarTask } from '@/types';

interface TaskOverviewProps {
  /** The next tasks to do, soonest first. */
  tasks: readonly CalendarTask[];
  /** "YYYY-MM-DD" of today, for "Today" and "Tomorrow". */
  today: string;
  onPressTask: (task: CalendarTask) => void;
  /** Opens the calendar. */
  onSeeCalendar: () => void;
}

/** The home screen's "Upcoming Tasks" section: the next few tasks and a link to the calendar. */
export function TaskOverview({ tasks, today, onPressTask, onSeeCalendar }: TaskOverviewProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Upcoming Tasks
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onSeeCalendar}>
          <Text style={styles.link}>See calendar</Text>
        </Pressable>
      </View>

      {tasks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No upcoming tasks</Text>
          <Text style={styles.emptyHint}>Set up a schedule for a crop to see its tasks here.</Text>
        </View>
      ) : (
        tasks.map((task, index) => (
          <Pressable
            key={task.id}
            accessibilityRole="button"
            accessibilityLabel={`${task.title}, ${task.plant_name}, ${describeTaskDate(task.scheduled_date, today)}`}
            onPress={() => onPressTask(task)}
            style={[styles.row, index > 0 && styles.rowDivider]}
          >
            <View style={[styles.icon, { backgroundColor: getTaskColor(task.task_type) }]}>
              <Ionicons name={TASK_TYPE_ICONS[task.task_type]} size={22} color="#fff" />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.name} numberOfLines={1}>
                {task.title}
              </Text>
              <Text style={styles.plant} numberOfLines={1}>
                {task.plant_name}
              </Text>
            </View>
            <Text style={styles.date}>{describeTaskDate(task.scheduled_date, today)}</Text>
          </Pressable>
        ))
      )}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: {
      marginTop: 16,
      padding: 14,
      borderRadius: 16,
      // The same light card color as the calendar.
      backgroundColor: palette.card,
    },
    header: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    title: { fontSize: 18, fontWeight: '600', color: palette.cardText },
    link: {
      fontSize: 14,
      fontWeight: '600',
      color: palette.cardText,
      textDecorationLine: 'underline',
    },
    row: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
    },
    rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.cardDivider },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: { backgroundColor: 'transparent', flex: 1 },
    name: { fontSize: 16, fontWeight: '500', color: palette.cardText },
    plant: { fontSize: 13, color: palette.cardText, opacity: 0.6, marginTop: 2 },
    date: { fontSize: 14, fontWeight: '600', color: palette.cardText },
    empty: { backgroundColor: 'transparent', alignItems: 'center', paddingVertical: 12, gap: 6 },
    emptyText: { fontSize: 16, color: palette.cardText },
    emptyHint: { fontSize: 14, color: palette.cardText, opacity: 0.6, textAlign: 'center' },
  });
