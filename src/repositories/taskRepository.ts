import { supabase } from '@/services/supabase/client';
import type { CalendarTask, GrowingTask } from '@/types';
import { monthRange, type MonthRef } from '@/features/calendar/logic';

export async function listTasks(options: {
  farmCropId?: string;
  from?: string;
  to?: string;
}): Promise<GrowingTask[]> {
  let request = supabase.from('growing_tasks').select('*').order('scheduled_date');
  if (options.farmCropId) request = request.eq('farm_crop_id', options.farmCropId);
  if (options.from) request = request.gte('scheduled_date', options.from);
  if (options.to) request = request.lte('scheduled_date', options.to);
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

export async function setTaskCompleted(taskId: string, completed: boolean): Promise<GrowingTask> {
  const { data, error } = await supabase
    .from('growing_tasks')
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq('id', taskId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

const CALENDAR_COLUMNS =
  'id, task_type, title, description, scheduled_date, completed_at, farm_crop_id, farm_crops!inner(id, plant_id, status, plants!inner(name))';

interface CalendarRow {
  id: string;
  task_type: CalendarTask['task_type'];
  title: string;
  description: string | null;
  scheduled_date: string;
  completed_at: string | null;
  farm_crop_id: string;
  farm_crops: { plant_id: string; plants: { name: string } };
}

function toCalendarTask(row: CalendarRow): CalendarTask {
  return {
    id: row.id,
    task_type: row.task_type,
    title: row.title,
    description: row.description,
    scheduled_date: row.scheduled_date,
    completed_at: row.completed_at,
    farm_crop_id: row.farm_crop_id,
    plant_id: row.farm_crops.plant_id,
    plant_name: row.farm_crops.plants.name,
  };
}

/**
 * Tasks scheduled in a month, with plant names, optionally for one plant. Tasks of archived
 * (removed) crops are left out. They stay in the database as history.
 */
export async function getTasksForMonth(
  month: MonthRef,
  plantId?: string | null,
): Promise<CalendarTask[]> {
  const { from, to } = monthRange(month);
  let request = supabase
    .from('growing_tasks')
    .select(CALENDAR_COLUMNS)
    .gte('scheduled_date', from)
    .lt('scheduled_date', to)
    .neq('farm_crops.status', 'archived')
    .order('scheduled_date')
    .order('created_at');
  if (plantId) request = request.eq('farm_crops.plant_id', plantId);
  const { data, error } = await request;
  if (error) throw error;
  return (data as unknown as CalendarRow[]).map(toCalendarTask);
}

/**
 * The maturity and "harvest window begins" and "harvest window ends" tasks of every crop that
 * is not archived, in any month, optionally for one plant. The calendar draws windows that
 * cross months from these.
 */
export async function getHarvestTasks(plantId?: string | null): Promise<CalendarTask[]> {
  let request = supabase
    .from('growing_tasks')
    .select(CALENDAR_COLUMNS)
    .in('task_type', ['maturity', 'harvest_start', 'harvest_end'])
    .neq('farm_crops.status', 'archived');
  if (plantId) request = request.eq('farm_crops.plant_id', plantId);
  const { data, error } = await request;
  if (error) throw error;
  return (data as unknown as CalendarRow[]).map(toCalendarTask);
}
/**
 * The next tasks that are not done, from a day onward, soonest first, with plant names. Tasks
 * of archived (removed) crops are left out.
 */
export async function getUpcomingTasks(from: string, limit: number): Promise<CalendarTask[]> {
  const { data, error } = await supabase
    .from('growing_tasks')
    .select(CALENDAR_COLUMNS)
    .gte('scheduled_date', from)
    .is('completed_at', null)
    .neq('farm_crops.status', 'archived')
    .order('scheduled_date')
    .order('created_at')
    .limit(limit);
  if (error) throw error;
  return (data as unknown as CalendarRow[]).map(toCalendarTask);
}
/** Every task scheduled on one day, done or not, with plant names. Archived crops are left out. */
export async function getTasksForDay(date: string): Promise<CalendarTask[]> {
  const { data, error } = await supabase
    .from('growing_tasks')
    .select(CALENDAR_COLUMNS)
    .eq('scheduled_date', date)
    .neq('farm_crops.status', 'archived')
    .order('created_at');
  if (error) throw error;
  return (data as unknown as CalendarRow[]).map(toCalendarTask);
}

/** What progress is worked out from: one task, with the plant it belongs to. */
export interface ProgressRow {
  task_type: CalendarTask['task_type'];
  completed_at: string | null;
  scheduled_date: string;
  plant_id: string;
}

/**
 * The type, date, completion and plant of every task of crops that are not archived. Progress is
 * derived from these rows, so it is never stored. A task moved to another crop shows up under
 * that crop's plant on the next fetch.
 */
export async function getProgressRows(): Promise<ProgressRow[]> {
  const { data, error } = await supabase
    .from('growing_tasks')
    .select('task_type, completed_at, scheduled_date, farm_crops!inner(plant_id, status)')
    .neq('farm_crops.status', 'archived');
  if (error) throw error;
  return (
    data as unknown as {
      task_type: ProgressRow['task_type'];
      completed_at: string | null;
      scheduled_date: string;
      farm_crops: { plant_id: string };
    }[]
  ).map((row) => ({
    task_type: row.task_type,
    completed_at: row.completed_at,
    scheduled_date: row.scheduled_date,
    plant_id: row.farm_crops.plant_id,
  }));
}

/** One task with its plant name, or null if it does not exist or is not visible to the user. */
export async function getTaskById(taskId: string): Promise<CalendarTask | null> {
  const { data, error } = await supabase
    .from('growing_tasks')
    .select(CALENDAR_COLUMNS)
    .eq('id', taskId)
    .maybeSingle();
  if (error) throw error;
  return data ? toCalendarTask(data as unknown as CalendarRow) : null;
}

export function completeTask(taskId: string): Promise<GrowingTask> {
  return setTaskCompleted(taskId, true);
}

export function uncompleteTask(taskId: string): Promise<GrowingTask> {
  return setTaskCompleted(taskId, false);
}
