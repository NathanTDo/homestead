import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addPhotos,
  listPhotos,
  photosStorageKey,
  removePhoto,
} from '../../src/features/photos/store';
import { copyFailures, deleteFailures, files } from './fakeFileSystem';

jest.mock('expo-file-system', () => require('./fakeFileSystem').fakeFileSystem());

const U = 'user-1';
const KEY = photosStorageKey(U);
const count = async (plantId: string, user = U) => (await listPhotos(user, plantId)).length;
const pick = (name: string, exif?: Record<string, string>) => {
  const uri = `file:///tmp/picker/${name}.jpg`;
  files.add(uri);
  return { uri, exif };
};

beforeEach(async () => {
  files.clear();
  copyFailures.clear();
  deleteFailures.clear();
  await AsyncStorage.clear();
});

describe('photo store', () => {
  it('copies files into the documents directory and keeps the plant id', async () => {
    const { added, failed } = await addPhotos(U, 'p1', [pick('a'), pick('b')]);
    expect(failed).toBe(0);
    expect(added).toHaveLength(2);
    for (const photo of added) {
      expect(photo.plantId).toBe('p1');
      expect(photo.uri).toMatch(/^file:\/\/\/documents\/plant-photos\/user-1\/p1\/.+\.jpg$/);
      expect(files.has(photo.uri)).toBe(true);
    }
    expect(new Set(added.map((p) => p.uri)).size).toBe(2);
    expect(await count('p1')).toBe(2);
  });

  it('never stores the temporary picker uri or an absolute path', async () => {
    await addPhotos(U, 'p1', [pick('a')]);
    const saved = (await AsyncStorage.getItem(KEY)) ?? '';
    expect(saved).not.toContain('picker');
    expect(saved).not.toContain('file://');
  });

  it('reads photos back from storage alone, as after an app restart', async () => {
    const { added } = await addPhotos(U, 'p1', [pick('a')]);
    // The store keeps nothing in memory between calls, so a restart reads the same storage.
    const saved = await AsyncStorage.getItem(KEY);
    await AsyncStorage.setItem(KEY, saved ?? '');
    expect((await listPhotos(U, 'p1')).map((p) => p.id)).toEqual([added[0].id]);
  });

  it('skips an image that fails to copy and still adds the others', async () => {
    const bad = pick('bad');
    copyFailures.add(bad.uri);
    const { added, failed } = await addPhotos(U, 'p1', [pick('a'), bad, pick('c')]);
    expect(failed).toBe(1);
    expect(added).toHaveLength(2);
    expect(await count('p1')).toBe(2);
  });

  it('keeps photos of different plants apart', async () => {
    await addPhotos(U, 'p1', [pick('a')]);
    await addPhotos(U, 'p2', [pick('b'), pick('c')]);
    expect(await count('p1')).toBe(1);
    expect(await count('p2')).toBe(2);
    expect(await count('p3')).toBe(0);
  });

  it('lists newest first by the date taken, else the date added', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-01T10:00:00'));
    const old = await addPhotos(U, 'p1', [
      pick('old', { DateTimeOriginal: '2025:01:02 03:04:05' }),
    ]);
    const added = await addPhotos(U, 'p1', [pick('noexif')]);
    jest.setSystemTime(new Date('2026-05-02T10:00:00'));
    const later = await addPhotos(U, 'p1', [
      pick('later', { DateTimeOriginal: '2026:04:01 08:00:00' }),
    ]);
    jest.useRealTimers();
    expect(old.added[0].takenAt).not.toBeNull();
    expect((await listPhotos(U, 'p1')).map((p) => p.id)).toEqual([
      added.added[0].id, // added 2026-05-01
      later.added[0].id, // taken 2026-04-01
      old.added[0].id, // taken 2025-01-02
    ]);
  });

  it('removes the file and the record', async () => {
    const { added } = await addPhotos(U, 'p1', [pick('a'), pick('b')]);
    await removePhoto(U, added[0].id);
    expect(files.has(added[0].uri)).toBe(false);
    expect((await listPhotos(U, 'p1')).map((p) => p.id)).toEqual([added[1].id]);
  });

  it('removes the record when the file is already gone, and ignores unknown ids', async () => {
    const { added } = await addPhotos(U, 'p1', [pick('a')]);
    files.delete(added[0].uri);
    await expect(removePhoto(U, added[0].id)).resolves.toBeUndefined();
    await expect(removePhoto(U, 'nope')).resolves.toBeUndefined();
    expect(await count('p1')).toBe(0);
  });

  it('drops records whose file is missing when listing', async () => {
    const { added } = await addPhotos(U, 'p1', [pick('a'), pick('b')]);
    files.delete(added[0].uri);
    expect((await listPhotos(U, 'p1')).map((p) => p.id)).toEqual([added[1].id]);
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]')).toHaveLength(1);
  });

  it.each(['{not json', '{"a":1}', '[1,null,{"id":"x"}]'])(
    'treats corrupt storage (%s) as no photos and recovers',
    async (bad) => {
      await AsyncStorage.setItem(KEY, bad);
      expect(await listPhotos(U, 'p1')).toEqual([]);
      await addPhotos(U, 'p1', [pick('a')]);
      expect(await count('p1')).toBe(1);
    },
  );

  it('does not lose photos added at the same time', async () => {
    await Promise.all([addPhotos(U, 'p1', [pick('a')]), addPhotos(U, 'p1', [pick('b')])]);
    expect(await count('p1')).toBe(2);
  });

  it('keeps two users apart on one device', async () => {
    const a = await addPhotos('user-a', 'p1', [pick('a')]);
    expect(await count('p1', 'user-b')).toBe(0);
    const b = await addPhotos('user-b', 'p1', [pick('b'), pick('c')]);
    expect(await count('p1', 'user-a')).toBe(1);
    expect(await count('p1', 'user-b')).toBe(2);
    expect(a.added[0].uri).toContain('/user-a/');
    expect(b.added[0].uri).toContain('/user-b/');
    // One user cannot delete another's photo, and signing back in finds the photos again.
    await removePhoto('user-b', a.added[0].id);
    expect(files.has(a.added[0].uri)).toBe(true);
    expect(await count('p1', 'user-a')).toBe(1);
  });

  it('refuses a user id that could leave its directory', async () => {
    await expect(listPhotos('../x', 'p1')).rejects.toThrow('Invalid user id');
    await expect(addPhotos('a/b', 'p1', [])).rejects.toThrow('Invalid user id');
  });

  it('keeps the record when the file cannot be deleted, and succeeds on retry', async () => {
    const { added } = await addPhotos(U, 'p1', [pick('a')]);
    deleteFailures.add(added[0].uri);
    await expect(removePhoto(U, added[0].id)).rejects.toThrow();
    expect(await count('p1')).toBe(1);
    deleteFailures.clear();
    await removePhoto(U, added[0].id);
    expect(await count('p1')).toBe(0);
    expect(files.has(added[0].uri)).toBe(false);
  });
});
