import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Button, ProgressBar } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { TASK_TYPE_ICONS, TASK_TYPE_LABELS } from '@/constants/taskTypes';
import type { CropOverview } from '@/features/crops';
import { describeTaskDate } from '@/features/tasks';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import type { CropNote, Plant } from '@/types';
import { formatDate, formatShortDate, type IsoDate } from '@/utils/dates';
import { PlantImage } from './PlantImage';
const RING = 110;
const STROKE = 10;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
interface Props {
  plant: Plant;
  overview: CropOverview;
  today: IsoDate;
  notes: CropNote[];
  onToggleTask: (taskId: string, completed: boolean) => void;
  onViewAll: () => void;
  onAddNote: (body: string) => Promise<void>;
  onComplete: () => void;
  photoCount: number;
  onOpenPhotos: () => void;
}
/** The progress tab of a plant in the user's garden. */
export function CropProgress({
  plant,
  overview,
  today,
  notes,
  onToggleTask,
  onViewAll,
  onAddNote,
  onComplete,
  photoCount,
  onOpenPhotos,
}: Props) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [noteError, setNoteError] = useState(false);
  const { percentGrown, stages, care, daysUntilHarvest, harvestDate, upcoming } = overview;
  const latest = notes[0];
  async function saveNote() {
    if (!draft.trim()) return;
    setSaving(true);
    setNoteError(false);
    try {
      await onAddNote(draft);
      setDraft('');
    } catch {
      setNoteError(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <View style={styles.stack}>
      {daysUntilHarvest !== null ? (
        <View style={styles.harvestLine}>
          <Ionicons name="leaf-outline" size={16} color={palette.text} />
          <Text style={styles.harvestText}>
            {daysUntilHarvest === 0 ? 'Harvest time' : `Harvest in ~${daysUntilHarvest} days`}
          </Text>
        </View>
      ) : null}
      <View style={[styles.card, styles.timelineCard]}>
        <View accessible accessibilityLabel={`${percentGrown} percent grown`} style={styles.ring}>
          <Svg width={RING} height={RING} style={styles.svg}>
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              stroke={palette.cardTrack}
              strokeWidth={STROKE}
              fill="none"
            />
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              stroke={palette.cardAccent}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${(CIRCUMFERENCE * percentGrown) / 100} ${CIRCUMFERENCE}`}
              transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
            />
          </Svg>
          <Text style={styles.percent}>{percentGrown}%</Text>
          <Text style={styles.muted}>Grown</Text>
        </View>
        <View style={styles.timeline}>
          <Text style={styles.cardTitle}>Growing Timeline</Text>
          <View style={styles.stages}>
            {stages.map((s) => (
              <View
                key={s.label}
                accessible
                accessibilityLabel={`${s.label}, ${formatShortDate(s.date)}${s.reached ? ', reached' : ''}`}
                style={styles.stage}
              >
                <View style={[styles.dot, s.reached && styles.dotReached]}>
                  <Ionicons
                    name={s.reached ? 'leaf' : 'checkmark'}
                    size={14}
                    color={s.reached ? palette.card : palette.cardTextMuted}
                  />
                </View>
                <Text style={styles.stageLabel}>{s.label}</Text>
                <Text style={styles.stageDate}>{formatShortDate(s.date)}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      <View style={styles.pair}>
        <View style={[styles.card, styles.half]}>
          <Text style={styles.cardLabel}>Care Progress</Text>
          <Text style={styles.big}>{care.percent}% complete</Text>
          <ProgressBar
            progress={care.percent}
            label="Care progress"
            valueText={`${care.done} of ${care.total} care tasks done`}
            color={palette.cardAccent}
            trackColor={palette.cardTrack}
          />
        </View>
        <View style={[styles.card, styles.half]}>
          <Text style={styles.cardLabel}>Days Until Harvest</Text>
          <Text style={styles.big}>{daysUntilHarvest ?? '–'} days</Text>
          {harvestDate ? (
            <Text style={styles.muted}>Est. {formatShortDate(harvestDate)}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            Upcoming Tasks
          </Text>
          <Pressable accessibilityRole="link" onPress={onViewAll} hitSlop={8}>
            <Text style={styles.link}>View All →</Text>
          </Pressable>
        </View>
        {upcoming.length === 0 ? <Text style={styles.muted}>No upcoming tasks.</Text> : null}
        {upcoming.map((t) => {
          const done = t.completed_at !== null;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={`${TASK_TYPE_LABELS[t.task_type]}, due ${describeTaskDate(t.scheduled_date, today)}`}
              onPress={() => onToggleTask(t.id, !done)}
              style={styles.task}
            >
              <Ionicons name={TASK_TYPE_ICONS[t.task_type]} size={22} color={palette.cardText} />
              <View style={styles.taskText}>
                <Text style={styles.taskTitle}>{TASK_TYPE_LABELS[t.task_type]}</Text>
                <Text style={styles.muted}>Due {describeTaskDate(t.scheduled_date, today)}</Text>
              </View>
              <Ionicons
                name={done ? 'checkmark-circle' : 'ellipse-outline'}
                size={26}
                color={palette.cardText}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.notesText}>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              Growth Notes
            </Text>
            <Text style={styles.noteBody}>{latest ? latest.body : 'No notes yet.'}</Text>
            {latest ? (
              <Text style={styles.muted}>{formatDate(latest.created_at.slice(0, 10))}</Text>
            ) : null}
          </View>
          <PlantImage plant={plant} size={72} />
        </View>
        <TextInput
          accessibilityLabel="New growth note"
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a note"
          placeholderTextColor={palette.cardTextMuted}
          maxLength={500}
          multiline
          style={styles.input}
        />
        {noteError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            Could not save the note. Try again.
          </Text>
        ) : null}
        {draft.trim() ? (
          <Button title="Save note" variant="link" onPress={saveNote} loading={saving} />
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Photo Gallery, ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`}
        onPress={onOpenPhotos}
        style={[styles.card, styles.galleryRow]}
      >
        <Ionicons name="images-outline" size={22} color={palette.cardText} />
        <Text style={styles.galleryLabel}>Photo Gallery</Text>
        <Text style={styles.muted}>{photoCount}</Text>
        <Ionicons name="chevron-forward" size={18} color={palette.cardTextMuted} />
      </Pressable>
      <Button title="Mark as Complete" onPress={onComplete} />
    </View>
  );
}
const createStyles = (palette: Palette) =>
  StyleSheet.create({
    stack: { gap: 12 },
    harvestLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    harvestText: { fontSize: 15, fontWeight: '600' },
    card: { padding: 16, borderRadius: 20, backgroundColor: palette.card, gap: 8 },
    timelineCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    ring: {
      width: RING,
      height: RING,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    svg: { position: 'absolute' },
    percent: { fontSize: 26, fontWeight: '700', color: palette.cardText },
    timeline: { flex: 1, gap: 10, backgroundColor: 'transparent' },
    stages: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: 'transparent',
    },
    stage: { alignItems: 'center', gap: 2, backgroundColor: 'transparent' },
    dot: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.cardTrack,
    },
    dotReached: { backgroundColor: palette.cardAccent },
    stageLabel: { fontSize: 11, fontWeight: '600', color: palette.cardText },
    stageDate: { fontSize: 11, color: palette.cardTextMuted },
    pair: { flexDirection: 'row', gap: 12 },
    half: { flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: palette.cardText },
    cardLabel: { fontSize: 13, color: palette.cardText },
    big: { fontSize: 18, fontWeight: '700', color: palette.cardText },
    muted: { fontSize: 12, color: palette.cardTextMuted },
    rowBetween: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      backgroundColor: 'transparent',
    },
    link: { fontSize: 13, fontWeight: '600', color: palette.cardText },
    task: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 44,
      backgroundColor: 'transparent',
    },
    taskText: { flex: 1, backgroundColor: 'transparent' },
    taskTitle: { fontSize: 15, fontWeight: '600', color: palette.cardText },
    notesText: { flex: 1, gap: 4, backgroundColor: 'transparent' },
    noteBody: { fontSize: 14, color: palette.cardText },
    input: {
      minHeight: 44,
      borderRadius: 12,
      padding: 10,
      fontSize: 14,
      color: palette.cardText,
      backgroundColor: palette.cardTrack,
    },
    galleryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
    galleryLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: palette.cardText },
    error: { color: palette.cardText, fontSize: 12 },
  });
