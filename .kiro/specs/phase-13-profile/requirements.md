# Requirements: Phase 13 — Profile

The profile is the user's own page: who they are and how they are doing, such as a streak. It is separate from settings (`.kiro/specs/phase-12-floating-tab-bar`), which holds account and farm controls. This phase adds the profile button and screen with a place for streaks. The streak itself is a later feature (`features.md`, item 7).

## 1. Profile Button

### REQ-001: Round Profile Button

The tab bar shall have a separate round bar next to the main pill with one button, a person icon, labelled "Profile". It follows the layout and behavior rules of the tab bar in the phase 12 spec.

## 2. Profile Screen

### REQ-002: Title

The screen shall have a centered, bold "Profile" title drawn in the same style as the calendar and home titles, with no navigation header.

### REQ-003: Who

The screen shall show a round avatar with the first letter of the user's name, the user's name, and the farm's name. The name shall be the display name, or the email when there is no display name.

### REQ-004: Streak Placeholder

The screen shall show a card, in the calendar's light card color, with a flame icon, the heading "Streak" and the text "Coming soon. Your streak will show here."

### REQ-005: No Settings

The screen shall not hold settings: it shall not show sign out or the farm location field. Those stay on the settings screen.

### REQ-006: Room for the Bars

The screen's content shall scroll clear of the floating bars.

## 3. Feature List

### REQ-007: Streak on the Features List

The home feed features list shall list the streak feature as a planned feature.

## 4. Out of Scope

- What counts toward a streak, and how it is stored or shown. This needs its own design.
- Editing the display name or avatar.
