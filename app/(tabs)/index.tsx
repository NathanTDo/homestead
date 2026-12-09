import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/navigation';
import { ErrorState, LoadingState, Snackbar } from '@/components/common';
import { DailyTasks, PlantOverview, TaskOverview, WeeklyStreak } from '@/components/home';
import { TaskPopupModal } from '@/components/tasks';
import { Text, View } from '@/components/Themed';
import { WeatherWidget } from '@/components/weather';
import { type Palette, usePalette, useThemedStyles } from '@/theme';
import { useFarm } from '@/features/farm';
import { usePlantSortMode, usePlants, useSortContext, useSortedPlants } from '@/features/plants';
import { useWeeklyStreak } from '@/features/streak';
import { usePlantProgress, useTodaysTasks, useUpcomingTasks } from '@/features/tasks';
import type { CalendarTask, Plant } from '@/types';

interface TaskNotice {
  /** Changes with each notice, so the timer of a new notice starts over. */
  id: string;
  message: string;
  /** The task the "Undo" button puts back. No button without it. */
  undoTaskId?: string;
}

export default function HomeScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { farm, crops } = useFarm();
  const { allPlants, loading, error, offline, reload } = usePlants('');
  const upcoming = useUpcomingTasks();
  const { refresh: refreshTasks, completeTask, undoCompleteTask } = upcoming;
  const daily = useTodaysTasks();
  const refreshDaily = daily.refresh;
  const { progressByPlant, refresh: refreshProgress } = usePlantProgress();
  const streak = useWeeklyStreak();
  const refreshStreak = streak.refresh;
  // The notice at the bottom: "Task completed" with Undo, or a message when saving failed.
  const [notice, setNotice] = useState<TaskNotice | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);

  async function handleComplete(task: CalendarTask) {
    const id = task.id;
    setNotice({ id: `done:${id}`, message: 'Task completed', undoTaskId: id });
    if (await completeTask(id)) {
      refreshDaily();
      refreshProgress();
      refreshStreak();
    } else {
      setNotice({ id: `fail:${id}`, message: 'Could not complete the task. Try again.' });
    }
  }

  async function handleUndo(taskId: string) {
    setNotice(null);
    if (await undoCompleteTask(taskId)) {
      refreshDaily();
      refreshProgress();
      refreshStreak();
    } else {
      setNotice({ id: `undo-fail:${taskId}`, message: 'Could not undo. The task is still done.' });
    }
  }
  async function handleCompleteDaily(task: CalendarTask) {
    if (await daily.completeTask(task.id)) {
      refreshTasks();
      refreshProgress();
      refreshStreak();
    } else {
      setNotice({ id: `fail:${task.id}`, message: 'Could not complete the task. Try again.' });
    }
  }

  // Kept apart from the list, so the popup stays open when a done task leaves the list.
  const [openTask, setOpenTask] = useState<CalendarTask | null>(null);

  // Coming back from the calendar or a task: pick up completed tasks, without a spinner.
  const hasFocusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) {
        refreshTasks();
        refreshDaily();
        refreshProgress();
        refreshStreak();
      }
      hasFocusedOnce.current = true;
    }, [refreshTasks, refreshDaily, refreshProgress, refreshStreak]),
  );

  const location = (farm.location ?? '').trim() || null;

  const farmPlants = useMemo(
    () =>
      crops
        .map((crop) => allPlants.find((plant) => plant.id === crop.plant_id))
        .filter((plant): plant is Plant => plant !== undefined),
    [crops, allPlants],
  );
  const plantSort = usePlantSortMode('home');
  const sortContext = useSortContext([plantSort.mode], farm.location, crops);
  const sortedFarmPlants = useSortedPlants(farmPlants, plantSort.mode, sortContext);

  return (
    <>
      <ScrollView
        style={{ paddingTop: insets.top }}
        contentContainerStyle={[styles.container, { paddingBottom: tabBarSpace }]}
      >
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={styles.title}>
            Home
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settings"
            hitSlop={12}
            onPress={() => router.navigate('/settings')}
            style={styles.cog}
          >
            <Ionicons name="settings-outline" size={26} color={palette.text} />
          </Pressable>
        </View>
        {streak.loading ? (
          <LoadingState fullScreen={false} message="Loading your streak" />
        ) : streak.error || !streak.data ? (
          <ErrorState
            fullScreen={false}
            message="Could not load your streak."
            offline={streak.offline}
            onRetry={streak.reload}
          />
        ) : (
          <WeeklyStreak streak={streak.data} />
        )}
        <WeatherWidget location={location} />
        {loading ? (
          <LoadingState fullScreen={false} message="Loading your plants" />
        ) : error ? (
          <ErrorState
            fullScreen={false}
            message="Could not load your plants."
            offline={offline}
            onRetry={reload}
          />
        ) : (
          <PlantOverview
            plants={sortedFarmPlants}
            sort={{ mode: plantSort.mode, onChange: plantSort.setMode }}
            progressByPlant={progressByPlant}
            onPressPlant={(plant) => router.push(`/plants/${plant.slug}`)}
            onViewAll={() => router.push('/plants')}
          />
        )}
        {daily.loading ? (
          <LoadingState fullScreen={false} message="Loading today's tasks" />
        ) : daily.error ? (
          <ErrorState
            fullScreen={false}
            message="Could not load today's tasks."
            offline={daily.offline}
            onRetry={daily.reload}
          />
        ) : (
          <DailyTasks
            tasks={daily.tasks}
            today={daily.today}
            onPressTask={setOpenTask}
            onCompleteTask={handleCompleteDaily}
          />
        )}
        {upcoming.loading ? (
          <LoadingState fullScreen={false} message="Loading your tasks" />
        ) : upcoming.error ? (
          <ErrorState
            fullScreen={false}
            message="Could not load your tasks."
            offline={upcoming.offline}
            onRetry={upcoming.reload}
          />
        ) : (
          <TaskOverview
            tasks={upcoming.tasks}
            today={upcoming.today}
            onPressTask={setOpenTask}
            onCompleteTask={handleComplete}
            onSeeCalendar={() => router.push('/calendar')}
          />
        )}
      </ScrollView>
      {notice ? (
        <Snackbar
          key={notice.id}
          message={notice.message}
          action={
            notice.undoTaskId
              ? { label: 'Undo', onPress: () => handleUndo(notice.undoTaskId!) }
              : undefined
          }
          onDismiss={clearNotice}
          bottomOffset={tabBarSpace}
        />
      ) : null}
      {/* Outside the scroll view, so the popup is not tied to the scrolling content. */}
      <TaskPopupModal
        task={openTask}
        onClose={() => setOpenTask(null)}
        onChanged={(saved) => {
          setOpenTask(saved);
          refreshTasks();
          refreshDaily();
          refreshProgress();
          refreshStreak();
        }}
      />
    </>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: { paddingBottom: 24, paddingHorizontal: 16 },
    titleRow: { justifyContent: 'center', marginVertical: 12 },
    title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
    cog: { position: 'absolute', right: 0 },
  });
