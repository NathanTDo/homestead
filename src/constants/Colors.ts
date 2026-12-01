/**
 * The app's colors, in two looks. The light look is the standard: a light background with dark
 * green cards and a bright green accent. The dark look is a deep green background with cream
 * cards, and can be chosen in settings. Read the
 * current palette with `usePalette()` from `@/theme`, and build styles with `useThemedStyles()`.
 */
export type ThemeMode = 'dark' | 'light';

export interface Palette {
  /** Screen background. */
  background: string;
  /** Small accents that carry `onSurface` text: the selected tab, today's date, badges. */
  surface: string;
  /** Text and icons on `surface`. */
  onSurface: string;
  /** Large panels that carry normal `text`: fields, the weather box, plant tiles, sheets, headers. */
  panel: string;
  /** Cards: the calendar, the home sections, the profile streak card. */
  card: string;
  /** Text on a card. */
  cardText: string;
  /** Muted text on a card. */
  cardTextMuted: string;
  /** Thin line between rows on a card. */
  cardDivider: string;
  /** The empty part of a progress bar on a card. */
  cardTrack: string;
  /** The filled part of a progress bar on a card. */
  cardAccent: string;
  /** The floating tab bars. */
  nav: string;
  /** Icons on the tab bars that are not selected. */
  navIcon: string;
  /** The circle behind the selected tab, and the tab badge. */
  navSelected: string;
  /** The icon in the selected tab's circle, and the badge text. */
  navSelectedIcon: string;
  /** The frame around the month calendar, behind its month name and arrows. */
  calendarFrame: string;
  /** The month name and arrows on the calendar frame. */
  calendarFrameText: string;
  /** The outline of the calendar frame. */
  calendarFrameBorder: string;
  /** The inside of the calendar: the weekdays and the days. */
  calendarInside: string;
  /** Day numbers and weekday letters inside the calendar. */
  calendarInsideText: string;
  /** The label strip at the top of a home section ("Your Plants", "Upcoming Tasks"). */
  sectionLabel: string;
  /** The title and link on the label strip. */
  sectionLabelText: string;
  /** The body of a home section, under the label. */
  sectionBody: string;
  /** Text in the body of a home section. */
  sectionBodyText: string;
  /** Lines between rows, and empty progress bars, in a section body. */
  sectionBodyLine: string;
  /** The filled part of a progress bar in a section body. */
  sectionBodyAccent: string;
  /** Each plant or task tile in a section body, so the items stand apart. */
  sectionItem: string;
  /** Text on a plant or task tile. */
  sectionItemText: string;
  /** The empty part of a progress bar on a tile. */
  sectionItemTrack: string;
  /** Text links and small text buttons on the background or a panel. */
  link: string;
  /** Main text on the background. */
  text: string;
  textMuted: string;
  /** Thin outlines around panels, fields and chips. */
  border: string;
  /** Primary buttons and selected states. */
  accent: string;
  /** Text on top of the accent color. */
  onAccent: string;
  /** Error text. */
  danger: string;
  /** Dim backdrop behind sheets. */
  overlay: string;
}

export const darkPalette: Palette = {
  background: '#1E5130',
  surface: '#143D24',
  onSurface: '#F1F6EA',
  panel: '#143D24',
  card: '#E4EDD6',
  cardText: '#143D24',
  cardTextMuted: 'rgba(20, 61, 36, 0.4)',
  cardDivider: 'rgba(20, 61, 36, 0.2)',
  cardTrack: 'rgba(20, 61, 36, 0.15)',
  cardAccent: '#143D24',
  nav: '#E4EDD6',
  navIcon: '#143D24',
  navSelected: '#143D24',
  navSelectedIcon: '#F1F6EA',
  calendarFrame: 'transparent',
  calendarFrameText: '#F1F6EA',
  calendarFrameBorder: 'rgba(241, 246, 234, 0.3)',
  calendarInside: '#E4EDD6',
  calendarInsideText: '#143D24',
  // One cream card: the label and the body share the card colors.
  sectionLabel: '#E4EDD6',
  sectionLabelText: '#143D24',
  sectionBody: '#E4EDD6',
  sectionBodyText: '#143D24',
  sectionBodyLine: 'rgba(20, 61, 36, 0.15)',
  sectionBodyAccent: '#143D24',
  sectionItem: 'rgba(20, 61, 36, 0.07)',
  sectionItemText: '#143D24',
  sectionItemTrack: 'rgba(20, 61, 36, 0.15)',
  link: '#E6EFD9',
  text: '#F1F6EA',
  textMuted: 'rgba(241, 246, 234, 0.65)',
  border: 'rgba(241, 246, 234, 0.3)',
  accent: '#E6EFD9',
  onAccent: '#143D24',
  danger: '#FFB4AB',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

/**
 * The light look: a light background with dark green cards and a bright green accent. The main
 * colors come from the project owner's scheme (background, cards, navigation, accent, and the
 * primary and secondary text on cards).
 */
export const lightPalette: Palette = {
  background: '#E4ECD5',
  surface: '#20C56A',
  onSurface: '#163D2B',
  panel: '#F3F5E9',
  card: '#163D2B',
  cardText: '#F3F5E9',
  cardTextMuted: '#B5CBB7',
  cardDivider: 'rgba(243, 245, 233, 0.15)',
  cardTrack: 'rgba(243, 245, 233, 0.2)',
  cardAccent: '#20C56A',
  nav: '#1E5130',
  navIcon: '#B5CBB7',
  // The selected tab is a cream circle, not the bright accent.
  navSelected: '#F3F5E9',
  navSelectedIcon: '#163D2B',
  // The calendar sits in a dark green card with a cream inside.
  calendarFrame: '#163D2B',
  calendarFrameText: '#F3F5E9',
  calendarFrameBorder: 'transparent',
  calendarInside: '#F3F5E9',
  calendarInsideText: '#163D2B',
  // Home sections: all in the label green, with each plant or task on its own cream tile.
  sectionLabel: '#163D2B',
  sectionLabelText: '#F3F5E9',
  sectionBody: '#163D2B',
  sectionBodyText: '#F3F5E9',
  sectionBodyLine: 'rgba(243, 245, 233, 0.2)',
  sectionBodyAccent: '#20C56A',
  sectionItem: '#F3F5E9',
  sectionItemText: '#163D2B',
  sectionItemTrack: 'rgba(22, 61, 43, 0.15)',
  // The bright accent is too light to read as text on the light background, so links use a
  // deeper green from the same family.
  link: '#0B6B36',
  text: '#163D2B',
  textMuted: 'rgba(22, 61, 43, 0.65)',
  border: 'rgba(22, 61, 43, 0.3)',
  accent: '#20C56A',
  onAccent: '#163D2B',
  danger: '#B3261E',
  overlay: 'rgba(0, 0, 0, 0.4)',
};

export const PALETTES: Record<ThemeMode, Palette> = { dark: darkPalette, light: lightPalette };
