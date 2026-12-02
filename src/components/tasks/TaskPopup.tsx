import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import {
  TASK_TYPE_HELP,
  TASK_TYPE_ICONS,
  TASK_TYPE_LABELS,
  canCompleteTask,
  getTaskColor,
} from '@/constants/taskTypes';
import * as taskRepository from '@/repositories/taskRepository';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';
import { formatDate } from '@/utils/dates';
import { isNetworkError } from '@/utils/errors';

interface TaskPopupProps {
  /** The task to show, or null when the popup is closed. */
  task: CalendarTask | null;
  onClose: () => void;
  /** Called after the task was marked done or not done, with the saved task. */
  onChanged?: (task: CalendarTask) => void;
}

/**
 * A window in the middle of the screen with a task's details and a "Mark completed" button at the
 * bottom right that crosses the task off. Draws its own dimmed backdrop but no `Modal`. Screens use `TaskPopupModal`.
 */
export function TaskPopup({ task, onClose, onChanged }: TaskPopupProps) {
  if (!task) return null;
  // A different task, or a newer saved state, starts the popup fresh.
  return (
    <PopupContent
      key={`${task.id}:${task.completed_at ?? ''}`}
      task={task}
      onClose={onClose}
      onChanged={onChanged}
    />
  );
}

function PopupContent({ task, onClose, onChanged }: TaskPopupProps & { task: CalendarTask }) {
  const styles = useThemedStyles(createStyles);
  const palette = usePalette();
  // Shown right away when the checkbox is tapped, and put back if saving fails.
  const [completedAt, setCompletedAt] = useState<string | null>(task.completed_at);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const done = completedAt !== null;
  const completable = canCompleteTask(task.task_type);
  const color = getTaskColor(task.task_type);
  const instructions = task.description ?? TASK_TYPE_HELP[task.task_type] ?? null;
  // Care tasks are titled after their type ("Watering"), so the type is only shown when it adds
  // something, such as "Maturity" over "Expected maturity".
  const typeLabel = TASK_TYPE_LABELS[task.task_type];
  const showType = typeLabel.toLowerCase() !== task.title.trim().toLowerCase();

  async function toggle() {
    if (saving) return;
    const previous = completedAt;
    setCompletedAt(done ? null : new Date().toISOString());
    setSaving(true);
    setError(null);
    try {
      const saved = done
        ? await taskRepository.uncompleteTask(task.id)
        : await taskRepository.completeTask(task.id);
      setCompletedAt(saved.completed_at);
      onChanged?.({ ...task, completed_at: saved.completed_at });
    } catch (failure) {
      setCompletedAt(previous);
      setError(
        isNetworkError(failure)
          ? 'Could not reach the server. Check your connection and try again.'
          : 'Could not update this task. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close task"
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />
      <View accessibilityViewIsModal style={styles.card}>
        <View style={styles.topRow}>
          <View style={[styles.icon, { backgroundColor: color }]}>
            <Ionicons name={TASK_TYPE_ICONS[task.task_type]} size={22} color="#fff" />
          </View>
          <Text style={styles.type}>{showType ? typeLabel : ''}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={12}
            onPress={onClose}
          >
            <Ionicons name="close" size={24} color={palette.text} />
          </Pressable>
        </View>

        <Text accessibilityRole="header" style={[styles.title, done && styles.titleDone]}>
          {task.title}
        </Text>

        <ScrollView style={styles.details}>
          <Detail label="Plant" value={task.plant_name} styles={styles} />
          <Detail label="Date" value={formatDate(task.scheduled_date)} styles={styles} />
          {instructions ? (
            <Detail label="Instructions" value={instructions} styles={styles} />
          ) : null}
        </ScrollView>

        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {completable ? (
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="Mark completed"
              accessibilityState={{ checked: done, busy: saving }}
              onPress={toggle}
              style={[styles.complete, done && styles.completeDone]}
            >
              <Ionicons
                name={done ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={done ? palette.accent : palette.onAccent}
              />
              <Text style={[styles.completeText, done && styles.completeTextDone]}>
                {done ? 'Completed' : 'Mark completed'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.note}>
            This is a date to watch for. It is not something you tick off.
          </Text>
        )}
      </View>
    </View>
  );
}

/** `TaskPopup` in its own modal, for screens that are not already showing one. */
export function TaskPopupModal(props: TaskPopupProps) {
  return (
    <Modal
      visible={props.task !== null}
      transparent
      animationType="fade"
      onRequestClose={props.onClose}
    >
      <TaskPopup {...props} />
    </Modal>
  );
}

function Detail({
  label,
  value,
  styles,
}: {
  label: string;
  value: string;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      backgroundColor: palette.overlay,
    },
    card: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '80%',
      borderRadius: 24,
      padding: 20,
      backgroundColor: palette.panel,
    },
    topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    icon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    type: { flex: 1, fontSize: 14, opacity: 0.7 },
    title: { fontSize: 22, fontWeight: 'bold', marginTop: 16 },
    titleDone: { textDecorationLine: 'line-through', opacity: 0.5 },
    details: { marginTop: 16, flexGrow: 0 },
    detail: { marginBottom: 12 },
    detailLabel: { fontSize: 12, fontWeight: '600', opacity: 0.6, textTransform: 'uppercase' },
    detailValue: { fontSize: 16, marginTop: 2, lineHeight: 22 },
    note: { marginTop: 4, textAlign: 'center', opacity: 0.6 },
    error: { marginTop: 8, color: palette.danger, textAlign: 'center' },
    // The completion button sits at the bottom right of the card.
    footer: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 },
    complete: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: palette.accent,
      backgroundColor: palette.accent,
    },
    completeDone: { backgroundColor: 'transparent' },
    completeText: { fontSize: 15, fontWeight: '600', color: palette.onAccent },
    completeTextDone: { color: palette.text },
  });
