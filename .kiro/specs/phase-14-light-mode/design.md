# Design: Phase 14 — Light Mode

## Overview

Colors used to be one fixed `palette` object imported by every component. They are now two palettes, and components read the current one from a context. The light look is the standard. A "Dark mode" switch on the settings screen chooses the other one and saves the choice.

## Palettes (`src/constants/Colors.ts`)

`darkPalette` has the values the app always had. `lightPalette` uses the project owner's scheme. Tokens were added so that no component has to guess which text color goes on which fill:

| Token                                                                          | Meaning                                                                                                                            | Dark                                   | Light                                           |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------- |
| `background`                                                                   | Screen                                                                                                                             | `#1E5130`                              | `#E4ECD5`                                       |
| `text`, `textMuted`, `border`                                                  | On the background                                                                                                                  | cream                                  | `#163D2B` and its tints                         |
| `card`                                                                         | Calendar frame, streak card, avatar                                                                                                | `#E4EDD6`                              | `#163D2B`                                       |
| `cardText`                                                                     | Primary text on a card                                                                                                             | `#143D24`                              | `#F3F5E9`                                       |
| `cardTextMuted`                                                                | Secondary text on a card                                                                                                           | 40% dark green                         | `#B5CBB7`                                       |
| `cardDivider`, `cardTrack`                                                     | Lines and empty bars on a card                                                                                                     | dark green tints                       | cream tints                                     |
| `cardAccent` (new)                                                             | Progress bar fill on a card                                                                                                        | `#143D24`                              | `#20C56A`                                       |
| `sectionLabel`, `sectionLabelText` (new)                                       | Home section frame and its title and link (`SectionCard`: an 8 px frame, radius 24, around the body, radius 20, like the calendar) | `#E4EDD6`, `#143D24` (as `card`)       | `#163D2B`, `#F3F5E9`                            |
| `sectionBody`, `sectionBodyText`, `sectionBodyLine`, `sectionBodyAccent` (new) | Home section body, its text, row lines and progress fill                                                                           | as `card`, so the card stays one piece | `#F3F5E9`, `#163D2B`, 15% dark green, `#20C56A` |
| `nav` (new)                                                                    | The floating tab bars                                                                                                              | `#E4EDD6` (as `card`)                  | `#1E5130`                                       |
| `navIcon` (new)                                                                | Tab icons that are not selected                                                                                                    | `#143D24` (as `cardText`)              | `#B5CBB7`                                       |
| `navSelected`, `navSelectedIcon` (new)                                         | Selected tab circle and its icon, the tab badge                                                                                    | `#143D24`, cream (as `surface`)        | `#F3F5E9`, `#163D2B`                            |
| `calendarFrame`, `calendarFrameText`, `calendarFrameBorder` (new)              | The frame around the month grid, its month name and arrows                                                                         | transparent, cream, cream outline      | `#163D2B`, `#F3F5E9`, none                      |
| `calendarInside`, `calendarInsideText` (new)                                   | The weekdays and days                                                                                                              | `#E4EDD6`, `#143D24` (as `card`)       | `#F3F5E9`, `#163D2B`                            |
| `panel` (new)                                                                  | Big panels with normal `text`: weather box, plant tiles, fields, the day sheet, headers                                            | `#143D24`                              | `#F3F5E9`                                       |
| `surface`, `onSurface` (new)                                                   | Small accents with their text: today circle, calendar count badges                                                                 | `#143D24`, cream                       | `#20C56A`, `#163D2B`                            |
| `accent`, `onAccent`                                                           | Primary buttons, selected chips, switches                                                                                          | cream, dark green                      | `#20C56A`, `#163D2B`                            |
| `link` (new)                                                                   | Text links and small text buttons                                                                                                  | `#E6EFD9` (as `accent`)                | `#0B6B36`                                       |
| `danger`, `overlay`                                                            | Errors, sheet backdrop                                                                                                             | `#FFB4AB`                              | `#B3261E`                                       |

In the dark look the new tokens equal the colors those places used before, so the dark look does not change.

`PALETTES` maps a mode to its palette. The old `palette` export and the default export are gone, so a component that was not moved to the theme fails to compile.

## Theme Code (`src/theme/`)

- `AppThemeProvider`: holds the mode, reads the saved mode on start and renders nothing until it has (a few milliseconds, while the splash screen is still showing). A mode chosen before the read finishes wins. `setMode` updates the state at once and saves in the background.
- `useThemeMode()` returns `{ mode, setMode }`. `usePalette()` returns the current palette. `useThemedStyles(createStyles)` returns styles built from it and rebuilt only when the palette changes.
- Components define styles as `const createStyles = (palette: Palette) => StyleSheet.create({ ... })` and call `useThemedStyles(createStyles)`.
- Without a provider (component tests) the context holds the light palette, the standard.
- `storage.ts`: `loadThemeMode` and `saveThemeMode` use AsyncStorage under the key `homestead.theme-mode`. Invalid or missing values and storage errors give the light default, and save errors are ignored because the choice still applies until the app closes.
- `Themed.tsx`: `Text`, `View` and `useThemeColor` read the palette. `useColorScheme` (which followed the phone but mapped both looks to the same colors) was removed.

## Where It Applies

- `app/_layout.tsx`: wraps the app in `AppThemeProvider`, builds the navigation theme from the palette (`card` is the panel color for headers) and sets the status bar style.
- `DateField`: the iOS date picker's `themeVariant` follows the mode.
- Every component and screen that used `palette` now uses the hooks. Contrast pairs that changed meaning: the plant progress bar fill is `cardAccent`, and text on the selected tab, today circle and badges is `onSurface`.

## Settings Screen

A row above "Sign out": the title "Dark mode", a short hint, and a `Switch` (label "Dark mode"). It is on when the mode is `dark`.

## Known Limits

- `app.json` says `userInterfaceStyle: "light"`, so the keyboard and system alerts keep their light style in the dark look.

## Testing

- `tests/theme/palettes.test.ts`: both looks define every color, the light look uses the owner's scheme, the dark look is unchanged, and the WCAG contrast of each text and background pair is at least 4.5 in both looks.
- `tests/theme/storage.test.ts`: the default, saved values, invalid values, storage errors.
- `tests/theme/provider.test.tsx`: dark without a provider, nothing rendered until the saved choice is read, starting in the saved look, switching and saving.
- `tests/theme/lightMode.test.tsx`: Themed text, the home section label and body, the tab bars in the navigation green with a cream selected circle, the calendar frame and inside, the dark look keeping cream cards, panel color, the tab bars, the calendar frame and inside colors, and the settings switch (off by default, on and off, saved, and the screen recoloring).
- Manual: every screen in the light look (sign-in, onboarding, home, calendar and the day sheet, plants and details, profile, settings), the date picker, and a restart with light mode on.
