import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

const roots = [
  'src/features/photos',
  'src/components/photos',
  'app/(tabs)/plant/[slug]/photos.tsx',
];

function sources(path: string): string[] {
  return statSync(path).isDirectory()
    ? readdirSync(path).flatMap((f) => sources(join(path, f)))
    : [path];
}

describe('plant photos stay on the device', () => {
  const imports = roots
    .flatMap((r) => sources(join(__dirname, '../..', r)))
    .map((file) => ({
      file,
      specifiers: [...readFileSync(file, 'utf8').matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]),
    }));

  it('finds the photo sources', () => {
    expect(imports.length).toBeGreaterThanOrEqual(8);
  });

  it.each(imports.map((i) => [i.file.split('homestead/')[1], i.specifiers] as const))(
    '%s imports no backend or network code',
    (_file, specifiers) => {
      for (const s of specifiers) {
        expect(s).not.toMatch(/supabase|repositories|services|expo-file-system\/legacy|upload/i);
      }
    },
  );

  // Import checks miss a direct call, so the sources are also scanned for network use.
  it.each(roots.flatMap((r) => sources(join(__dirname, '../..', r))))(
    '%s makes no network or Supabase calls',
    (file) => {
      const code = readFileSync(file, 'utf8');
      expect(code).not.toMatch(/\bfetch\(|XMLHttpRequest|\.storage\b|\.from\(|upload/i);
    },
  );
});
