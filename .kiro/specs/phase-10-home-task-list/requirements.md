# Requirements: Phase 10 — Home Feed, Upcoming Tasks

This phase builds feature 3 of the home feed (see `.kiro/specs/phase-9-home-feed/features.md`).

## 1. Upcoming Tasks Section

### REQ-001: Placement and Look

The home tab shall show an "Upcoming Tasks" section below the "Your Plants" section, across the full width of the screen, on the same light card color as the calendar and the plants section.

### REQ-002: Which Tasks

The section shall list the next three tasks that are not completed and are scheduled today or later, soonest first. Tasks scheduled for the same day keep the order they were created in. Tasks of archived (removed) crops shall not appear. Tasks scheduled before today shall not appear.

### REQ-003: Task Row

Each task shall be a row with, from left to right: an icon in a colored circle, the task name with the plant's name under it, and the date of the task on the right. Rows shall be separated by a thin line, with none above the first row.

### REQ-004: Icon

The icon shall depend on the kind of task (for example a water drop for watering and a leaf for planting). The circle shall use the task's calendar color: blue for watering, green for milestones and harvest, orange for other care.

### REQ-005: Date Text

The date shall read "Today" or "Tomorrow" for those days, and a short date such as "Mar 5" for any other day.

### REQ-006: See Calendar

A "See calendar" text button in the section header shall open the Calendar tab. It shall be available when the list is empty.

### REQ-007: Open a Task

Tapping a task row shall open that task's detail screen.

### REQ-008: Empty List

When there are no upcoming tasks, the section shall say "No upcoming tasks" and suggest setting up a schedule for a crop.

### REQ-009: Loading and Errors

While the tasks load, the section shall show a loading state. If loading fails, it shall show an error message, an offline message when the device cannot reach the server, and a "Try again" button. Neither shall affect the weather widget or the plants section, and an error in those shall not affect this section.

### REQ-010: Stays Up to Date

The list shall reload, without a loading state, when the user returns to the home tab, so a task completed on the calendar no longer appears.

### REQ-011: Accessibility

Each row shall have an accessibility label with the task name, the plant and the date text, for example "Water the plants, Kale, Today".

### REQ-013: See More

_Added later._ When more upcoming tasks exist than are shown, a "See more" button under the list shall show three more each time it is tapped, up to ten tasks in total. It shall be hidden once all available tasks, or ten, are shown.

## 2. Feature List

### REQ-012: Features List Is Kept Up to Date

The home feed features list shall show this feature as done.

## 3. Out of Scope

- Overdue tasks (not completed, before today).
- Marking a task done from the home tab. It is done on the task's detail screen.
- Grouping or leaving out repeated tasks. Many days will start with watering tasks, because they are the most frequent.
