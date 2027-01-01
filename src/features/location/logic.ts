import type { PlaceResult } from '@/services/weather/openMeteo';
import type { FarmLocation } from '@/types';

/**
 * What the app can do about location permission:
 * - `undetermined`: never asked. Show our explanation, then request on the user's tap.
 * - `denied`: refused, but the system would still show the prompt (Android).
 * - `blocked`: refused and the system will not prompt again. Send the user to Settings.
 */
export type PermissionState = 'granted' | 'undetermined' | 'denied' | 'blocked';

export type PermissionLike = { granted: boolean; canAskAgain: boolean; status: string };

export function toPermissionState(response: PermissionLike): PermissionState {
  if (response.granted) return 'granted';
  if (response.status === 'undetermined') return 'undetermined';
  return response.canAskAgain ? 'denied' : 'blocked';
}

const clean = (value: string | null | undefined) => value?.trim() || null;

/** The parts of an expo-location reverse geocode result that the app reads. */
export interface AddressLike {
  city?: string | null;
  subregion?: string | null;
  district?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country?: string | null;
}

/** Builds the device location from coordinates and an address (null when geocoding failed). */
export function fromDevice(
  coords: { latitude: number; longitude: number },
  address: AddressLike | null,
): FarmLocation {
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    // Some countries report no city; the next-largest area is a better label than none.
    city: clean(address?.city) ?? clean(address?.subregion) ?? clean(address?.district),
    region: clean(address?.region),
    postalCode: clean(address?.postalCode),
    country: clean(address?.country),
    source: 'device',
  };
}

/**
 * Builds a farm location from a search result. A zip code search keeps the zip the user typed;
 * a name search does not guess one of the place's several postal codes.
 */
export function fromPlace(place: PlaceResult, query: string): FarmLocation {
  const zip = /^(\d{5})(?:-\d{4})?$/.exec(query.trim())?.[1] ?? null;
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    city: place.name,
    region: place.region,
    postalCode: zip,
    country: place.country,
    source: zip ? 'zip' : 'search',
  };
}

/** A short label such as "Sacramento, CA" (or the parts available), for display before saving. */
export function describeLocation(location: FarmLocation): string {
  const parts = [location.city, location.region].filter(Boolean).join(', ');
  return (
    parts ||
    location.postalCode ||
    location.country ||
    `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`
  );
}
