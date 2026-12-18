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
import { WeatherWidget } from '@/components/weather';
import { useFarm } from '@/features/farm';
import { usePlantSortMode, usePlants, useSortContext, useSortedPlants } from '@/features/plants';
import { useWeeklyStreak } from '@/features/streak';
import { usePlantProgress, useTodaysTasks } from '@/features/tasks';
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
        refreshProgress();
        refreshStreak();
      }
      hasFocusedOnce.current = true;
    }, [refreshDaily, refreshProgress, refreshStreak]),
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
        <HomeHeader onPressSettings={() => router.navigate('/settings')} />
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
        <PlantCatalogBanner onPress={() => router.push('/plants/catalog')} />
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
