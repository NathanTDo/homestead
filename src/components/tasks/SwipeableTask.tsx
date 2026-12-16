import { Text, View } from '@/components/Themed';
import { createSectionBodyStyles } from '@/components/home/SectionCard';
import { TASK_TYPE_ICONS, canCompleteTask, getTaskColor } from '@/constants/taskTypes';
import { describeTaskDate } from '@/features/tasks/logic';
import { usePalette, useThemedStyles, type Palette } from '@/theme';
import type { CalendarTask } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Swipeable, { SwipeDirection } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  FadeOut,
  LinearTransition,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

/** Space between the checkmark and the right edge of the row. */
const ACTION_EDGE_GAP = 15;
/** How far the row moves before the green panel is fully shown. */
const REVEAL_DISTANCE = 12;
/** Sideways movement before the swipe starts, so a vertical scroll is never taken over. */
const DRAG_OFFSET = 16;
/** Dark enough for white text and the checkmark to be readable. */
const COMPLETE_GREEN = '#1F8A4C';

interface SwipeableTaskProps {
  task: CalendarTask;
  /** "YYYY-MM-DD" of today, for "Today" and "Tomorrow". */
  today: string;
  /** Called once when the task is swiped open. The parent saves it. */
  onComplete: (task: CalendarTask) => void;
  /** Called when the row is tapped, e.g. to show the task's details. */
  onPress: (task: CalendarTask) => void;
}

/**
 * One task row. Swiping it to the left reveals a green "Complete" action behind the whole row.
 * Letting go past half the row's width slides it the rest of the way off and calls `onComplete`.
 * Screen readers get a "Complete task" action on the row instead. The row only reports the
 * action. The parent owns the task list and saving. Dates to watch for (maturity, harvest
 * window) cannot be ticked off, so those rows are not swipeable.
 */
export function SwipeableTask({ task, today, onComplete, onPress }: SwipeableTaskProps) {
  const body = useThemedStyles(createSectionBodyStyles);
  const styles = useThemedStyles(createStyles);
  const palette = usePalette();
  // A swipe can report "open" more than once, but the task must be completed only once.
  const completed = useRef(false);

  const complete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    onComplete(task);
  }, [onComplete, task]);

  // A done task stays in the list (e.g. today's tasks), crossed off and no longer swipeable.
  const done = task.completed_at !== null;
  const completable = canCompleteTask(task.task_type) && !done;
  const date = describeTaskDate(task.scheduled_date, today);

  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${task.plant_name}, ${date}${done ? ', done' : ''}`}
      accessibilityState={{ checked: done }}
      accessibilityActions={
        completable ? [{ name: 'complete', label: 'Complete task' }] : undefined
      }
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'complete') complete();
      }}
      onPress={() => onPress(task)}
      style={[body.row, done && styles.done]}
    >
      <View style={[styles.icon, { backgroundColor: getTaskColor(task.task_type) }]}>
        <Ionicons name={TASK_TYPE_ICONS[task.task_type]} size={22} color="#fff" />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.name, body.itemText, done && styles.crossed]} numberOfLines={1}>
          {task.title}
        </Text>
        <Text style={[styles.plant, body.itemMuted]} numberOfLines={1}>
          {task.plant_name}
        </Text>
      </View>
      <Text style={[styles.date, body.itemText]}>{date}</Text>
      {done ? (
        <Ionicons name="checkmark-circle" size={28} color={COMPLETE_GREEN} />
      ) : completable ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Complete ${task.title}`}
          hitSlop={8}
          onPress={complete}
          style={[styles.circle, { borderColor: palette.sectionItemText }]}
        />
      ) : null}
    </Pressable>
  );

  return (
    // The wrapper animates the row out and slides the rows below it up when the task goes away.
    <Animated.View
      exiting={FadeOut.duration(200)}
      layout={LinearTransition}
      style={styles.container}
    >
      {completable ? (
        <Swipeable
          testID={`swipe-${task.id}`}
          friction={1}
          overshootRight={false}
          dragOffsetFromRight={-DRAG_OFFSET}
          childrenContainerStyle={styles.rowBacking}
          renderRightActions={(_progress, translation) => (
            <CompleteAction translation={translation} />
          )}
          onSwipeableOpen={(direction) => {
            // The direction the row moved: to the left, uncovering the action on the right.
            if (direction === SwipeDirection.LEFT) complete();
          }}
        >
          {row}
        </Swipeable>
      ) : (
        row
      )}
    </Animated.View>
  );
}

/**
 * The green panel behind the whole row. It shows as soon as the row starts to move, and is hidden
 * at rest so no green shows at the rounded corners.
 */
function CompleteAction({ translation }: { translation: SharedValue<number> }) {
  const styles = useThemedStyles(createStyles);
  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(translation.value, [-REVEAL_DISTANCE, 0], [1, 0], 'clamp'),
  }));
  return (
    <Animated.View style={[styles.action, animated]}>
      <Text style={styles.actionText}>Complete</Text>
      <Ionicons name="checkmark-circle" size={26} color="#fff" />
    </Animated.View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    // Clips the swipe to the rounded tile. The body color underneath keeps a see-through tile
    // (dark look) from showing the green action behind it.
    container: { borderRadius: 14, overflow: 'hidden', backgroundColor: palette.sectionBody },
    // Moves with the row. In the dark look the tile is see-through, so this keeps the green
    // from showing through it.
    rowBacking: { borderRadius: 14, backgroundColor: palette.sectionBody },
    // Spans the whole row, so the row can be swiped all the way off and green fills the space
    // it leaves, including around its rounded corners. The checkmark sits near the right edge,
    // so it shows early in the swipe, with the label to its left.
    action: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 6,
      paddingRight: ACTION_EDGE_GAP,
      backgroundColor: COMPLETE_GREEN,
    },
    actionText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    done: { opacity: 0.55 },
    crossed: { textDecorationLine: 'line-through' },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: { backgroundColor: 'transparent', flex: 1 },
    name: { fontSize: 16, fontWeight: '500' },
    plant: { fontSize: 13, marginTop: 2 },
    date: { fontSize: 14, fontWeight: '600' },
    circle: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, opacity: 0.6 },
  });
