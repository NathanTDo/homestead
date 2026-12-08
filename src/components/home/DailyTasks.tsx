import { StyleSheet } from 'react-native';
import { RingProgress } from '@/components/common';
import { SwipeableTask } from '@/components/tasks';
import { Text, View } from '@/components/Themed';
import { dailyProgress } from '@/features/tasks';
import { usePalette, useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';
import { SectionCard, createSectionBodyStyles } from './SectionCard';

interface DailyTasksProps {
  /** Today's tasks, done ones last. */
  tasks: readonly CalendarTask[];
  /** "YYYY-MM-DD" of today. */
  today: string;
  onPressTask: (task: CalendarTask) => void;
  /** Swiping a task to the left completes it. The screen saves the change. */
  onCompleteTask: (task: CalendarTask) => void;
}

/** The home screen's "Daily Tasks" section: a progress ring and today's tasks. */
export function DailyTasks({ tasks, today, onPressTask, onCompleteTask }: DailyTasksProps) {
  const palette = usePalette();
  const body = useThemedStyles(createSectionBodyStyles);
  const { done, total, percent } = dailyProgress(tasks);
  return (
    <SectionCard title="Daily Tasks">
      {total === 0 ? (
        <View style={body.empty}>
          <Text style={[styles.emptyText, body.text]}>
            You&apos;re all caught up! No tasks scheduled for today.
          </Text>
        </View>
      ) : (
        <View style={body.list}>
          <View style={styles.summary}>
            <RingProgress
              progress={percent}
              label="Daily task progress"
              valueText={`${done} of ${total} tasks completed`}
              color={palette.sectionBodyAccent}
              trackColor={palette.sectionBodyLine}
            >
              {`${percent}%`}
            </RingProgress>
            <Text style={[styles.count, body.text]}>{`${done} of ${total} done`}</Text>
          </View>
          {tasks.map((task) => (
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
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'transparent',
    paddingHorizontal: 4,
  },
  count: { fontSize: 16, fontWeight: '500' },
  emptyText: { fontSize: 16, textAlign: 'center' },
});
