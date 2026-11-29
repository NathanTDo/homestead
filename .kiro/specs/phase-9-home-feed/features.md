# Home Feed: Features List

The home tab is built up one feature at a time. This list is ongoing. Add a row when a feature is
proposed, and update its status as it moves. A feature that gets its own design lives in a spec
folder, linked in the last column.

Statuses: **Done**, **In progress**, **Next** (agreed, design not written), **Idea** (not agreed).

| #   | Feature                                                                                             | Status | Where                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| 1   | Weather widget: place, current temperature, high and low                                            | Done   | `phase-7-weather-location`                                                                            |
| 2   | Plant overview: your plants with a picture and a milestone progress bar, "View all" and "Show more" | Done   | `phase-9-home-feed` (this phase)                                                                      |
| 3   | Task overview: see your upcoming tasks on the home tab                                              | Next   | Design to be decided                                                                                  |
| 4   | Milestone progress logic: what fills each plant's progress bar                                      | Next   | Design to be decided. The bar exists and is empty until this is built                                 |
| 5   | Daily reminders: how often to water each crop for the weather                                       | Idea   | Data and logic exist (`plant_watering_guidelines`, `features/weather/logic.ts`). Postponed in Phase 7 |

## Layout So Far

```
┌──────────────────────────────┐
│            Home              │
│ ┌────────────┬─────────────┐ │
│ │ (free)     │ Weather     │ │   1. Weather widget, right half
│ └────────────┴─────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Your Plants     View all │ │   2. Plant overview, full width, under the weather
│ │ [img] Garlic  ▬▬▬▬▬▬▬▬▬  │ │
│ │ [img] Kale    ▬▬▬▬▬▬▬▬▬  │ │
│ │ [img] Peas    ▬▬▬▬▬▬▬▬▬  │ │
│ │        Show more (2)     │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Upcoming Tasks  See cal… │ │   3. Task overview, full width, under the plants
│ │ (💧) Water the plants    │ │
│ │      Kale         Today  │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

## How to Add a Feature

1. Add a row to the table above with status **Next** or **Idea**.
2. When work starts, set it to **In progress**. For anything larger than a small component, write a spec (requirements, design, tasks) in a new phase folder and link it here.
3. When it ships, set it to **Done** and update the layout sketch.
