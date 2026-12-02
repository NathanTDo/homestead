# Design: Phase 10 — Home Feed, Upcoming Tasks

## Overview

A third card on the home tab, under the plants. It lists the next three tasks to do and links to the calendar.

## Layout

```
┌──────────────────────────────────┐
│ Upcoming Tasks    See calendar   │
│ (💧)  Water the plants    Today  │
│       Kale                       │
│ ─────────────────────────────    │
│ (🌱)  Planting         Tomorrow  │
│       Garlic                     │
│ ─────────────────────────────    │
│ (💧)  Water the plants   Mar 5   │
│       Peas                       │
└──────────────────────────────────┘
```

The sketch is under the plants section in the home feed layout in `features.md`.

## Data

`taskRepository.getUpcomingTasks(from, limit)` selects tasks with the same columns and plant join as the calendar (`CALENDAR_COLUMNS`), with:
`scheduled_date >= from`, `completed_at IS NULL`, the crop not archived, ordered by `scheduled_date` then `created_at`, limited to `limit`. Row level security limits it to the user's farm. No database change.
`useUpcomingTasks(limit = 3)` (`src/features/tasks/hooks.ts`) calls it for today's local date through `useAsyncData` (key includes the date, so a new day loads fresh data) and returns the tasks, today's date, the loading and error state, `reload` and `refresh`.
The home screen refreshes the tasks in `useFocusEffect`, skipping the first focus, the same way the calendar does (REQ-010).

## Components and Files

| File                                   | Purpose                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `src/components/home/TaskOverview.tsx` | The card. Props: `tasks`, `today`, `onPressTask`, `onSeeCalendar`            |
| `src/features/tasks/logic.ts`          | `UPCOMING_TASK_COUNT = 3`, `describeTaskDate(date, today)`                   |
| `src/features/tasks/hooks.ts`          | `useUpcomingTasks`                                                           |
| `src/constants/taskTypes.ts`           | `TASK_TYPE_ICONS`, one icon per task type                                    |
| `src/utils/dates.ts`                   | `formatShortDate` ("Mar 1")                                                  |
| `src/constants/Colors.ts`              | `cardDivider` and `cardTrack`, shared by the light cards                     |
| `src/repositories/taskRepository.ts`   | `getUpcomingTasks`                                                           |
| `app/(tabs)/index.tsx`                 | Loads the tasks, and shows the loading, error or card state under the plants |

## Behavior

- **Row:** a 40 px circle in the task's calendar color (`getTaskColor`) with a white icon from `TASK_TYPE_ICONS`; the task title and, under it, the plant name; the date text on the right.
- **Date text:** `describeTaskDate` returns "Today", "Tomorrow" (using the shared date math, so month, year and leap day ends work), or `formatShortDate`.
- **Navigation:** a row pushes `/calendar/task/<id>`. "See calendar" pushes `/calendar`.
- **States:** inline `LoadingState` and `ErrorState` replace the card while loading or after a failure. They are independent of the plants section. An empty list shows a message inside the card, with "See calendar" still available.
- **Icons:** planting leaf, germination sparkles, transplanting swap arrows, maturity check circle, harvest window begins and ends basket, watering water drop, fertilizing nutrition, pruning scissors, pest inspection bug, other circle.

## See More (added later)

`useUpcomingTasks` keeps up to `UPCOMING_TASK_MAX` (10) tasks after sorting. `TaskOverview` shows `UPCOMING_TASK_COUNT` (3) at first and adds `UPCOMING_TASK_STEP` (3) on each "See more", capped at 10 and at the number of tasks available. The button is hidden when nothing more can be shown.

## Testing

- `tests/features/tasks.test.ts`: Today, Tomorrow (across month, year and leap day ends), short dates, `formatShortDate`, three tasks, an icon for every task type.
- `tests/ui/homeScreen.test.tsx`: rows with name, plant and date, the query asks from today with a limit of three, placement below the plants and row dividers, navigation from a row and from "See calendar", the empty list, loading, and an error with retry that leaves the plants alone.
- `tests/integration/calendar.test.ts`: `getUpcomingTasks` returns the next undone tasks from a day onward in order, respects the limit, skips removed crops, and shows nothing from another farm.
- Manual: how the card looks on a phone and a tablet, with long task and plant names.
