import { PALETTES, darkPalette, lightPalette, type Palette } from '../../src/constants/Colors';

/** WCAG contrast ratio between two "#rrggbb" colors. */
function contrast(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const [a, b] = [luminance(foreground), luminance(background)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

describe('palettes', () => {
  it('has the same colors defined for both looks', () => {
    expect(Object.keys(lightPalette).sort()).toEqual(Object.keys(darkPalette).sort());
    for (const palette of Object.values(PALETTES)) {
      for (const value of Object.values(palette))
        expect(value).toMatch(/^(#|rgba?\(|transparent$)/);
    }
  });

  it('maps each mode to its palette', () => {
    expect(PALETTES.dark).toBe(darkPalette);
    expect(PALETTES.light).toBe(lightPalette);
  });

  it('keeps the dark look as it was', () => {
    expect(darkPalette).toMatchObject({
      background: '#1E5130',
      card: '#E4EDD6',
      cardText: '#143D24',
      text: '#F1F6EA',
      panel: darkPalette.surface,
    });
  });

  it('uses the project owner’s scheme for the light look', () => {
    expect(lightPalette).toMatchObject({
      background: '#E4ECD5',
      card: '#163D2B',
      nav: '#1E5130',
      accent: '#20C56A',
      cardTextMuted: '#B5CBB7',
      cardText: '#F3F5E9',
    });
  });

  it('keeps the dark look’s tab bars and links as they were', () => {
    expect(darkPalette.nav).toBe(darkPalette.card);
    expect(darkPalette.navIcon).toBe(darkPalette.cardText);
    expect(darkPalette.link).toBe(darkPalette.accent);
  });

  it.each(['dark', 'light'] as const)(
    'keeps text readable on its background in %s mode',
    (mode) => {
      const p = PALETTES[mode];
      const pairs: [keyof Palette, keyof Palette][] = [
        ['text', 'background'],
        ['text', 'panel'],
        ['cardText', 'card'],
        ['onSurface', 'surface'],
        ['onAccent', 'accent'],
        ['danger', 'background'],
        ['cardAccent', 'card'],
      ];
      for (const [fg, bg] of pairs) {
        expect({ pair: `${fg} on ${bg}`, ratio: contrast(p[fg], p[bg]) >= 4.5 }).toEqual({
          pair: `${fg} on ${bg}`,
          ratio: true,
        });
      }
    },
  );

  it('makes the selected tab a cream circle and the calendar a green frame with a cream inside in the light look', () => {
    expect(lightPalette.navSelected).toBe('#F3F5E9');
    expect(lightPalette.navSelectedIcon).toBe('#163D2B');
    expect(lightPalette.navSelected).not.toBe(lightPalette.accent);
    expect(lightPalette.calendarFrame).toBe(lightPalette.card);
    expect(lightPalette.calendarFrameText).toBe(lightPalette.cardText);
    expect(lightPalette.calendarInside).toBe('#F3F5E9');
  });

  it('makes home sections all label green with cream tiles in the light look only', () => {
    expect(lightPalette.sectionLabel).toBe(lightPalette.card);
    expect(lightPalette.sectionBody).toBe(lightPalette.sectionLabel);
    expect(lightPalette.sectionItem).toBe('#F3F5E9');
    expect(contrast(lightPalette.sectionItemText, lightPalette.sectionItem)).toBeGreaterThan(4.5);
    expect(darkPalette.sectionLabel).toBe(darkPalette.card);
    expect(darkPalette.sectionBody).toBe(darkPalette.card);
    expect(darkPalette.sectionBodyText).toBe(darkPalette.cardText);
    expect(darkPalette.sectionItemText).toBe(darkPalette.cardText);
  });

  it('keeps the dark look’s calendar and selected tab as they were', () => {
    expect(darkPalette.calendarInside).toBe(darkPalette.card);
    expect(darkPalette.calendarInsideText).toBe(darkPalette.cardText);
    expect(darkPalette.calendarFrame).toBe('transparent');
    expect(darkPalette.calendarFrameText).toBe(darkPalette.text);
    expect(darkPalette.navSelected).toBe(darkPalette.surface);
    expect(darkPalette.navSelectedIcon).toBe(darkPalette.onSurface);
  });

  it('keeps the selected tab and today circle distinct from the bar and card they sit on', () => {
    for (const p of Object.values(PALETTES)) {
      expect(p.surface).not.toBe(p.card);
      expect(p.navSelected).not.toBe(p.nav);
      expect(p.surface).not.toBe(p.calendarInside);
    }
  });
});
