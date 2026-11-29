# Requirements: Phase 9 — Home Feed, Plant Overview

This phase starts the home feed. The list of home features, with the ones still to come, is in `features.md`. This phase builds feature 2, the plant overview.

## 1. Plant Overview

### REQ-001: Placement

The home tab shall show a "Your Plants" section below the weather widget, across the full width of the screen.

### REQ-002: Which Plants

The section shall list the plants of the farm's planned and active crops, in the order the crops were added. Archived crops shall not appear.

### REQ-003: Plant Row

Each plant shall be a row with the plant's picture on the left, its name, and a progress bar. The picture shall be the same bundled image the Plants tab uses, or a colored tile with the first letter when there is none.

### REQ-004: Three Plants First

The section shall show the first three plants. When the farm has more than three, a "Show more (n)" button below the list shall show the remaining n plants in place. The button shall then read "Show less" and shall fold the list back to three. With three plants or fewer there shall be no such button.

### REQ-005: View All

A "View all" button in the section header shall open the Plants tab.

### REQ-006: Open a Plant

Tapping a plant row shall open that plant's detail screen.

### REQ-007: Empty Farm

When the farm has no plants, the section shall say so and offer a "Browse plants" button that opens the Plants tab.

### REQ-008: Loading and Errors

While the plant catalog loads, the section shall show a loading state. If loading fails, it shall show an error message, an offline message when the device cannot reach the server, and a "Try again" button. The weather widget shall not be affected.

### REQ-012: Card Color

The "Your Plants" section shall use the same light card color as the calendar (`palette.card`), with the calendar's dark green text color (`palette.cardText`) for its text, links and progress bars, so everything stays readable.

### REQ-013: Separate Rows

Each plant shall be its own row, with a thin line between neighboring rows. There shall be no line above the first row.

## 2. Progress Bar

### REQ-009: Reusable Progress Bar

The app shall have a shared `ProgressBar` that fills from the left. It shall take a progress value from 0 to 1, accept a fill color and a track color, clamp values outside that range, treat a value that is not a number as 0, and expose its value to screen readers.

### REQ-010: Empty for Now

Every plant's bar shall be empty. What a bar measures will be decided in a later feature (`features.md`, item 4).

## 3. Feature List

### REQ-011: Ongoing List

The project shall keep a features list for the home feed (`features.md`) with each feature's status, and update it as features are proposed and finished.

## 4. Out of Scope

- The task overview (feature 3). It is listed as the next feature, and its design has not been decided.
- What the progress bar measures (feature 4).
- Reordering or filtering the plants on the home tab.
