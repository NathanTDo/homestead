import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Wind speed (mph) from which dry weather is shown as windy. */
const WINDY_MPH = 20;

/**
 * Short label and icon for a WMO weather code, as returned by Open-Meteo. Clear and partly
 * cloudy skies use night icons when `isDay` is false. Wind replaces the icon only in dry weather.
 */
export function describeWeatherCode(
  code: number,
  { isDay = true, windMph = 0 }: { isDay?: boolean; windMph?: number } = {},
): { label: string; icon: IconName } {
  const dry = code <= 3 || code === 45 || code === 48;
  // Ionicons has no wind glyph, so a flag stands in.
  if (dry && windMph >= WINDY_MPH) return { label: 'Windy', icon: 'flag-outline' };
  if (code === 0) return { label: 'Clear', icon: isDay ? 'sunny-outline' : 'moon-outline' };
  if (code <= 2) {
    return {
      label: 'Partly cloudy',
      icon: isDay ? 'partly-sunny-outline' : 'cloudy-night-outline',
    };
  }
  if (code === 3) return { label: 'Overcast', icon: 'cloud-outline' };
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'cloud-outline' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'rainy-outline' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: 'Rain', icon: 'rainy-outline' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: 'Snow', icon: 'snow-outline' };
  }
  if (code >= 95) return { label: 'Thunderstorm', icon: 'thunderstorm-outline' };
  return { label: 'Cloudy', icon: 'cloud-outline' };
}
