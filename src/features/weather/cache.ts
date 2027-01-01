import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchFarmForecast,
  revalidateForecast,
  type FarmForecast,
} from '@/services/weather/forecast';

/** A cached forecast younger than this is used without asking the network. */
export const FRESH_MS = 30 * 60 * 1000;
/** On a network failure an older cached forecast is still shown, up to this age. */
export const MAX_STALE_MS = 12 * 60 * 60 * 1000;

export interface CachedForecast {
  forecast: FarmForecast;
  /** The network failed and this is an older forecast. */
  stale: boolean;
  fetchedAt: number;
}

interface Stored {
  fetchedAt: number;
  forecast: FarmForecast;
}

/** About 1 km: nearby points share one cache entry and one request. */
const cacheKey = (lat: number, lon: number) =>
  `homestead.weather.v1.${lat.toFixed(2)},${lon.toFixed(2)}`;

async function read(key: string): Promise<Stored | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const stored = raw ? (JSON.parse(raw) as Stored) : null;
    if (!stored || typeof stored.fetchedAt !== 'number') return null;
    return { fetchedAt: stored.fetchedAt, forecast: revalidateForecast(stored.forecast) };
  } catch {
    // Corrupt or older-shape entry: ignored, so the network is asked instead.
    return null;
  }
}

const inFlight = new Map<string, Promise<CachedForecast>>();

/**
 * The forecast for a point: the cache when fresh, else the network. If the network fails, a
 * cached forecast up to 12 hours old is returned with `stale: true`; otherwise the error is
 * thrown. Concurrent calls for the same rounded point share one request. `force` skips the
 * fresh check (pull to refresh). A storage failure never fails the call.
 */
export function getFarmForecast(
  latitude: number,
  longitude: number,
  { force = false, now = Date.now() }: { force?: boolean; now?: number } = {},
): Promise<CachedForecast> {
  const key = cacheKey(latitude, longitude);
  const pending = inFlight.get(key);
  if (pending) return pending;
  const request = (async (): Promise<CachedForecast> => {
    const cached = await read(key);
    if (cached && !force && now - cached.fetchedAt < FRESH_MS) {
      return { forecast: cached.forecast, stale: false, fetchedAt: cached.fetchedAt };
    }
    try {
      const forecast = await fetchFarmForecast(latitude, longitude);
      AsyncStorage.setItem(key, JSON.stringify({ fetchedAt: now, forecast })).catch(() => {});
      return { forecast, stale: false, fetchedAt: now };
    } catch (error) {
      if (cached && now - cached.fetchedAt < MAX_STALE_MS) {
        return { forecast: cached.forecast, stale: true, fetchedAt: cached.fetchedAt };
      }
      throw error;
    }
  })().finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
}
