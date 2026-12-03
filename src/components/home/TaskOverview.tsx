import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { SwipeableTask } from '@/components/tasks';
import { Text, View } from '@/components/Themed';
import { UPCOMING_TASK_COUNT, UPCOMING_TASK_MAX, UPCOMING_TASK_STEP } from '@/features/tasks';
import { useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';
import { SectionCard, createSectionBodyStyles } from './SectionCard';

interface TaskOverviewProps {
  /** The next tasks to do, soonest first. Three show at first, and "See more" adds more. */
  tasks: readonly CalendarTask[];
  /** "YYYY-MM-DD" of today, for "Today" and "Tomorrow". */
  today: string;
  onPressTask: (task: CalendarTask) => void;
  /** Swiping a task to the left completes it. The screen saves the change. */
  onCompleteTask: (task: CalendarTask) => void;
  /** Opens the calendar. */
  onSeeCalendar: () => void;
}

/** The home screen's "Upcoming Tasks" section: the next few tasks and a link to the calendar. */
export function TaskOverview({
  tasks,
  today,
  onPressTask,
  onCompleteTask,
  onSeeCalendar,
}: TaskOverviewProps) {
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
            <SwipeableTask
              key={task.id}
              task={task}
              today={today}
              onComplete={onCompleteTask}
              onPress={onPressTask}
            />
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
  emptyText: { fontSize: 16 },
  emptyHint: { fontSize: 14, textAlign: 'center' },
  more: { alignItems: 'center', paddingBottom: 12 },
});
