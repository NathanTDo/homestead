# Requirements: Phase 15 — Task Popup

On the home screen, tapping a task used to open a separate task screen. It now opens a popup in the middle of the screen with the task's details and a "Mark completed" button that crosses the task off. The calendar still opens the task screen.

## 1. Opening

### REQ-001: Where It Opens

Tapping a task in Upcoming Tasks on the home screen shall open the popup, not a new screen. Tapping a task in a calendar day's list shall still open the task screen.

### REQ-002: Layout

The popup shall be a rounded card in the middle of the screen over a dimmed backdrop. It shall show the task's icon and color, the task title, the plant, the date, and the instructions (the task's description, or the explanation of the milestone when it has none). The task type shall be shown next to the icon only when it differs from the title, so a care task titled "Watering" does not show "Watering" twice.

### REQ-003: Closing

A close button in the card and a tap on the backdrop shall close the popup.

## 2. Crossing Off

### REQ-004: Mark Completed Button

Tasks the user can complete (care tasks and planting) shall have a "Mark completed" button at the bottom right of the card. Tapping it shall mark the task done: the button reads "Completed" with a filled check, and the title is crossed out. Tapping "Completed" shall mark the task not done.

### REQ-005: Immediate Feedback

The button shall change as soon as it is tapped. If saving fails, it shall go back to how it was and the popup shall show a message, with a connection message when the device cannot reach the server.

### REQ-006: Lists Stay Up to Date

After a change is saved, Upcoming Tasks shall reload its list. The popup shall stay open even when the done task leaves the list.

### REQ-007: Dates to Watch For

Germination, maturity and the harvest window dates shall have no "Mark completed" button. The popup shall say they are dates to watch for.

### REQ-008: Accessibility

The button shall be read as a checkbox labelled "Mark completed", with its checked and busy state.

## 3. Out of Scope

- Checkboxes in the lists themselves.
- The popup on the calendar. The calendar keeps the task screen (`app/(tabs)/calendar/task/[id].tsx`).
