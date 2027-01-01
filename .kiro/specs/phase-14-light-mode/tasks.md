# Tasks: Phase 14 — Light Mode

## 1. Theme

- [x] 1.1 Define the dark and light palettes with the new `panel`, `surface`, `onSurface` and `cardAccent` colors
- [x] 1.2 Add `AppThemeProvider`, the hooks and the saved choice (`src/theme/`)
- [x] 1.3 Make `Themed` read the palette and remove `useColorScheme`

## 2. App

- [x] 2.1 Move every component and screen from the fixed palette to the theme hooks
- [x] 2.2 Pick the right color for each fill and its text (panels, accents, cards)
- [x] 2.3 Make the navigation theme, status bar and date picker follow the look
- [x] 2.4 Add the "Light mode" switch to the settings screen
- [x] 2.5 Use the project owner's color scheme for the light look (with `nav`, `navIcon` and `link` colors)
- [x] 2.6 Make the light look the standard, and turn the switch into "Dark mode"
- [x] 2.7 Give the selected tab a cream circle, and the calendar a green frame with a cream inside
- [x] 2.8 Build the home sections like the calendar: a green frame with the title around a cream body (`SectionCard`)
- [x] 2.9 Put each plant and task on its own tile with a gap, instead of rows joined by lines
- [x] 2.10 Make the home section body the label green, with cream tiles

## 3. Tests

- [x] 3.1 Palette tests, including contrast
- [x] 3.2 Storage and provider tests
- [x] 3.3 Component and settings tests for the light look
- [ ] 3.4 Check every screen in the light look by hand, the date picker, and a restart

## 4. Documentation

- [x] 4.1 Write this spec
- [x] 4.2 Update the README and `docs/TESTING.md`

## 5. Possible Follow-ups

- [ ] 5.1 ~~Follow the phone's light and dark setting~~ (dropped: the dark look was removed)

## 6. Dark Look Removed

- [x] 6.1 Remove the dark palette, `ThemeMode`, `setMode`, theme storage and the switch on the profile screen
- [x] 6.2 Use `DefaultTheme`, status bar `dark` and the light date picker
- [x] 6.3 Update the theme tests and add a test that the profile screen has no dark mode switch
- [ ] 6.4 Check on a phone set to dark mode that the app, alerts, keyboard and date pickers stay light
