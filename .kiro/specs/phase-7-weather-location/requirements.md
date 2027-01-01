# Requirements: Phase 7 — Farm Location and Weather

## 1. Farm Location

### REQ-001: Location Stored on the Farm

The farm shall have an optional location, a zip code or place name of at most 100 characters, stored in `farms.location`. Surrounding whitespace is removed, and an empty value is stored as no location.

### REQ-002: Onboarding Saves the Location

When a farm is created in onboarding, `create_farm_with_member` shall save the survey's farming location to `farms.location` (trimmed, cut to 100 characters).

### REQ-003: Existing Farms Are Backfilled

The migration shall copy the onboarding location from the creator's profile to every farm that has no location.

### REQ-004: Owner Can Change the Location

A farm owner shall be able to set, change or clear the farm's location through `update_farm_location(p_farm_id, p_location)`. The function shall reject locations over 100 characters (`invalid_location`), callers who are not signed in (`not_authenticated`), and callers who are not an owner of that farm (`farm_not_found`).

### REQ-005: No General Farm Updates

Users shall not receive a general UPDATE permission on `farms`. The farm name and creator shall stay unchangeable by users.

### REQ-006: Profile Location Row (updated by REQ-023)

The Profile screen shall have a centered, bold "Profile" title in the same style as the calendar title. It shall show a "Farm location" row with the current location (or "Not set") that opens the farm location screen. It shall no longer have a free-text location field. Onboarding still collects free text.

## 2. Weather Widget

### REQ-007: Widget Placement

The home tab shall have no navigation header and shall show a centered, bold "Home" title in the same style as the calendar title, above a weather widget in a box that fills the right half of the screen width. The left half shall stay empty for later content.

### REQ-008: Widget Contents

The widget shall show: the place name, the current temperature, a short sky condition label with an icon, and today's high and low as "H: n° L: n°". Temperatures are in degrees Fahrenheit and rounded to whole numbers.

### REQ-009: Weather Source

The weather shall come from Open-Meteo. A zip code (5 digits, optional +4) shall be looked up as a US postal code. Any other text shall be looked up as a place name. For "City, State" the result in the named state shall be preferred when the state is spelled out. The service needs no API key.

### REQ-010: Widget States

The widget shall show, inside its box:

- a loading indicator while the weather loads
- "No farm location set" when the farm has no location, without calling the weather service
- `Could not find "<location>"` when the location matches no place
- an offline message or "Could not load the weather." with a "Try again" action when a request fails

### REQ-011: Request Limits

Each weather request shall time out after 10 seconds and shall surface a timeout as a network error, so the offline message and retry are shown.

## 3. Watering Guidelines Data

### REQ-012: Weather-Based Watering Guidelines

The catalog shall hold, for each of the 15 plants, a watering interval range in days for warm, mild and cool weather, with a short note. The table is `plant_watering_guidelines`, unique per plant and weather, with `min_interval_days >= 1` and `max_interval_days >= min_interval_days`.

### REQ-013: Weather Bands

Warm weather means an average daily high of 75°F or more over today and the next two days. Mild is 60°F up to 75°F. Cool is below 60°F.

### REQ-014: Read-Only Catalog

Signed-in users shall be able to read the guidelines and shall not be able to change them. Writes go through the service role.

### REQ-015: Unverified Data

The guideline values are general horticultural guidance and have not been checked against a local extension service. The seed file shall say so.

## 4. Structured Location and Forecast (update)

### REQ-016: Structured Farm Location

A farm shall be able to store coordinates (`latitude`, `longitude`, both or neither, in range), `city`, `region`, `postal_code`, `country` (each at most 100 characters), `location_source` (`device`, `zip` or `search`) and `location_updated_at`. All are optional. `farms.location` stays as the human label.

### REQ-017: Saving a Confirmed Location

`update_farm_location_details` shall save these fields for a farm owner only and set `farms.location` to a label such as "Sacramento, CA". It shall reject bad coordinates, an unknown source or over-long parts (`invalid_location`), callers who are not signed in (`not_authenticated`) and non-owners (`farm_not_found`). `update_farm_location` shall keep working and shall clear the structured fields, so coordinates never disagree with the text.

### REQ-018: Device Location

The app shall use foreground permission only. It shall read the permission without prompting, request it only after the user acts, never ask again when the system says it cannot (send the user to Settings instead), handle disabled location services, accept approximate location, and reverse geocode the position into city, region, postal code and country. A failed reverse geocode shall still give coordinates.

### REQ-019: Place Search

The app shall search Open-Meteo for a US zip code or a place name and return every match (name, region, country, postal codes, coordinates, time zone) for the user to choose from.

### REQ-020: Forecast by Coordinates

The app shall fetch, by coordinates, the current temperature and weather code, hourly rain chance and amount, and daily rain, rain chance and highs/lows for 2 past days, today and 2 more days, in °F and inches. "Today" shall come from the response (the farm's time zone), not the device clock. A malformed response shall be an error.

### REQ-021: Forecast Cache

Forecasts shall be cached on the device by coordinates rounded to 2 decimals. A cached forecast under 30 minutes old is used without a request. If a request fails, a cached forecast up to 12 hours old is returned flagged `stale`. Concurrent requests for one point share one request. The app never waits on weather to work.

### REQ-022: Watering Recommendation

`wateringAdvice` shall return `postpone`, `extra-attention` or `keep` with a message and a reason, for watering tasks due today or tomorrow:

- `postpone`: at least 0.25 in of rain with at least a 50% chance in the next 24 hours, or at least 0.5 in over the past 2 days. Plants whose guideline waters them every 2 days or more often need twice as much.
- `extra-attention`: a high of 90°F or more today or tomorrow, and under 0.1 in of rain over the past 2 days and next 24 hours.
- `keep`: otherwise, when no weather is available, or when no watering is due.
  It shall only recommend. It shall never change or complete a task, and shall not claim anything about the soil.

### REQ-023: Farm Location Screen

A screen pushed over the tabs (`/location`, like Profile) shall show the saved location, where it came from (device, zip code search, place search) and that weather uses it. It shall offer two ways to change it, and shall only save a place the user confirmed.

- "Use my current location": shall first explain that location is used once, only while the app is open, to suggest a place, that approximate location is enough, and that a place can be typed instead. The system prompt shall show only after the user taps Continue. When the system will not prompt again, it shall show "Open Settings" and shall not prompt. It shall show a message for a denied permission, disabled location services and an unreadable position, and keep the search available. The position is reverse geocoded and shown as "Is this your farm's location?" with the place (e.g. "Sacramento, CA"), a note that the device may not be at the farm, and "Save as farm location" and "Cancel". Cancel saves nothing.
- A search field for a zip code or city name (search key submits). It shall list every match (name, region, country), show no-result, too-short and failure messages, and let the user pick one, then confirm and save it with source `zip` (the typed zip is kept) or `search`.
  Saving shall use `FarmProvider.setLocationDetails`, show a message on failure, and on success return to the previous screen with Home already updated. Permission is not needed to use the app. Async results that arrive after the screen closed, or after a newer request, shall be ignored.

### REQ-024: Home Weather Card

Home shall show a "Weather" card (same section card as the other Home sections) for the farm's saved location, never the device's: the saved place label, current temperature and sky condition, today's high and low, the next rain (chance and amount, today or tomorrow), and a "Change" link to the location screen. With no location it shall show "Set your farm location", which opens the screen. Coordinates are used when saved. A farm with only location text is geocoded. While loading it shall show a progress indicator. When the forecast is a saved one because the network failed, it shall say so. When weather cannot load it shall show a small unavailable or offline note with "Try again". Weather loading or failing shall never block or change the rest of Home, the tasks or any schedule.

### REQ-025: Watering Advice on Home

The card shall show one line from `wateringAdvice` with its reason, for the user's not-done watering tasks due today or tomorrow, using the plants' guidelines (`plant_watering_guidelines`). It shall be worded as advice ("Consider ..."), say for a postpone or extra-attention line that it is based on the forecast and not on the soil, and shall not change or complete any task. It shall not show while the tasks are loading or when they failed to load. A failed guidelines load shall fall back to default thresholds.

## 5. Out of Scope

- Showing watering reminders on the home screen. This moves to a separate daily reminders feature, which will use the guidelines table and the weather band logic that this phase leaves in place.
- Push notifications, tracking when a crop was last watered, and rain-based skipping of tasks.
- Caching the geocode (the forecast is cached, see REQ-021).
- Freezing-temperature advice and per-plant rain tuning beyond REQ-022.
- Celsius and other units.
