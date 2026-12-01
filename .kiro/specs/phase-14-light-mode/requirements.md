# Requirements: Phase 14 — Light Mode

The light look became the standard look of the app. The original dark look stays available as a setting.

## 1. The Light Look

### REQ-001: Light Look Colors

The app shall have a light look with these colors, from the project owner's scheme:

| Element                                                                           | Color                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main background                                                                   | `#E4ECD5`                                                                                                                                                                                                                                                 |
| Main cards (the calendar, the home sections, the profile streak card)             | `#163D2B`                                                                                                                                                                                                                                                 |
| Navigation (the floating tab bars)                                                | `#1E5130`                                                                                                                                                                                                                                                 |
| Accent and buttons (primary buttons, selected chips, today's date, progress fill) | `#20C56A`                                                                                                                                                                                                                                                 |
| Home sections (Your Plants, Upcoming Tasks)                                       | The whole card is the main card green (`#163D2B`), with the title, link, "Show more" and empty messages in cream. Each plant and task sits on its own rounded cream (`#F3F5E9`) tile with dark green text, with a gap between tiles so items do not touch |
| Calendar                                                                          | A frame in the main card green (`#163D2B`) with the month name in cream, and a cream (`#F3F5E9`) inside with dark green days                                                                                                                              |
| Secondary text on cards                                                           | `#B5CBB7`                                                                                                                                                                                                                                                 |
| Primary text on cards                                                             | `#F3F5E9`                                                                                                                                                                                                                                                 |

### REQ-002: Text

Text on the light background shall be dark green (`#163D2B`). Text on the accent shall be dark green, because white is not readable on it. Icons of tabs that are not selected shall use the secondary card text color. Text links shall use a deeper green (`#0B6B36`), because the accent is too light to read as text on the light background.

### REQ-003: Panels and Fields

Panels that hold normal text (the weather box, plant tiles, text fields, date fields, search, the day list sheet and screen headers) shall use a light panel color in the light look, with dark text. In the dark look they shall be the same dark green as before.

### REQ-004: Errors

Error text shall be a dark red that is readable on cream.

### REQ-005: Contrast

In both looks the text colors shall have a contrast ratio of at least 4.5 to 1 against the color they sit on, for: text on the background, text on a panel, card text on a card, text on the dark accent, text on the accent, error text on the background, the progress bar fill on a card, secondary text on a card, links on the background and on a panel, and tab icons on the tab bar.

### REQ-006: The Dark Look Is Unchanged

The dark look shall look the way it did before this phase, including the cream calendar card and the dark green selected-tab circle.

### REQ-007: System Parts

The status bar shall have dark icons in the light look and light icons in the dark look. The navigation header and the date picker shall follow the chosen look.

## 2. The Setting

### REQ-008: Dark Mode Switch

The light look shall be the standard. The settings screen shall have a "Dark mode" switch with a short explanation. It shall be off by default, and turning it on or off shall change the whole app at once, without a restart.

### REQ-009: Remembered

The choice shall be saved on the device and restored on the next launch. The app shall not flash the wrong look while starting. If the saved value is missing or not a valid look, or storage fails, the light look shall be used. A choice saved before the light look became the standard is kept.

## 3. Out of Scope

- Following the phone's light and dark setting automatically.
- A choice per account. The choice is kept on the device.
- Changing the splash screen color, or the native keyboard appearance.
