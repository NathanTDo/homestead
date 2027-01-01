# Design: Phase 7 — Farm Location and Weather

## Overview

This phase gives a farm a location the user can edit, shows the current weather for that location in a widget on the home tab, and adds weather-based watering guideline data for a later daily reminders feature. The watering reminders list that was first built on the home screen was removed and is deferred (see Out of Scope in the requirements).

## Home Screen Layout

```
┌──────────────────────────────┐
│            Home              │  ← bold title, no navigation header (as on the calendar)
│ ┌────────────┬─────────────┐ │
│ │            │ San Francisco│ │
│ │ (reserved  │ 62°  ☂      │ │
│ │  for later)│ Rain        │ │
│ │            │ H: 66° L: 49°│ │
│ └────────────┴─────────────┘ │
└──────────────────────────────┘
```

Two equal flex halves in a row. The right half holds `WeatherWidget`.

## Components and Files

| File                                              | Purpose                                                                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `app/(tabs)/index.tsx`                            | Home screen: the "Home" title and the two-half row                                                                             |
| `app/(tabs)/_layout.tsx`                          | Hides the home and profile tabs' navigation headers (`headerShown: false`)                                                     |
| `app/(tabs)/profile.tsx`                          | Adds the "Farm location" field and save button                                                                                 |
| `src/components/weather/WeatherWidget.tsx`        | The box. Renders loading, empty, not-found, error and weather states                                                           |
| `src/features/weather/hooks.ts`                   | `useFarmWeather(farm)`: the forecast for the farm through the cache, through `useAsyncData`                                    |
| `src/features/weather/conditions.ts`              | `describeWeatherCode(code)`: WMO weather code to label and icon                                                                |
| `src/features/weather/logic.ts`                   | `classifyWeather`, `summarizeForecast`, `buildReminders`, `formatInterval`. Not used by a screen yet. Kept for daily reminders |
| `src/services/weather/openMeteo.ts`               | `geocodeLocation`, `fetchForecast`                                                                                              |
| `src/repositories/wateringGuidelineRepository.ts` | `listGuidelines(plantIds)`. Not used by a screen yet                                                                           |
| `src/repositories/farmRepository.ts`              | Adds `updateFarmLocation`                                                                                                      |
| `src/features/farm/FarmProvider.tsx`              | Adds `setLocation`, which saves and updates the farm in state                                                                  |
| `src/features/onboarding/survey.ts`               | Adds `validateLocation` and `describeLocationError`                                                                            |

## Weather Service

Open-Meteo is called directly from the app. It is free, needs no key, and its terms limit the free tier to non-commercial use. A paid plan or another provider is needed if the app becomes commercial.

### Geocoding

`GET https://geocoding-api.open-meteo.com/v1/search`

- Zip code (`^\d{5}(-\d{4})?$`): `name=<first 5 digits>&countryCode=US`
- Otherwise: `name=<text before the first comma>`. If a state follows the comma and a result's `admin1` equals it (case-insensitive), that result wins. Otherwise the first result is used.
- No results: `null`, shown as `Could not find "<location>"`.

### Current Weather

`GET https://api.open-meteo.com/v1/forecast` with `current=temperature_2m,weather_code`, `daily=temperature_2m_max,temperature_2m_min`, `temperature_unit=fahrenheit`, `forecast_days=1`, `timezone=auto`. The high and low are the first daily values, so they refer to the farm's local day.

### Forecast for Reminders

`fetchForecast` returns three days of highs, lows and rain in inches. `summarizeForecast` averages the highs into a warm, mild or cool condition and flags rain of 0.25 in or more over today and tomorrow. It has no screen yet.

### Errors

`getJson` aborts after 10 seconds and throws `Weather request timed out`. A non-2xx response throws `Weather service returned <status>`. `useAsyncData` treats timeouts and fetch failures as offline errors.

### Privacy

The zip code or place name leaves the device and goes to Open-Meteo. It is not tied to an account or sent with any identifier from the app.

## Database

### Migration `20261119000000_plant_watering_guidelines.sql`

```sql
CREATE TABLE plant_watering_guidelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  weather TEXT NOT NULL CHECK (weather IN ('warm', 'mild', 'cool')),
  min_interval_days INTEGER NOT NULL CHECK (min_interval_days >= 1),
  max_interval_days INTEGER NOT NULL CHECK (max_interval_days >= min_interval_days),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (plant_id, weather)
);
```

Row level security is on, with a read-only SELECT policy for `authenticated`, like the other catalog tables.
The 45 rows (15 plants, 3 weather bands) are in `supabase/seed.sql`, inserted with `ON CONFLICT DO NOTHING`, so the seed can run more than once. `db push` does not run the seed, so a hosted project needs the seed run by hand.

### Migration `20261120000000_farm_location.sql`

- Backfills `farms.location` from `profiles.onboarding_data ->> 'farming_location'` where the farm has no location.
- Replaces `create_farm_with_member` so the new farm gets `v_location` (trimmed, at most 100 characters, empty becomes NULL). The rest of the function is unchanged.
- Adds `update_farm_location(p_farm_id UUID, p_location TEXT) RETURNS TEXT`, `SECURITY DEFINER` with `search_path = public`. It updates only `location`, and only when the caller is an owner in `farm_members`. `EXECUTE` is revoked from `PUBLIC` and `anon` and granted to `authenticated`.
  A function is used instead of an UPDATE policy so users cannot change `name` or `created_by`.

### Types

`WeatherCondition` (`'warm' | 'mild' | 'cool'`) and `PlantWateringGuideline` in `src/types/database.ts`.

## Profile Location Field

The Profile tab draws its own bold "Profile" title like the home and calendar tabs, with the content below it.

State: `draft` text, `saving`, and a `message` (success or error). `changed` is true when the trimmed draft differs from `farm.location`. Save calls `validateLocation`, then `FarmProvider.setLocation`, which calls `updateFarmLocation` and replaces `farm.location` in state with the saved value, so the home tab updates without a reload. Errors are mapped by `describeLocationError`.

## Watering Guideline Data

Weather bands match the seed comments: warm above about 75°F, mild about 60 to 75°F, cool below about 60°F. Intervals assume no meaningful rain. The values were written from general horticultural knowledge and need review before real use (REQ-015).

## Testing

- `tests/weather/logic.test.ts`: band edges, forecast summary, rain flag, interval text, reminder building.
- `tests/weather/openMeteo.test.ts`: zip and place geocoding, state preference, blank input, failures, forecast and current weather mapping.
- `tests/weather/conditions.test.ts`: weather code labels.
- `tests/ui/homeScreen.test.tsx`: "Home" title, widget values, loading, no location, not found, offline with retry.
- `tests/ui/profileScreen.test.tsx`: field, disabled button, save, clear, failure, length check.
- `tests/integration/farm-creation.test.ts`: onboarding saves the location, owner can change and clear it, over-length is rejected, a non-owner cannot change it.
- Manual: the widget layout on a phone and a tablet.

## Update: Structured Location, Forecast and Watering Advice

### Database: `20261203000000_farm_structured_location.sql`

Adds nullable `latitude`, `longitude`, `city`, `region`, `postal_code`, `country`, `location_source`, `location_updated_at` to `farms`, with CHECKs (latitude -90..90, longitude -180..180, both or neither, source in `device/zip/search`, text at most 100). Adds `update_farm_location_details(p_farm_id, p_latitude, p_longitude, p_city, p_region, p_postal_code, p_country, p_source) RETURNS TEXT` (`SECURITY DEFINER`, `search_path = public`, owner only, revoked from `PUBLIC` and `anon`, granted to `authenticated`). The label is `city, region`, else postal code, else country, else rounded coordinates. `update_farm_location` is replaced with the same signature and authorization, and also nulls the structured columns. No new tables, no new policies.

### Location (`src/features/location`)

- `logic.ts` (pure): `toPermissionState` (`granted`, `undetermined`, `denied`, `blocked`), `fromDevice`, `fromPlace`, `describeLocation`.
- `device.ts`: `getPermissionState` (no prompt), `requestPermission` (returns `blocked` without prompting when `canAskAgain` is false), `openLocationSettings` (`Linking.openSettings`), `getDeviceLocation` (`hasServicesEnabledAsync`, `getCurrentPositionAsync` with `Accuracy.Balanced` and a 15 second limit, `reverseGeocodeAsync`). It throws `location_permission_denied`, `location_services_disabled` or `location_unavailable`.
- `searchPlaces(query)` in `openMeteo.ts` returns up to 10 `PlaceResult`s. The whole text goes to Open-Meteo, so "Portland, OR" works. A zip search adds `countryCode=US` and keeps the typed zip.

### Forecast (`src/services/weather/forecast.ts`)

`fetchFarmForecast(lat, lon, timezone = 'auto')` asks for `current=temperature_2m,weather_code,is_day,wind_speed_10m`, `hourly=precipitation_probability,precipitation`, `daily=precipitation_sum,precipitation_probability_max,temperature_2m_max,temperature_2m_min,weather_code`, `past_days=2`, `forecast_days=7` (the card's 7-day outlook), °F, mph and inches. The watering advice still judges only today and the next two days. `parseForecast` validates the shape and lengths and finds `todayIndex` from `current.time`. It throws `Weather service returned an unexpected response` otherwise. The farm time zone is the response's `timezone`. The app does not store a time zone column.

### Cache and hook (`src/features/weather`)

`cache.ts`: `getFarmForecast(lat, lon)` with AsyncStorage key `homestead.weather.v1.<lat 2dp>,<lon 2dp>`, 30 minutes fresh, 12 hours maximum stale, one in-flight request per key. `useFarmWeather(farm)` uses `useAsyncData`: saved coordinates first, else geocode `farm.location`, else `null`. A cached entry is checked with `revalidateForecast` (the same `parseForecast` rules as a fresh response) on every read. A corrupt or older-shape entry is ignored, as if absent.

### Watering advice (`logic.ts`)

`wateringAdvice({ forecast, guidelines, tasks, now })`. "Today" is the farm's local date at `now` (`farmLocalTime` with the forecast's `timezone`, `todayIndexAt`), never the cached `todayIndex`, which is the day the forecast was fetched. If the forecast no longer covers today, the advice is `keep` ("too old") and `WeatherCard` shows "The saved weather is too old to show." with Try again, instead of yesterday's values. Band from `summarizeForecast` over today onward. Rain ahead is the 24 hours of hourly data from the current hour (falls back to today and tomorrow). Rain behind is the 2 days before today. Thresholds are exported constants (`RAIN_AHEAD_INCHES`, `RAIN_CHANCE_PCT`, `THIRSTY_MAX_INTERVAL_DAYS`, `HOT_F`, `DRY_INCHES`). They are heuristics and need review like the guideline data (REQ-015).

## Update: Home Weather Card and Location Screen

- `src/components/weather/WeatherCard.tsx` replaces `WeatherWidget`. It keeps the original `WeatherWidget` look (panel box, place, large temperature, condition icon with yellow sun, 7-day outlook row from the farm's today) and adds the rain line, stale note and watering advice below the outlook in the widget's small text. Tapping the place opens the location screen. It calls `useFarmWeather(farm)` itself, so a failure stays inside the card. Props: `farm`, `wateringTasks` (null while loading or failed: no advice line) and `onChangeLocation`. Guidelines come from `usePlantsGuidelines(plantIds)` in `features/plants/guidelineHooks.ts` (one `listGuidelines` call). The place label is `farm.location`.
- Home (`(home)/index.tsx`) builds `wateringTasks` from the tasks it already loads: today's tasks (`useTodaysTasks`) and `useUpcomingTasks(UPCOMING_TASK_FETCH)` (one extra, existing query), keeping watering tasks that are not done. `wateringAdvice` filters to today and tomorrow in the farm's time zone.
- `app/(tabs)/location.tsx` is a sibling of `profile.tsx` in the `(tabs)` stack (pushed over the tabs, no tab bar, no `_layout` change). `src/features/location/useLocationSetup.ts` holds the state: step (`idle`, `explain`, `locating`, `blocked`, `denied`, `services_off`, `unavailable`, `confirm`), the candidate `FarmLocation`, the search query, results and errors. `startDevice` reads the permission without prompting (`blocked` goes straight to Settings, else `explain`). Only `continueDevice` prompts. `choosePlace` builds the candidate with `fromPlace(place, query)`. `save` calls `setLocationDetails(candidate)`, so what is saved is always the confirmed candidate.
- Async work is guarded by an `alive` ref and per-flow request counters.
- Profile shows a row linking to `/location`; `setLocation` (free text) stays in `FarmProvider` for onboarding and the older integration tests.
