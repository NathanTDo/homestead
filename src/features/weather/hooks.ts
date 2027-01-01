import { useAsyncData } from '@/hooks/useAsyncData';
import { geocodeLocation } from '@/services/weather/openMeteo';
import type { FarmForecast } from '@/services/weather/forecast';
import type { Farm } from '@/types';
import { getFarmForecast } from './cache';

export interface FarmWeather {
  forecast: FarmForecast;
  /** The network failed and this is an older, cached forecast. */
  stale: boolean;
  /** When the forecast was fetched, in ms since the epoch. */
  fetchedAt: number;
}

/**
 * The forecast for the farm's location, through the cache. Uses the farm's saved coordinates;
 * a farm with only a location text is geocoded first. `data` is null when the farm has no
 * location or the text matches no place. Loads in the background and never throws: a failure
 * shows up as `error` (and `offline`), and a cached forecast is returned as `stale` instead.
 */
export function useFarmWeather(farm: Pick<Farm, 'latitude' | 'longitude' | 'location'>) {
  const { latitude, longitude, location } = farm;
  return useAsyncData<FarmWeather | null>(
    async () => {
      let lat = latitude;
      let lon = longitude;
      // `== null` also covers undefined: a database without the structured-location columns omits them.
      if (lat == null || lon == null) {
        if (!location) return null;
        const point = await geocodeLocation(location);
        if (!point) return null;
        lat = point.latitude;
        lon = point.longitude;
      }
      return getFarmForecast(lat, lon);
    },
    `farm-weather:${latitude ?? ''},${longitude ?? ''},${location ?? ''}`,
  );
}
