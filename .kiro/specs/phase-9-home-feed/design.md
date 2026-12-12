# Design: Phase 9 — Home Feed, Plant Overview

## Overview

The home tab gets a "Your Plants" card under the weather row. It shows three of the farm's plants, each with a picture, a name and an empty progress bar, plus "View all" and "Show more".

## Layout

See the sketch in `features.md`. The home screen is a scroll view: the "Home" title, the two-half row (free space and the weather widget), then the plants card across the full width.

## Colors

The card uses `palette.card` for its background, the same as the calendar, so its text, links and bars use `palette.cardText` (dark green). Plant rows are separated by a thin line (`rowDivider`, dark green at 20% opacity) above every row except the first. Progress bars fill with `palette.surface` over a track of dark green at 15% opacity.

## Components

| File                                    | Purpose                                                                                                                                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/common/ProgressBar.tsx` | Shared bar. Props: `progress` (0 to 1, default 0), `label`, `color` (default the accent color), `trackColor` (default suits the dark green background). Clamps the value, treats non-finite values as 0, and sets `accessibilityRole="progressbar"` with min, max and now (a percent) |
| `src/components/home/PlantOverview.tsx` | The card. Props: `plants`, `onPressPlant`, `onViewAll`. Owns the expanded state. Exports `PLANT_PREVIEW_COUNT = 3`                                                                                                                                                                    |
| `app/(tabs)/index.tsx`                  | Gets the farm's crops from `useFarm` and the catalog from `usePlants('')`, matches them up as the Plants tab does, and passes the plants and navigation to the card                                                                                                                   |

## Behavior

- **Plants:** `crops` (planned and active, in the order they were added) are matched to catalog plants by `plant_id`. A crop with no catalog plant is skipped.
- **Preview:** `plants.slice(0, 3)` when collapsed, all plants when expanded. The toggle button exists only when there are more than 3 plants. Its text is `Show more (<count of hidden plants>)` or `Show less`, and `accessibilityState.expanded` is set.
- **Navigation:** "View all" and "Browse plants" push `/plants`. A row pushes `/plant/<slug>`, the plant details in the Home tab stack (`app/(tabs)/(home)`), so swiping back returns to Home.
- **States:** the card is replaced by `LoadingState` or `ErrorState` (both inline, not full screen) while the catalog loads or fails. The farm's crops are already loaded by `FarmProvider` before the tabs render. An empty farm shows a short message and a "Browse plants" link inside the card. It does not use `EmptyState`, whose light colors would not be readable on the light card.
- **Progress bar:** `progress={0}` for every plant. The bar is the only part built for feature 4.

## Testing

- `tests/ui/progressBar.test.tsx`: default empty, a fraction, clamping, NaN, accessibility value.
- `tests/ui/homeScreen.test.tsx`: the plants section sits below the weather widget, three plants and a bar each, a line between rows but not above the first, "Show more (2)" and "Show less", no button for three or fewer, "View all" and row navigation, the empty farm, loading and the retry after an error.
- Manual: how the card looks on a phone and a tablet, including long plant names and the expanded list of all 15 plants.

## Data

No database change. This phase only reads the plants and crops the app already loads.
