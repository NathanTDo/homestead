# Design: Phase 13 — Profile

## Overview

`app/(tabs)/profile.tsx` is the Profile tab again, with new content. The old content (name, email, farm, location, sign out) moved to `app/(tabs)/settings.tsx` in phase 12.

```
┌──────────────────────────────┐
│           Profile            │
│             ( A )            │  avatar: first letter of the name
│           Ann Lee            │
│         Sunny Acres          │
│ ┌──────────────────────────┐ │
│ │ 🔥  Streak                │ │  placeholder card
│ │     Coming soon. ...     │ │
│ └──────────────────────────┘ │
│   ╭──────────────╮ ╭────╮    │
│   │ (🏠) 📅  🍃  │ │ 👤 │    │
│   ╰──────────────╯ ╰────╯    │
└──────────────────────────────┘
```

## Tab Bar

`FloatingTabBar` has `SEPARATE_ROUTE = 'profile'`. The `profile` route is drawn in its own circle bar (72 px wide and high, `palette.card`) to the right of the main pill. `app/(tabs)/_layout.tsx` registers the route with the `person` / `person-outline` icon and no header. Details of sizes and behavior are in the phase 12 design.

## Screen

- **Data:** `useAuth()` for the profile (display name, email) and `useFarm()` for the farm name. No requests of its own.
- **Name:** `display_name` (trimmed) or the email. The avatar letter is its first character, upper case.
- **Avatar:** 88 px circle in `palette.card` with the letter in `palette.cardText`. It is hidden from screen readers, because the name is read out next to it.
- **Streak card:** a row in `palette.card` with the `flame-outline` icon, a "Streak" heading and the "Coming soon" text.
- **Padding:** the scroll content has `useTabBarSpace()` as bottom padding.

## Testing

- `tests/ui/profileScreen.test.tsx`: the title, name, avatar letter and farm, the email fallback, the streak placeholder, and no settings controls.
- `tests/ui/floatingTabBar.test.tsx`: the Profile button is in its own round bar, selectable and pressable (see phase 12).
- Manual: the screen on a phone, with a long name.
