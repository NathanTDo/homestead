import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/navigation';
import { ErrorState, LoadingState, Snackbar } from '@/components/common';
import {
  PlantCatalogBanner,
  DailyTasks,
  GardenPreview,
  HomeHeader,
  WeeklyStreak,
} from '@/components/home';
import { TaskPopupModal } from '@/components/tasks';
import { WeatherCard } from '@/components/weather';
import { useFarm } from '@/features/farm';
import { usePlantSortMode, usePlants, useSortContext, useSortedPlants } from '@/features/plants';
import { useWeeklyStreak } from '@/features/streak';
import {
  usePlantProgress,
  UPCOMING_TASK_FETCH,
  useTodaysTasks,
  useUpcomingTasks,
} from '@/features/tasks';
import type { WateringTask } from '@/features/weather';
import type { CalendarTask, Plant } from '@/types';

interface TaskNotice {
  /** Changes with each notice, so the timer of a new notice starts over. */
  id: string;
  message: string;
}

export default function HomeScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { farm, crops } = useFarm();
  const { allPlants, loading, error, offline, reload } = usePlants('');
  const daily = useTodaysTasks();
  const refreshDaily = daily.refresh;
  // Tomorrow's tasks, for the watering advice on the weather card.
  const upcoming = useUpcomingTasks(UPCOMING_TASK_FETCH);
  const refreshUpcoming = upcoming.refresh;
  const { progressByPlant, refresh: refreshProgress } = usePlantProgress();
  const streak = useWeeklyStreak();
  const refreshStreak = streak.refresh;
  // The notice at the bottom, shown when saving a task failed.
  const [notice, setNotice] = useState<TaskNotice | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);

  async function handleCompleteDaily(task: CalendarTask) {
    if (await daily.completeTask(task.id)) {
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
        refreshDaily();
        refreshUpcoming();
        refreshProgress();
        refreshStreak();
      }
      hasFocusedOnce.current = true;
    }, [refreshDaily, refreshUpcoming, refreshProgress, refreshStreak]),
  );

  // Null while loading or when either load failed: the card then shows no advice.
  const wateringTasks = useMemo<WateringTask[] | null>(() => {
    if (daily.loading || daily.error || upcoming.loading || upcoming.error) return null;
    return [...daily.tasks, ...upcoming.tasks]
      .filter((t) => t.task_type === 'watering' && !t.completed_at)
      .map((t) => ({
        plantId: t.plant_id,
        plantName: t.plant_name,
        scheduledDate: t.scheduled_date,
      }));
  }, [daily.loading, daily.error, daily.tasks, upcoming.loading, upcoming.error, upcoming.tasks]);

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
        <HomeHeader onPressProfile={() => router.push('/profile')} />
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
        <WeatherCard
          farm={farm}
          wateringTasks={wateringTasks}
          onChangeLocation={() => router.push('/location')}
        />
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
          <GardenPreview
            plants={sortedFarmPlants}
            progressByPlant={progressByPlant}
            today={daily.today}
            onPressPlant={(plant) => router.push(`/plant/${plant.slug}`)}
            onViewAll={() => router.push('/plants')}
          />
        )}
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
        <PlantCatalogBanner onPress={() => router.navigate('/catalog')} />
      </ScrollView>
      {notice ? (
        <Snackbar
          key={notice.id}
          message={notice.message}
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
          refreshDaily();
          refreshUpcoming();
          refreshProgress();
          refreshStreak();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 24, paddingHorizontal: 16 },
});
