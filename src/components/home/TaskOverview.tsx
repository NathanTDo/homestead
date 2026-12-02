import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { TASK_TYPE_ICONS, getTaskColor } from '@/constants/taskTypes';
import {
  UPCOMING_TASK_COUNT,
  UPCOMING_TASK_MAX,
  UPCOMING_TASK_STEP,
  describeTaskDate,
} from '@/features/tasks';
import { useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';
import { SectionCard, createSectionBodyStyles } from './SectionCard';

interface TaskOverviewProps {
  /** The next tasks to do, soonest first. Three show at first, and "See more" adds more. */
  tasks: readonly CalendarTask[];
  /** "YYYY-MM-DD" of today, for "Today" and "Tomorrow". */
  today: string;
  onPressTask: (task: CalendarTask) => void;
  /** Opens the calendar. */
  onSeeCalendar: () => void;
}

/** The home screen's "Upcoming Tasks" section: the next few tasks and a link to the calendar. */
export function TaskOverview({ tasks, today, onPressTask, onSeeCalendar }: TaskOverviewProps) {
  const body = useThemedStyles(createSectionBodyStyles);
  const [shownCount, setShownCount] = useState(UPCOMING_TASK_COUNT);
  const available = Math.min(tasks.length, UPCOMING_TASK_MAX);
  const shown = tasks.slice(0, Math.min(shownCount, available));
  const canSeeMore = shown.length < available;
  return (
    <SectionCard title="Upcoming Tasks" action={{ label: 'See calendar', onPress: onSeeCalendar }}>
      {tasks.length === 0 ? (
        <View style={body.empty}>
          <Text style={[styles.emptyText, body.text]}>No upcoming tasks</Text>
          <Text style={[styles.emptyHint, body.muted]}>
            Set up a schedule for a crop to see its tasks here.
          </Text>
        </View>
      ) : (
        <View style={body.list}>
          {shown.map((task) => (
            <Pressable
              key={task.id}
              accessibilityRole="button"
              accessibilityLabel={`${task.title}, ${task.plant_name}, ${describeTaskDate(task.scheduled_date, today)}`}
              onPress={() => onPressTask(task)}
              style={body.row}
            >
              <View style={[styles.icon, { backgroundColor: getTaskColor(task.task_type) }]}>
                <Ionicons name={TASK_TYPE_ICONS[task.task_type]} size={22} color="#fff" />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.name, body.itemText]} numberOfLines={1}>
                  {task.title}
                </Text>
                <Text style={[styles.plant, body.itemMuted]} numberOfLines={1}>
                  {task.plant_name}
                </Text>
              </View>
              <Text style={[styles.date, body.itemText]}>
                {describeTaskDate(task.scheduled_date, today)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {canSeeMore ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            setShownCount((count) => Math.min(count + UPCOMING_TASK_STEP, UPCOMING_TASK_MAX))
          }
          style={styles.more}
        >
          <Text style={body.link}>See more</Text>
        </Pressable>
      ) : null}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowText: { backgroundColor: 'transparent', flex: 1 },
  name: { fontSize: 16, fontWeight: '500' },
  plant: { fontSize: 13, marginTop: 2 },
  date: { fontSize: 14, fontWeight: '600' },
  emptyText: { fontSize: 16 },
  emptyHint: { fontSize: 14, textAlign: 'center' },
  more: { alignItems: 'center', paddingBottom: 12 },
});
