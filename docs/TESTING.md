# Testing

How the project is tested, what each phase covers, and what is still checked by hand.

## Running the tests

| Command                        | What it runs                                                           |
| ------------------------------ | ---------------------------------------------------------------------- |
| `npm test`                     | Unit tests. No database needed.                                        |
| `TZ=Pacific/Auckland npm test` | Same, in another time zone. Date code must pass in every zone.         |
| `npm run test:db`              | Integration and security tests against the local database (see below). |
| `npm run test:integration`     | Only the integration tests.                                            |
| `npm run test:security`        | Only the security tests.                                               |
| `npx tsc --noEmit`             | Type check.                                                            |
| `npm run lint`                 | Lint.                                                                  |

## Database tests

The integration and security tests run the app's real repository code against your local Supabase
database, as real signed-in users. They need:

1. Docker running and `supabase start`.
2. `supabase functions serve` in another terminal. The schedule tests call the real Edge Function.

How they stay safe:

- They refuse to run unless the database is on this machine (`localhost` or `127.0.0.1`).
- They never reset the database. Each test file creates its own users (emails starting with
  `it-`) and removes only those users and what they own. Your own account and data are untouched.
- If a run is interrupted, leftover test users can be removed by hand. They are the ones with
  `it-` emails in Studio's Authentication tab.

How they work: `jest.integration.config.js` swaps `src/services/supabase/client` for a client
belonging to the test user (`as(user)` in `tests/integration/helpers/testData.ts`). It uses plain
Node, not the Expo Jest preset, because that preset replaces `fetch` with a React Native version
that does not use the real network.

## Coverage by phase

**Automated** means a command above runs it. **Manual** means it was checked by hand.

### Phase 1: Foundation

- Automated: `tests/smoke.test.tsx` (Jest and React Native Testing Library run).

### Phase 2: Database

- Automated (`tests/integration`, `tests/security`): see the Phase 6 section. Row level security,
  the five-crop limit, farm creation and the catalog rules are all covered there.
- Manual: migrations apply with `supabase db reset`, and the seed loads 15 plants.

### Phase 3: Onboarding and selection

- Unit (`tests/`): `features/routeGuard`, `features/validation`, `features/survey`,
  `features/plants`, `features/crops`, and `routeGroups` (every route group needs an `index`
  screen, or `/` shows "not found").
- Integration: `farm-creation` and `plant-selection`.
- Manual: the screens on a device.

### Phase 4: Templates and scheduling

- Unit: `schedule/dates`, `schedule/schedule`, `schedule/clientDates`, `features/templates`.
  Month, year and leap-day boundaries, daylight saving dates, recurring and one-time rules, keys.
- Integration: `schedule-generation` (correct dates and counts from the template's own numbers,
  repeat runs, wrong or inactive templates, removed crops, other users, bad requests, template
  versions).
- Manual: the template and date screens on a device.

### Phase 5: Calendar and tasks

- Unit: `calendar/logic` (grid, month navigation and ranges, indicators, task types) and
  `hooks/useAsyncData` (including that `refresh` keeps the same identity between renders, which
  stopped the calendar's focus effect from looping).
- Integration: `calendar` and `task-completion`.
- Manual: the calendar, task sheet and task detail on a device.

### Phase 6: Loading, error and empty states (`tests/ui`, `tests/features/errors`)

- Component tests: `LoadingState`, `ErrorState` (retry, offline message, alert role) and `EmptyState`.
- Screen tests render the calendar and plants screens with their real hooks and mocked data:
  loading, empty, error with retry, offline, search with no results, the "Add plants to get started"
  prompt, opening a day and a task, and month navigation. The calendar test also fails if the
  render loop comes back, which the earlier unit tests missed.
- Unit: `isNetworkError` and the sign-in and sign-up error messages.

### Phase 6: Integration and security (`tests/integration`, `tests/security`)

| Spec item                                | Test file                                                    |
| ---------------------------------------- | ------------------------------------------------------------ |
| REQ-001 farm creation                    | `integration/farm-creation`                                  |
| REQ-002 plant selection and limit        | `integration/plant-selection`                                |
| REQ-003 schedule generation              | `integration/schedule-generation`                            |
| REQ-004 duplicate prevention             | `integration/schedule-generation`                            |
| REQ-005 task completion                  | `integration/task-completion`                                |
| REQ-006 calendar retrieval               | `integration/calendar`                                       |
| REQ-007 farm isolation                   | `security/farm-isolation`                                    |
| REQ-008 unauthorized crop creation       | `security/unauthorized-crop-creation`                        |
| REQ-009 five-crop bypass                 | `security/five-crop-bypass` (includes simultaneous requests) |
| REQ-010 unauthenticated access           | `security/unauthenticated-access`                            |
| Catalog tables and server-only functions | `security/catalog-and-functions`                             |

The security tests were checked by breaking each protection on purpose (row level security off,
the limit trigger dropped, anonymous read access added) and confirming the tests fail.

### Phase 7: Farm location and weather (spec: `.kiro/specs/phase-7-weather-location`)

- Unit: `weather/logic` (warm, mild and cool bands, forecast summary, rain flag, reminders),
  `weather/conditions` (weather code labels) and `weather/openMeteo` (zip and place lookup, state
  preference, failures, response mapping, with `fetch` mocked). No test calls the real Open-Meteo.
- Screen tests: `ui/weatherCard` (loading, values, rain line, stale note, unavailable and offline with
  retry, no location, Change link, each advice kind including `keep`, no advice while tasks are unknown),
  `ui/homeScreen` (card on Home, legacy text-only farm geocoded, weather failure leaves tasks and plants
  in place), `ui/locationScreen` (explanation before prompt, granted then confirm then save, cancel saves
  nothing, denied, blocked never prompts and opens Settings, services off, unreadable position, reverse
  geocode failure, zip, city with several results, confirmed place saved instead of the device position,
  empty, too short and failed search, save failure, late result) and `ui/profileScreen` (location row
  opens `/location`, "Not set", no free-text field). The screen tests mock `expo-location` and `fetch`
  (or the forecast service). Run `ui/weatherCard`, `ui/homeScreen` and `weather/*` under `TZ=UTC` and
  `TZ=Pacific/Auckland`.
- Integration: `farm-creation` also covers the onboarding location, the owner changing and clearing
  it, the 100 character limit and a non-owner being refused.
- Security: `security/catalog-and-functions` checks that users can read but not change
  `plant_watering_guidelines`.
- Structured location and forecast by coordinates (Phase 7 update): `weather/forecast` (request
  parameters, timeout, response validation, place search), `weather/cache` (30 minute freshness,
  stale fallback, rounding, in-flight sharing, corrupt or truncated cache entries ignored), `weather/useFarmWeather`,
  `weather/logic` (`wateringAdvice`: each recommendation, band edges, thirsty plants, 24 hour
  window, farm-day boundary, a cache saved before midnight in the farm zone, a forecast that no
  longer covers today, `farmLocalTime` across zones) and `location/location` (permission states, no re-prompt when blocked,
  services off, timeout, reverse geocode failure, result mapping). `expo-location` and `fetch` are
  mocked. Run `weather/logic` under `TZ=UTC`, `TZ=Pacific/Auckland` and `TZ=America/Los_Angeles`: the
  farm's day comes from the forecast's time zone and a fixed `now`, so the result must not change.
  `ui/weatherCard` and `ui/homeScreen` pin `Date.now` to the fixture's time.
- Integration: `farm-creation` also covers `update_farm_location_details` (saves and syncs the
  label, a text change clears the structured fields, range and length checks, a non-owner is
  refused). Needs the migration `20261203000000_farm_structured_location.sql` applied.
- Manual: the weather card and location screen layout on a phone and a tablet. The location prompt on a real iOS device
  (approximate location on and off, denied then Settings) and an Android device.

### Phase 8: Calendar colors and harvest bar (spec: `.kiro/specs/phase-8-calendar-harvest-bar`)

- Unit: `calendar/logic` covers the blue watering and green milestone colors, one dot per color,
  pairing harvest start and end tasks, and how the bar is cut into segments per calendar row
  (one-day runs, wrapping at Saturday and Sunday, overlapping windows, month and year ends), and
  that maturity and harvest begins and ends get no dot.
- Screen test: `ui/calendarScreen` checks the bar on the right days, that it starts and ends at the
  middle of the first and last day, the Saturday and Sunday wrap, and that the calendar still shows tasks if the windows fail to load.
- Screen test: `ui/harvestWindowScreen` covers the harvest window screen (details, loading, not
  found, retry).
- Integration: `calendar` covers `getHarvestTasks` (any month, plant filter, removed crops, other
  farms).
- Manual: how the bar and dots look on a phone.

### Phase 9: Home feed, plant overview (spec: `.kiro/specs/phase-9-home-feed`)

- Component test: `ui/progressBar` (empty by default, a fraction, clamping, NaN, accessibility value).
- Screen test: `ui/homeScreen` also covers the plants section: placed under the weather widget, three
  plants with a bar each, "Show more" and "Show less", no button for three or fewer, "View all" and
  row navigation, the empty farm, and loading then an error with retry.
- Manual: the card on a phone and a tablet, with long names and all 15 plants.

### Phase 10: Home feed, upcoming tasks (spec: `.kiro/specs/phase-10-home-task-list`)

- Unit: `features/tasks` (Today, Tomorrow across month, year and leap day ends, short dates, an icon
  for every task type).
- Screen test: `ui/homeScreen` also covers the tasks section: rows with name, plant and date, the
  query from today with a limit of three, placement under the plants, row dividers, opening a task
  and the calendar, the empty list, and loading then an error with retry.
- Integration: `calendar` covers `getUpcomingTasks` (undone tasks from a day onward, order, limit,
  removed crops, other farms).
- Manual: the card on a phone and a tablet, with long names.

### Phase 11: Startup resilience (spec: `.kiro/specs/phase-11-startup-resilience`)

- Unit: `services/fetchWithTimeout` (answer in time, a hang that times out with the offline message,
  no early failure, other errors unchanged, caller cancellation, the timer being cleared).
- Screen test: `ui/rootLayout` (loading screen instead of a blank one, splash screen hidden,
  navigation once loaded, account error screen).
- Manual: with Supabase stopped, the app shows "Loading" and then the offline message with a retry.
  Switching Wi-Fi networks with the `.local` hostname in `.env`.

### Phase 12: Floating tab bar and settings (spec: `.kiro/specs/phase-12-floating-tab-bar`)

- Component test: `ui/floatingTabBar` (three buttons in a compact centered bar, Profile in its own
  round bar, no Settings button, the light color and round ends, the selected state and none while
  settings is open, navigation, the current and prevented presses, long press, the Plants badge,
  the bottom inset, the floating transparent container that lets touches through, and the room
  screens leave under it).
- Screen tests: `ui/settingsScreen` (title, location field, account details, sign out, back button)
  and `ui/homeScreen` (the settings cog).
- Manual: the bars on a phone with a home indicator and on a small phone, and opening settings from
  the cog and coming back.

### Phase 13: Profile (spec: `.kiro/specs/phase-13-profile`)

- Screen test: `ui/profileScreen` (title, name, avatar letter, farm, email fallback, the streak
  placeholder, and no settings controls).
- Manual: the screen on a phone, with a long name.

### Phase 14: Light mode, the only look (spec: `.kiro/specs/phase-14-light-mode`)

The dark look and its switch were removed, so the tests for mode switching and saving were deleted.

- Unit: `theme/palettes` (valid colors, only `lightPalette` is exported, the owner's scheme, and text and
  background pairs meet a 4.5 contrast ratio).
- Component tests: `theme/provider` (light colors with and without the provider, no mode API) and
  `theme/lightMode` (themed text, green cards, panels, the tab bars and their cream selected circle, the
  calendar frame and inside, the home section label and body, and no Dark mode switch on the profile).
  `ui/profileScreen` also checks there is no dark setting.
- Manual: every screen, the date picker, and a phone set to dark mode (the app must stay light).

### Planting as a task, and first on its day

- Unit: `calendar/logic` checks that planting and the care tasks can be completed, and the other
  milestones cannot.
- Screen test: `ui/taskDetailScreen` (mark planting done and undo it, and other milestones still
  have no button).
- Integration: `task-completion` completes and un-completes a planting task as a signed-in user.
- Planting comes first on its day: `calendar/logic` (`groupTasksByDate`, `sortTasksForDisplay`) and
  `ui/homeScreen` (planting ahead of three waterings in Upcoming Tasks).

### Phase 15: Task popup (spec: `.kiro/specs/phase-15-task-popup`)

- Component test: `ui/taskPopup` (details, the title shown once, the Mark completed button at the
  bottom right, completing and undoing with a crossed-out title, a failed save put back with a
  message, no button for dates to watch for, closing, the modal).
- Screen test: `ui/homeScreen` opens the popup from Upcoming Tasks instead of a screen, and
  checking a task saves it and reloads the list. The calendar still opens the task screen.
- Manual: the popup on a phone, in both looks, from the home screen.

### Upcoming Tasks: See more

- Screen test: `ui/homeScreen` (three tasks, then 6, 9 and 10 with "See more", no button once all
  are shown, and none for three tasks or fewer).

### Weekly streak (spec: `.kiro/specs/phase-16-weekly-streak`)

- Unit: `features/streak` (the seven days, today and future markers, month ends, every message,
  and that "achieved" shows only when the goal is met).
- Component and screen: `ui/weeklyStreak` (count, progress, day labels, singular, no longest
  streak shown), and `ui/homeScreen` (first section above the weather, error and retry, time zone sent).
- Integration and security: `integration/weekly-streak`, with a fixed clock for every check:
  distinct days, 3 vs 4 days, week in progress, no double counting, break after the week ends,
  history kept, skipped weeks, revert, duplicate requests, daylight saving and midnight, time
  zone changes, the signup week, other users' data, forged completer or date, future timestamps.
- Manual: the card on a phone in both looks, and a completion around midnight after changing the
  phone's time zone.

### Plant progress tab

- Automated: `tests/features/cropOverview.test.ts` (growth %, timeline, care progress, harvest countdown, upcoming tasks), `tests/ui/plantDetailsScreen.test.tsx` (tabs only when added, opens on Your Progress (also when the crop loads late, and not forced back after picking Information), progress overview, ticking a task, latest note).
- Not automated: the `crop_notes` migration and its RLS (no integration test yet), adding a note, Mark as Complete, and how the screen looks. Check these by hand.

- Layout test: `ui/tabsLayout` (season picker header uses a minimal back button). The real native back label is not automated; check on a device.

### Plant photos (spec: `.kiro/specs/phase-17-plant-photos`)

- Unit: `photos/store` (files copied to the documents directory, plant id kept, read back from storage, ordering by date taken then added, plant isolation, two users on one device, remove, a missing file, a failed delete keeping the record, corrupt storage, a failed copy skipping one image, parallel adds) and `photos/picker` (one, several, cancel, denied, empty, and that no library permission is requested). `expo-file-system` is an in-memory fake (`photos/fakeFileSystem`).
- Screen: `photos/gallery` (empty state, add, denied shows Settings, grid, placeholder for an unreadable photo, viewer counter, swipe, delete cancel and confirm) (also the back control while loading and on error) and `ui/plantDetailsScreen` (the Photo Gallery row: count, singular, navigation, and that the count refreshes on focus; the hook is mocked there, so the refresh call is what is asserted).
- Privacy: `photos/privacy` fails if the photo sources import Supabase, repositories or services, or contain `fetch(`, `XMLHttpRequest`, `.storage`, `.from(` or `upload`. It is a text scan, so it is a smoke test.
- Not automated: the real picker, real file copy, swiping between photos, grid scroll performance and memory with hundreds of full-size photos (thumbnails are not downscaled, see the design), and how it looks. Check these on an iPhone and an Android phone.

## Known gaps

- Only the calendar, plants, home and profile screens have render tests. The other screens are checked by hand.
- Screen sizes (iPhone SE to Pro Max) are checked by hand on a device.
