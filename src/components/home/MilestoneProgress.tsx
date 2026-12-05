import { StyleSheet } from 'react-native';
import { ProgressBar } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { CATEGORY_COLORS, TASK_TYPE_LABELS } from '@/constants/taskTypes';
import type { TaskProgress } from '@/features/tasks/logic';
import { type Palette, useThemedStyles } from '@/theme';

interface MilestoneProgressProps {
  /** Read out by screen readers, e.g. "Kale milestone progress". */
  label: string;
  /** The tasks' progress, or null while it is not known, so no figure is shown. */
  progress: TaskProgress | null;
  color?: string;
  trackColor?: string;
  /** Color of the text under the bar. */
  textColor?: string;
}

/** A progress bar with the percentage and "3/5 tasks completed" under it. Green at 100%. */
export function MilestoneProgress({
  label,
  progress,
  color,
  trackColor,
  textColor,
}: MilestoneProgressProps) {
  const styles = useThemedStyles(createStyles);
  const known = progress !== null;
  const empty = known && progress.total === 0;
  const finished = known && progress.finished;
  const done = finished || (known && !empty && progress.completed === progress.total);
  const target = known && progress.milestone ? TASK_TYPE_LABELS[progress.milestone] : null;
  const percent = known ? progress.percent : 0;
  const count = known ? `${progress.completed}/${progress.total} tasks completed` : '';
  const valueText = !known
    ? 'Loading'
    : empty
      ? finished
        ? 'All milestones reached'
        : 'No tasks yet'
      : `${progress.completed} of ${progress.total} tasks completed, ${percent} percent`;
  return (
    <View style={styles.container}>
      <ProgressBar
        progress={percent}
        label={label}
        valueText={valueText}
        color={done ? CATEGORY_COLORS.milestone : color}
        trackColor={trackColor}
      />
      {target ? <Text style={[styles.text, { color: textColor }]}>Next: {target}</Text> : null}
      {known ? (
        <View style={styles.caption}>
          <Text style={[styles.text, done && styles.done, { color: textColor }]}>
            {finished ? 'All milestones reached' : empty ? 'No tasks yet' : `${percent}%`}
          </Text>
          {empty || finished ? null : (
            <Text style={[styles.text, { color: textColor }]}>{count}</Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: { backgroundColor: 'transparent', gap: 4 },
    caption: {
      backgroundColor: 'transparent',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    text: { fontSize: 12, opacity: 0.7 },
    // The finished state is bolder and full strength, as well as green.
    done: { fontWeight: '700', opacity: 1 },
  });
