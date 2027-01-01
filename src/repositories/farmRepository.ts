import { supabase } from '@/services/supabase/client';
import type { Farm, FarmLocation, OnboardingData } from '@/types';

export interface CreateFarmInput {
  name: string;
  location?: string | null;
  farming_method?: string;
}

export async function listFarms(): Promise<Farm[]> {
  const { data, error } = await supabase.from('farms').select('*').order('created_at');
  if (error) throw error;
  return data;
}

export async function getFarm(farmId: string): Promise<Farm | null> {
  const { data, error } = await supabase.from('farms').select('*').eq('id', farmId).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * The farm the user belongs to (their oldest membership). The MVP has one farm per user.
 * Returns null if the user has no farm.
 */
export async function getFarmForUser(userId: string): Promise<Farm | null> {
  const { data, error } = await supabase
    .from('farm_members')
    .select('farms(*)')
    .eq('user_id', userId)
    .order('created_at')
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  const farm = (data as unknown as { farms: Farm | Farm[] | null } | null)?.farms;
  return (Array.isArray(farm) ? farm[0] : farm) ?? null;
}

/**
 * Creates the user's farm, adds them as owner, and marks onboarding complete, all in one
 * database transaction. The user is taken from the session, never from the client.
 * `onboardingData.interested_produce` holds plant slugs; up to 5 become planned crops.
 * Throws an Error whose message is one of: not_authenticated, invalid_farm_name,
 * invalid_onboarding_data, too_many_crops, invalid_plant, profile_not_found,
 * already_onboarded.
 */
export async function createFarmWithMember(
  name: string,
  onboardingData: OnboardingData,
): Promise<string> {
  const { data, error } = await supabase.rpc('create_farm_with_member', {
    p_farm_name: name,
    p_onboarding_data: onboardingData,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function updateFarm(farmId: string, updates: Partial<CreateFarmInput>): Promise<Farm> {
  const { data, error } = await supabase
    .from('farms')
    .update(updates)
    .eq('id', farmId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Sets the farm's location (a zip code or place name), or clears it with an empty string.
 * Only a farm owner can do this. Returns the saved, trimmed location, or null if cleared.
 * Throws an Error whose message is one of: not_authenticated, invalid_location, farm_not_found.
 */
export async function updateFarmLocation(farmId: string, location: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('update_farm_location', {
    p_farm_id: farmId,
    p_location: location,
  });
  if (error) throw new Error(error.message);
  return (data as string | null) ?? null;
}

/**
 * Saves a confirmed location (coordinates and place parts) and returns the label that the
 * database stored in `farms.location`, e.g. "Sacramento, CA". Only a farm owner can do this.
 * Throws an Error whose message is one of: not_authenticated, invalid_location, farm_not_found.
 */
export async function updateFarmLocationDetails(
  farmId: string,
  location: FarmLocation,
): Promise<string> {
  const { data, error } = await supabase.rpc('update_farm_location_details', {
    p_farm_id: farmId,
    p_latitude: location.latitude,
    p_longitude: location.longitude,
    p_city: location.city,
    p_region: location.region,
    p_postal_code: location.postalCode,
    p_country: location.country,
    p_source: location.source,
  });
  if (error) throw new Error(error.message);
  return data as string;
}
