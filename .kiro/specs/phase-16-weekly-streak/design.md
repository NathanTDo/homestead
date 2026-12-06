# Design: Phase 16 — Weekly streak
## Rules
- A day is active when the user completed a qualifying task on it: planting, watering, fertilizing,
  pruning, pest inspection, harvest start or end, other. Germination, maturity and transplanting
  are dates to watch for and do not count. Several tasks on a day are one active day.
- A Monday to Sunday week succeeds with `weekly_goal_days()` (4) active days. That function is the
  one place the target is set.
- The week in progress never breaks the streak. A week that ended short, or with no activity, does.
  The streak counts the current week as soon as it reaches the target.
- First-week policy: weeks before signup do not exist. The signup week needs
  `min(goal, days from signup day to Sunday)`, so a Friday signup needs 3 days.
## Data
No streak table. `get_weekly_streak()` works the streak out from `growing_tasks` each time, so a
revert or an edit can never leave a stale counter, and a closed app needs no background job.
- `profiles.timezone` (IANA, validated). The app sends the device zone with `set_my_timezone`.
- `growing_tasks.completed_by` and `completed_local_date`, set by a trigger when `completed_at`
  goes from empty to a time. The local date is fixed at that moment, so a later zone change never
  rewrites history. The trigger ignores client values, keeps the first completion on a repeat
  request, and clamps a future `completed_at` to now. An earlier time (offline completion) is kept.
- `weekly_streak_for(user, now)` takes any user and any clock, and is not callable by app users.
  `get_weekly_streak()` calls it for `auth.uid()` only.
- Existing completions were backfilled with the farm creator and the UTC date.
## Result
`{ target, today, week_start, active_dates, current_streak, longest_streak }`, all dates in the
user's zone, so the app does no time zone math. `longest_streak` is returned and typed but not shown.
## App
`WeeklyStreak` (home, first section above the weather), `features/streak` (pure `logic.ts` and
the hook), `streakRepository`. The home screen refreshes it whenever it refreshes progress.
## Limits
- Un-completing a task removes it from whoever completed it, even if another farm member does it.
- A zone change moves "today" at once but not past days. The signup date is read in the current zone.
- The Profile tab still shows its "Coming soon" streak card (phase 13).
