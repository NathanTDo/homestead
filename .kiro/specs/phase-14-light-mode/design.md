# Design: Phase 14 — Light Mode

## Overview

Components read their colors from a context hook. There was a dark and a light palette with a "Dark mode" switch. **The dark look was removed**: the app has one palette, `lightPalette`. `usePalette()`, `useThemedStyles()` and `AppThemeProvider` stay so components did not need rewriting, but they no longer hold any state.

## Palettes (`src/constants/Colors.ts`)

`lightPalette` (the only palette) uses the project owner's scheme. Tokens were added so that no component has to guess which text color goes on which fill:

| Token                                                                          | Meaning                                                                                           | Light                                                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `background`                                                                   | Screen                                                                                            | `#E4ECD5`                                                      |
| `text`, `textMuted`, `border`                                                  | On the background                                                                                 | `#163D2B` and its tints                                        |
| `card`                                                                         | Calendar frame, streak card, avatar                                                               | `#163D2B`                                                      |
| `cardText`                                                                     | Primary text on a card                                                                            | `#F3F5E9`                                                      |
| `cardTextMuted`                                                                | Secondary text on a card                                                                          | `#B5CBB7`                                                      |
| `cardDivider`, `cardTrack`                                                     | Lines and empty bars on a card                                                                    | cream tints                                                    |
| `cardAccent` (new)                                                             | Progress bar fill on a card                                                                       | `#20C56A`                                                      |
| `sectionLabel`, `sectionLabelText` (new)                                       | Home section card and its title and link (`SectionCard`: 8 px padding, radius 24)                 | `#163D2B`, `#F3F5E9`                                           |
| `sectionBody`, `sectionBodyText`, `sectionBodyLine`, `sectionBodyAccent` (new) | Home section body, its text (empty messages, "Show more") and progress fill                       | `#163D2B` (same as the label), `#F3F5E9`, 20% cream, `#20C56A` |
| `sectionItem`, `sectionItemText`, `sectionItemTrack` (new)                     | The tile behind each plant or task (8 px gap, radius 14), its text, and empty progress bars on it | `#F3F5E9` tile, `#163D2B` text, 15% dark green                 |
| `nav` (new)                                                                    | The floating tab bars                                                                             | `#1E5130`                                                      |
| `navIcon` (new)                                                                | Tab icons that are not selected                                                                   | `#B5CBB7`                                                      |
| `navSelected`, `navSelectedIcon` (new)                                         | Selected tab circle and its icon, the tab badge                                                   | `#F3F5E9`, `#163D2B`                                           |
| `calendarFrame`, `calendarFrameText`, `calendarFrameBorder` (new)              | The frame around the month grid, its month name and arrows                                        | `#163D2B`, `#F3F5E9`, none                                     |
| `calendarInside`, `calendarInsideText` (new)                                   | The weekdays and days                                                                             | `#F3F5E9`, `#163D2B`                                           |
| `panel` (new)                                                                  | Big panels with normal `text`: weather box, plant tiles, fields, the day sheet, headers           | `#F3F5E9`                                                      |
| `surface`, `onSurface` (new)                                                   | Small accents with their text: today circle, calendar count badges                                | `#20C56A`, `#163D2B`                                           |
| `accent`, `onAccent`                                                           | Primary buttons, selected chips, switches                                                         | `#20C56A`, `#163D2B`                                           |
| `link` (new)                                                                   | Text links and small text buttons                                                                 | `#0B6B36`                                                      |
| `danger`, `overlay`                                                            | Errors, sheet backdrop                                                                            | `#B3261E`                                                      |

The old `palette` export, the default export, `PALETTES`, `darkPalette` and `ThemeMode` are gone, so a component that was not moved to the theme fails to compile.

## Theme Code (`src/theme/`)

- `AppThemeProvider` renders its children and holds no state. `usePalette()` returns `lightPalette`. `useThemedStyles(createStyles)` returns styles built from it.
- Removed: `useThemeMode`, `setMode`, `ThemeMode`, `src/theme/storage.ts` (`loadThemeMode`, `saveThemeMode`, `THEME_STORAGE_KEY`). The provider no longer waits on AsyncStorage.
- The old AsyncStorage key `homestead.theme-mode` may still exist on devices that chose dark mode. It is never read and is left orphaned.
- Components define styles as `const createStyles = (palette: Palette) => StyleSheet.create({ ... })` and call `useThemedStyles(createStyles)`.
- `Themed.tsx`: `Text`, `View` and `useThemeColor` read the palette. `darkColor` and `useThemeColor({ dark })` were removed; `lightColor` remains.

## Where It Applies

- `app/_layout.tsx`: wraps the app in `AppThemeProvider`, builds the navigation theme from `DefaultTheme` and the palette (`card` is the panel color for headers) and uses status bar style `dark`.
- `DateField`: the iOS date picker's `themeVariant` is `light`.
- Every component and screen that used `palette` now uses the hooks. Contrast pairs that changed meaning: the plant progress bar fill is `cardAccent`, and text on the selected tab, today circle and badges is `onSurface`.

## Settings Screen

The "Dark mode" row and switch were removed from `app/(tabs)/profile.tsx`.

## Forcing the Light Look

- `app.json` sets the top-level `userInterfaceStyle: "light"`, which Expo applies to iOS and Android (there is no `android.userInterfaceStyle` override). No code uses `useColorScheme` or `Appearance`.
- The iOS date picker has `themeVariant="light"`. The Android date dialog is native and follows the app's light style.
- Not verified on a device: native alerts, the keyboard and the pickers in a phone set to dark mode.

## Testing

- `tests/theme/palettes.test.ts`: the palette is valid, the module exports only `lightPalette`, it uses the owner's scheme, and the contrast of each text and background pair is at least 4.5.
- `tests/theme/provider.test.tsx`: the light colors with and without the provider, and no mode switching API.
- `tests/theme/lightMode.test.tsx`: Themed text, the home section label and body, panels, the tab bars, the calendar, and no "Dark mode" switch on the profile screen.
- `tests/ui/profileScreen.test.tsx`: no dark mode or appearance setting.
- Manual: every screen, the date picker, and a phone set to dark mode (the app must stay light).
