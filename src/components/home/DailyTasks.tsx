import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import { RingProgress } from '@/components/common';
import { SwipeableTask } from '@/components/tasks';
import { Text, View } from '@/components/Themed';
import { dailyProgress } from '@/features/tasks';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';

interface DailyTasksProps {
  /** Today's tasks, done ones last. */
  tasks: readonly CalendarTask[];
  /** "YYYY-MM-DD" of today. */
  today: string;
  onPressTask: (task: CalendarTask) => void;
  /** Completes a task, by swipe or by its circle. The screen saves the change. */
  onCompleteTask: (task: CalendarTask) => void;
}

/**
 * The home screen's top card: "You're all caught up!" when nothing is due, otherwise a progress
 * ring and today's tasks.
 */
export function DailyTasks({ tasks, today, onPressTask, onCompleteTask }: DailyTasksProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { done, total, percent } = dailyProgress(tasks);
  return (
    <View style={styles.card}>
      {total === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="leaf-outline" size={44} color={palette.sectionBodyText} />
          <View style={styles.emptyText}>
            <Text accessibilityRole="header" style={styles.heading}>
              You&apos;re all caught up!
            </Text>
            <Text style={styles.sub}>No tasks scheduled for today.</Text>
          </View>
        </View>
      ) : (
        <View style={styles.list}>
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
            <View style={styles.emptyText}>
              <Text accessibilityRole="header" style={styles.heading}>
                Today&apos;s Tasks
              </Text>
              <Text style={styles.sub}>{`${done} of ${total} done`}</Text>
            </View>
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
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    card: { marginTop: 16, padding: 20, borderRadius: 24, backgroundColor: palette.sectionBody },
    empty: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    emptyText: { flex: 1, gap: 2 },
    list: { gap: 8 },
    summary: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingBottom: 4 },
    heading: { fontSize: 18, fontWeight: '600', color: palette.sectionBodyText },
    sub: { fontSize: 14, color: palette.sectionBodyText, opacity: 0.75 },
  });
