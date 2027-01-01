export { describeWeatherCode } from './conditions';
export { getFarmForecast } from './cache';
export type { CachedForecast } from './cache';
export { useFarmWeather } from './hooks';
export type { FarmWeather } from './hooks';
export {
  buildReminders,
  classifyWeather,
  formatInterval,
  summarizeForecast,
  todayIndexAt,
  wateringAdvice,
} from './logic';
export type {
  DailyForecast,
  ForecastSummary,
  WateringAdvice,
  WateringReminder,
  WateringTask,
} from './logic';
