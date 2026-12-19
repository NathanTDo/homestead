# Requirements: Phase 12 — Floating Tab Bar and Settings

This phase replaces the bottom tab bar with a floating pill, and moves the old profile screen into a settings screen opened from the home screen. The profile button that returns to the bar, and its screen, are in `.kiro/specs/phase-13-profile`.

## 1. Tab Bar

### REQ-001: Two Bars

The signed-in app shall show two separate rounded bars at the bottom of the screen. The main bar holds three buttons: Home, Calendar and Plants. A second, separate round bar holds one button: Profile. There shall be no button for Settings.

### REQ-002: Shape and Size

Both bars shall be 72 px high with fully rounded ends. The main bar shall be only as wide as its three 56 px buttons, with 10 px between them and at its ends, not stretched across the screen. The Profile bar shall be a circle. The two bars shall sit side by side, 12 px apart, in the middle of the screen's width.

### REQ-003: Color and Floating

Both bars shall use the same light color as the calendar (`palette.card`). They shall float over the screen's content with nothing behind them: no bar, strip or container, only the two shapes. Content shall be visible around them. Touches in the gaps around them shall reach the screen underneath.

### REQ-004: Buttons

Each button shall be a round icon button with no text label. Its accessibility label shall be the screen's name.

### REQ-005: Safe Area

The bars shall stay clear of the home indicator, with at least 24 px of space below them. Every screen in the tabs, including the screens opened from them, shall leave enough room at the bottom of its scrolling content for the last item to scroll up above the bars.

### REQ-006: Current Tab

The current tab's button shall show a dark green circle behind a light icon. Other buttons shall show a dark green icon on the light bar. Buttons shall report their selected state to screen readers. While the settings screen is open, no button shall be selected.

### REQ-007: Navigation

Pressing a button shall open that tab, including Profile. Pressing the current tab shall do nothing. A tab press listener that prevents the default shall stop the navigation, and tab press and long press events shall still be sent to listeners, as with the standard tab bar.

### REQ-008: Plants Count

The Plants button shall keep showing the farm's crop count (for example "2/5") as a small badge.

## 2. Settings

### REQ-009: Settings Screen

The old profile screen's content shall live on a "Settings" screen: the user's name and email, the farm name, the farm location field with its save button, and sign out. Its title shall read "Settings" and be drawn like the other screens' titles.

### REQ-010: Cog on the Home Screen

The home screen shall show a settings cog button at the top right, on the same row as the "Home" title, that opens the settings screen. Its accessibility label shall be "Settings".

### REQ-011: Back

The settings screen shall have a back button at the top left that returns to the home screen.

## 3. Out of Scope

- Text labels under the icons.
- Hiding the bars while the keyboard is open, or while scrolling.
- Animations when the current tab changes.
- A settings entry point from tabs other than Home.

> **Update:** one bar with Home, Calendar, Plants and Catalog, each icon with its name below. No Profile bar or button. See `design.md`.
