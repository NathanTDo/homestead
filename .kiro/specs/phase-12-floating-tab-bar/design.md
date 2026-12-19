# Design: Phase 12 — Floating Tab Bar and Settings
> **Update:** the tab bar is now one pill with four buttons, each an icon with its name below: Home, Calendar, Plants, Catalog. The separate round Profile bar is gone: `profile` is in `HIDDEN_ROUTES` (the screen still exists, with no button). Buttons are 72 x 60 px, the bar keeps its 72 px height, and `app/(tabs)/(main)/catalog.tsx` re-exports the catalog screen. Where the text below describes two bars or icon-only buttons, this update wins.

## Overview

The default tab bar is replaced with a custom floating pill. The old profile screen is renamed Settings, has no tab button, and opens from a cog on the home screen. A separate round Profile button (see `phase-13-profile`) sits next to the pill.

```
┌────────────────────────────────┐
│ Home                        ⚙  │  title row, cog at the right
│  ...content...                 │
│                                │
│   ╭──────────────────╮ ╭────╮  │
│   │  (🏠)   📅   🍃  │ │ 👤 │  │  pill and Profile circle, floating over the content
│   ╰──────────────────╯ ╰────╯  │
└────────────────────────────────┘
```

The current tab is drawn as a dark green circle with a light icon, so `(🏠)` above is selected.

## Tab Bar

| File                                           | Purpose                                                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `src/components/navigation/FloatingTabBar.tsx` | The bars and `useTabBarSpace`. Receives the navigator's `state`, `descriptors`, `emitter`, `navigateToTab` and `insets` |
| `app/(tabs)/_layout.tsx`                       | Passes it to `Tabs` with `tabBar={(props) => <FloatingTabBar {...props} />}`                                            |
| `app/(tabs)/*` screens                         | Add `useTabBarSpace()` as bottom padding of their scroll content                                                        |

- **Which routes:** routes named `profile` (`SEPARATE_ROUTE`) go in the round bar. Every other route goes in the main bar, except those in `HIDDEN_ROUTES` (`settings`). Settings stays a real tab route, so it can be opened and focused, but the bar draws no button for it. (The router's `href: null` was not used: it marks a tab as hidden, and the navigator redirects away from a hidden tab when it is focused.)
- **Sizes:** each bar is 72 px high with a corner radius of 36. The Profile bar is 72 px wide. The main bar is as wide as its content: three 56 px buttons with 10 px between them and 10 px of padding at each end (208 px). The container centers both bars, with 12 px between them. Icons are 28 px.
- **Colors:** the bar uses `palette.card`. The selected button has a `palette.surface` circle and `palette.text` icon. Other icons use `palette.cardText`. The icons come from each screen's `tabBarIcon` option.
- **Press:** the same sequence as the standard bar. It emits `tabPress` with `canPreventDefault`, and calls `navigateToTab` only when the tab is not already current and the event was not prevented. Long press emits `tabLongPress`. While Settings is open no tab is current, so pressing Home returns to it.
- **Badge:** `options.tabBarBadge` (set for Plants in the layout) shows as a small pill at the top right of the button.
- **Floating:** the container is `position: absolute` at the bottom with a transparent background and `pointerEvents="box-none"`, so only the two shapes are visible and touches in the gaps reach the screen. An earlier version laid the bar out below the screens on a green background, which looked like a separate strip. The spacing (at least 24 px from the bottom, 20 px at the sides, fully rounded ends) follows a floating pill example from the project owner.
- **Room for the bar:** the bars no longer take space in the layout, so screens leave it themselves. `useTabBarSpace()` returns 72 (bar) + 8 (top gap) + `max(bottom inset, 24)` + 16 (breathing room), and each screen in `app/(tabs)` adds it as the bottom padding of its scroll content (home, calendar, plants, profile, settings, and the task, plant, season and harvest window screens).

## Settings

- `app/(tabs)/profile.tsx` was renamed `app/(tabs)/settings.tsx` (`SettingsScreen`), with the same content as before. The tab layout registers it as `settings` with its own title and no header.
- **Title row:** a back chevron at the left (`router.navigate('/')`, so it always returns to Home) and the centered bold "Settings" title.
- **Cog:** on the home screen the title row is a centered "Home" title with a `settings-outline` icon button absolutely positioned at the right. It calls `router.navigate('/settings')`.

## Testing

- `tests/ui/floatingTabBar.test.tsx`: three buttons in the main bar, Profile in its own circle, no Settings button, the light color and round ends, compact and centered, selected state and colors, no selection on the settings screen, navigation (including back to Home from Settings), current and prevented presses, long press, the Plants badge, the bottom inset, the floating transparent container that lets touches through, and `useTabBarSpace`.
- `tests/ui/settingsScreen.test.tsx`: the title, location field, save, clear, failure, length check, account details, sign out, and the back button.
- `tests/ui/homeScreen.test.tsx`: the cog opens the settings screen and sits at the right of the title row.
- Manual: the bar on a phone with a home indicator and on a small phone, with the Plants badge showing; opening settings from the cog and coming back.
