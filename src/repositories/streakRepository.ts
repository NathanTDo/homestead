import { supabase } from '@/services/supabase/client';
import type { WeeklyStreak } from '@/types';

/** The signed-in user's weekly streak. The server works it out from their completed tasks. */
export async function getWeeklyStreak(): Promise<WeeklyStreak> {
  const { data, error } = await supabase.rpc('get_weekly_streak');
  if (error) throw error;
  return data as WeeklyStreak;
}

/** Tells the server which time zone the user is in. Only later completions use a new zone. */
export async function setTimezone(timezone: string): Promise<void> {
  const { error } = await supabase.rpc('set_my_timezone', { p_timezone: timezone });
  if (error) throw error;
}
