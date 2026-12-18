import { supabase } from '@/services/supabase/client';
import type { Plant, Season } from '@/types';

/** Lists the catalog, optionally filtered by a name search. */
export async function searchPlants(query?: string): Promise<Plant[]> {
  let request = supabase.from('plants').select('*').order('name');
  const term = query?.trim();
  if (term) {
    // Escape LIKE wildcards so user input is matched literally.
    const escaped = term.replace(/[\\%_]/g, (c) => `\\${c}`);
    request = request.ilike('name', `%${escaped}%`);
  }
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

/** Lists only the plants with the given ids, e.g. those in the user's collection. */
export async function listPlantsByIds(ids: readonly string[]): Promise<Plant[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('plants')
    .select('*')
    .in('id', [...ids])
    .order('name');
  if (error) throw error;
  return data;
}

export async function getPlantBySlug(slug: string): Promise<Plant | null> {
  const { data, error } = await supabase.from('plants').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data;
}

/** Seasons each plant can be grown in, from its active growing templates. */
export async function listPlantSeasons(): Promise<{ plant_id: string; season: Season }[]> {
  const { data, error } = await supabase
    .from('growing_templates')
    .select('plant_id, season')
    .eq('is_active', true);
  if (error) throw error;
  return data;
}
