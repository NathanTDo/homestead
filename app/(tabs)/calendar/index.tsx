import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarGrid,
  CalendarHeader,
  PlantFilter,
  SwipeableMonth,
  TaskListSheet,
  type PlantFilterOption,
} from '@/components/calendar';
import { useTabBarSpace } from '@/components/navigation';
import { ErrorState } from '@/components/common';
import { Text, View } from '@/components/Themed';
import {
  buildMonthGrid,
  currentMonth,
  monthLabel,
  shiftMonth,
  useCalendarTasks,
  useMonthPages,
  harvestWindowsOn,
  useHarvestWindows,
  type HarvestWindow,
  type MonthRef,
} from '@/features/calendar';
import { useFarm } from '@/features/farm';
import { usePlants } from '@/features/plants';
import { type Palette, useThemedStyles } from '@/theme';
import type { CalendarTask } from '@/types';
import { todayIso } from '@/utils/dates';

export default function CalendarScreen() {
  const styles = useThemedStyles(createStyles);
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { crops } = useFarm();
  const { allPlants } = usePlants('');

  const [month, setMonth] = useState<MonthRef>(() => currentMonth());
  const [plantId, setPlantId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Only active crops have tasks, so they are the filter choices.
  const filterOptions = useMemo<PlantFilterOption[]>(
    () =>
      crops
        .filter((crop) => crop.status === 'active')
        .map((crop) => ({
          plantId: crop.plant_id,
          name: allPlants.find((plant) => plant.id === crop.plant_id)?.name ?? '',
        }))
        .filter((option) => option.name !== ''),
    [crops, allPlants],
  );
  // If the chosen plant is no longer an active crop, fall back to all plants.
  const activePlantId = filterOptions.some((o) => o.plantId === plantId) ? plantId : null;

  const { tasksByDate, loading, error, offline, reload, refresh } = useCalendarTasks(
    month,
    activePlantId,
  );

  const pages = useMonthPages(month, activePlantId, { tasksByDate, loading });
  const { windows: harvestWindows, refresh: refreshHarvest } = useHarvestWindows(activePlantId);
  // Coming back from a task screen: pick up changes such as a completed task, without a spinner.
  const hasFocusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) {
        refresh();
        refreshHarvest();
      }
      hasFocusedOnce.current = true;
    }, [refresh, refreshHarvest]),
  );

  const previousMonth = shiftMonth(month, -1);
  const nextMonth = shiftMonth(month, 1);
  const today = todayIso();
  const grid = (ref: MonthRef, tasks: typeof tasksByDate, interactive: boolean) => (
    <CalendarGrid
      weeks={buildMonthGrid(ref)}
      tasksByDate={tasks}
      today={today}
      harvestWindows={harvestWindows}
      onSelectDate={interactive ? setSelectedDate : () => {}}
    />
  );
  const selectedWindows = selectedDate ? harvestWindowsOn(selectedDate, harvestWindows) : [];
  const selectedTasks = selectedDate ? (tasksByDate.get(selectedDate) ?? []) : [];

  function openTask(task: CalendarTask) {
    setSelectedDate(null);
    router.push(`/calendar/task/${task.id}`);
  }

  function openHarvestWindow(window: HarvestWindow) {
    setSelectedDate(null);
    router.push(`/calendar/harvest/${window.farm_crop_id}`);
  }
  return (
    <ScrollView
      style={{ paddingTop: insets.top }}
      contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
    >
      <Text accessibilityRole="header" style={styles.title}>
        Calendar
      </Text>

      {filterOptions.length > 0 ? (
        <View style={styles.filter}>
          <PlantFilter
            plants={filterOptions}
            selectedPlantId={activePlantId}
            onChange={setPlantId}
          />
        </View>
      ) : null}

      <View style={styles.panel}>
        <CalendarHeader
          label={monthLabel(month)}
          onPrevious={() => setMonth((m) => shiftMonth(m, -1))}
          onNext={() => setMonth((m) => shiftMonth(m, 1))}
        />
        <SwipeableMonth
          monthIndex={month.year * 12 + month.month}
          onSwipe={(delta) => setMonth((m) => shiftMonth(m, delta))}

          previous={grid(previousMonth, pages.previous, false)}
          current={grid(month, pages.current, true)}
          next={grid(nextMonth, pages.next, false)}
        />
      </View>

      {error ? (
        <ErrorState
          fullScreen={false}
          message="Could not load your tasks."
          offline={offline}
          onRetry={reload}
        />
      ) : null}

      <TaskListSheet
        date={selectedDate}
        tasks={selectedTasks}
        harvestWindows={selectedWindows}
        onClose={() => setSelectedDate(null)}
        onSelectTask={openTask}
        onSelectHarvestWindow={openHarvestWindow}
      />
    </ScrollView>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    content: { paddingBottom: 32 },
    title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginVertical: 12 },
    panel: {
      marginHorizontal: 16,
      padding: 8,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: palette.calendarFrameBorder,
      backgroundColor: palette.calendarFrame,
    },
    filter: { paddingHorizontal: 16, paddingTop: 4 },
    status: { marginTop: 16, paddingHorizontal: 24, gap: 12 },
    message: { textAlign: 'center', opacity: 0.7 },
  });
