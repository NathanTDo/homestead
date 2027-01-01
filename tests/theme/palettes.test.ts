import * as colors from '../../src/constants/Colors';
import { lightPalette, type Palette } from '../../src/constants/Colors';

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
  it('defines every color as a hex, rgb(a) or transparent value', () => {
    for (const value of Object.values(lightPalette))
      expect(value).toMatch(/^(#|rgba?\(|transparent$)/);
  });

  it('has no dark look', () => {
    expect(Object.keys(colors).sort()).toEqual(['lightPalette']);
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

  it('keeps text readable on its background', () => {
    const p = lightPalette;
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
  });

  it('makes the selected tab a cream circle and the calendar a green frame with a cream inside in the light look', () => {
    expect(lightPalette.navSelected).toBe('#F3F5E9');
    expect(lightPalette.navSelectedIcon).toBe('#163D2B');
    expect(lightPalette.navSelected).not.toBe(lightPalette.accent);
    expect(lightPalette.calendarFrame).toBe(lightPalette.card);
    expect(lightPalette.calendarFrameText).toBe(lightPalette.cardText);
    expect(lightPalette.calendarInside).toBe('#F3F5E9');
  });

  it('makes home sections all label green with cream tiles ', () => {
    expect(lightPalette.sectionLabel).toBe(lightPalette.card);
    expect(lightPalette.sectionBody).toBe(lightPalette.sectionLabel);
    expect(lightPalette.sectionItem).toBe('#F3F5E9');
    expect(contrast(lightPalette.sectionItemText, lightPalette.sectionItem)).toBeGreaterThan(4.5);
  });

  it('keeps the selected tab and today circle distinct from the bar and card they sit on', () => {
    const p = lightPalette;
    expect(p.surface).not.toBe(p.card);
    expect(p.navSelected).not.toBe(p.nav);
    expect(p.surface).not.toBe(p.calendarInside);
  });
});
