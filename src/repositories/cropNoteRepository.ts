import { supabase } from '@/services/supabase/client';
import type { CropNote } from '@/types';
/** A crop's notes, newest first. */
export async function listNotes(farmCropId: string): Promise<CropNote[]> {
  const { data, error } = await supabase
    .from('crop_notes')
    .select('*')
    .eq('farm_crop_id', farmCropId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
export async function addNote(farmCropId: string, body: string): Promise<CropNote> {
  const { data, error } = await supabase
    .from('crop_notes')
    .insert({ farm_crop_id: farmCropId, body: body.trim() })
    .select()
    .single();
  if (error) throw error;
  return data;
}
