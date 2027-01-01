/// <reference types="node" />
import { existsSync } from 'fs';
import { join } from 'path';

// The root layout shows one of these groups at a time (Stack.Protected). The app opens
// at "/", so each group needs an index route. Without one, users land on "not found".
describe('route groups', () => {
  for (const group of ['(auth)', '(onboarding)', '(tabs)']) {
    it(`${group} has an index route`, () => {
      const dir = join(__dirname, '..', 'app', group);
      // The home tab is a stack, so its index lives in (home).
      const index =
        group === '(tabs)' ? join(dir, '(main)', '(home)', 'index.tsx') : join(dir, 'index.tsx');
      expect(existsSync(index)).toBe(true);
    });
  }
});

// The details screens are pushed over the tab layout, so the tab bar is not drawn on them.
describe('plant details route', () => {
  it('lives outside the tab navigator', () => {
    const tabs = join(__dirname, '..', 'app', '(tabs)');
    expect(existsSync(join(tabs, 'plant', '[slug]', 'index.tsx'))).toBe(true);
    expect(existsSync(join(tabs, '(main)', 'plants', '[slug]'))).toBe(false);
  });
});

// Like Profile, the farm location screen is pushed over the tabs, so the tab bar is not drawn on it.
describe('farm location route', () => {
  it('lives outside the tab navigator', () => {
    const tabs = join(__dirname, '..', 'app', '(tabs)');
    expect(existsSync(join(tabs, 'location.tsx'))).toBe(true);
    expect(existsSync(join(tabs, '(main)', '(home)', 'location.tsx'))).toBe(false);
  });
});
