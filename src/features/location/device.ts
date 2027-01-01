/**
 * Thin wrapper over expo-location. Foreground ("while using the app") permission only. The app
 * never asks for background location. `getPermissionState` never prompts; `requestPermission`
 * must only run from an explicit user action, after the app has explained why.
 */
import * as Location from 'expo-location';
import { Linking } from 'react-native';
import type { FarmLocation } from '@/types';
import { fromDevice, toPermissionState, type PermissionState } from './logic';

/** Messages of the errors thrown by `getDeviceLocation`. */
export type LocationErrorCode =
  'location_permission_denied' | 'location_services_disabled' | 'location_unavailable';

const POSITION_TIMEOUT_MS = 15000;

const fail = (code: LocationErrorCode) => new Error(code);

export async function getPermissionState(): Promise<PermissionState> {
  return toPermissionState(await Location.getForegroundPermissionsAsync());
}

/**
 * Shows the system prompt. The system shows it at most once on iOS; when it will not show
 * again the result is `blocked` and nothing is asked.
 */
export async function requestPermission(): Promise<PermissionState> {
  const current = await Location.getForegroundPermissionsAsync();
  if (!current.granted && !current.canAskAgain) return 'blocked';
  return toPermissionState(await Location.requestForegroundPermissionsAsync());
}

/** Opens this app's page in the system Settings, for a `blocked` permission. */
export function openLocationSettings(): Promise<void> {
  return Linking.openSettings();
}

/**
 * The device's current position with its place. Approximate location (iOS "Precise Location"
 * off, Android coarse) is enough. Throws an Error with a LocationErrorCode message. A failed
 * reverse geocode is not an error: the result then has coordinates only.
 * Does not prompt: call `requestPermission` first.
 */
export async function getDeviceLocation(): Promise<FarmLocation> {
  if (!(await Location.getForegroundPermissionsAsync()).granted) {
    throw fail('location_permission_denied');
  }
  if (!(await Location.hasServicesEnabledAsync())) throw fail('location_services_disabled');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { coords } = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(fail('location_unavailable')), POSITION_TIMEOUT_MS);
      }),
    ]);
    const address = await Location.reverseGeocodeAsync(coords)
      .then((results) => results[0] ?? null)
      .catch(() => null);
    return fromDevice(coords, address);
  } catch {
    throw fail('location_unavailable');
  } finally {
    clearTimeout(timer);
  }
}
