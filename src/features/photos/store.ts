import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

// Plant photos live only on this device: metadata in AsyncStorage, files in the app's documents
// directory. Nothing here talks to Supabase or any other service, and the photos are lost when the
// app is uninstalled. They are keyed by plant_id so they survive archiving and re-adding a crop.

// Each signed-in user has their own list and directory, so accounts on one device never see
// each other's photos. Signing out keeps them.
const PHOTOS_DIR = 'plant-photos';
export const photosStorageKey = (userId: string) => `homestead.plant-photos.v2.${userId}`;
/** The user id names a directory, so anything that could leave it is refused. */
function assertUser(userId: string) {
  if (!/^[\w-]+$/.test(userId)) throw new Error('Invalid user id');
}

/** What is saved. `file` is relative to the documents directory, whose absolute path can change
 * between app updates on iOS, so the absolute uri is never stored. */
interface PhotoRecord {
  id: string;
  plantId: string;
  file: string;
  addedAt: string;
  takenAt: string | null;
}

export interface PlantPhoto {
  id: string;
  plantId: string;
  uri: string;
  addedAt: string;
  takenAt: string | null;
}

export type PickedAsset = Pick<ImagePickerAsset, 'uri' | 'exif'>;

export interface AddPhotosResult {
  added: PlantPhoto[];
  /** Assets that could not be copied. The others were still added. */
  failed: number;
}

const isString = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

function isRecord(v: unknown): v is PhotoRecord {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    isString(r.id) &&
    isString(r.plantId) &&
    isString(r.file) &&
    !r.file.includes('..') &&
    isString(r.addedAt) &&
    (r.takenAt === null || isString(r.takenAt))
  );
}

/** Corrupt or unreadable storage counts as no photos. */
async function readRecords(userId: string): Promise<PhotoRecord[]> {
  try {
    const parsed: unknown = JSON.parse(
      (await AsyncStorage.getItem(photosStorageKey(userId))) ?? '[]',
    );
    return Array.isArray(parsed) ? parsed.filter(isRecord) : [];
  } catch {
    return [];
  }
}

const writeRecords = (userId: string, records: PhotoRecord[]) =>
  AsyncStorage.setItem(photosStorageKey(userId), JSON.stringify(records));

// Every change reads, edits and writes the whole list, so changes run one at a time.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

const fileOf = (userId: string, r: PhotoRecord) =>
  new File(Paths.document, PHOTOS_DIR, userId, ...r.file.split('/'));

function fileExists(userId: string, r: PhotoRecord): boolean {
  try {
    return fileOf(userId, r).exists;
  } catch {
    return true; // Could not tell. Keep the record rather than lose it.
  }
}

const toPhoto = (userId: string, r: PhotoRecord): PlantPhoto => ({
  id: r.id,
  plantId: r.plantId,
  uri: fileOf(userId, r).uri,
  addedAt: r.addedAt,
  takenAt: r.takenAt,
});

/** EXIF dates are local time without a zone: "2026:04:14 10:30:00". */
export function exifTakenAt(exif: PickedAsset['exif']): string | null {
  const raw: unknown = exif?.DateTimeOriginal ?? exif?.DateTimeDigitized ?? exif?.DateTime;
  const m =
    typeof raw === 'string' ? /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(raw) : null;
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number);
  const date = new Date(y, mo - 1, d, h, mi, s);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Newest first, by the day the photo was taken, or added when that is unknown. */
const sortKey = (p: { takenAt: string | null; addedAt: string }) =>
  Date.parse(p.takenAt ?? p.addedAt) || 0;

/** The user's photos of a plant, newest first. Records whose file is gone are removed on the way. */
export function listPhotos(userId: string, plantId: string): Promise<PlantPhoto[]> {
  return serial(async () => {
    assertUser(userId);
    const all = await readRecords(userId);
    const kept = all.filter((r) => fileExists(userId, r));
    if (kept.length !== all.length) {
      await writeRecords(userId, kept).catch(() => undefined); // Pruning again next time is harmless.
    }
    return kept
      .filter((r) => r.plantId === plantId)
      .map((r) => toPhoto(userId, r))
      .sort((a, b) => sortKey(b) - sortKey(a));
  });
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Copies each picked image into permanent storage. One that fails is skipped and counted. */
export function addPhotos(
  userId: string,
  plantId: string,
  assets: PickedAsset[],
): Promise<AddPhotosResult> {
  return serial(async () => {
    assertUser(userId);
    const dir = new Directory(Paths.document, PHOTOS_DIR, userId, plantId);
    dir.create({ intermediates: true, idempotent: true });
    const fresh: PhotoRecord[] = [];
    let failed = 0;
    for (const asset of assets) {
      const id = newId();
      const ext = /\.([a-z0-9]{1,5})(?:\?.*)?$/i.exec(asset.uri)?.[1]?.toLowerCase() ?? 'jpg';
      const target = new File(dir, `${id}.${ext}`);
      try {
        await new File(asset.uri).copy(target);
        fresh.push({
          id,
          plantId,
          file: `${plantId}/${id}.${ext}`,
          addedAt: new Date().toISOString(),
          takenAt: exifTakenAt(asset.exif),
        });
      } catch {
        failed += 1;
        try {
          if (target.exists) target.delete();
        } catch {
          // A partial file nobody points at. Nothing more to do.
        }
      }
    }
    if (fresh.length > 0) {
      try {
        await writeRecords(userId, [...(await readRecords(userId)), ...fresh]);
      } catch (e) {
        for (const r of fresh) {
          try {
            removeFile(userId, r);
          } catch {
            // Best effort: the records were never saved, so nothing points at the file.
          }
        }
        throw e;
      }
    }
    return { added: fresh.map((r) => toPhoto(userId, r)), failed };
  });
}

/** Deletes the file. One that is already missing is fine; any other failure throws. */
function removeFile(userId: string, r: PhotoRecord) {
  const f = fileOf(userId, r);
  if (f.exists) f.delete();
}

/** Deletes the file, then the record. If the file cannot be deleted the record stays, so it can be retried. */
export function removePhoto(userId: string, id: string): Promise<void> {
  return serial(async () => {
    assertUser(userId);
    const all = await readRecords(userId);
    const target = all.find((r) => r.id === id);
    if (!target) return;
    removeFile(userId, target);
    await writeRecords(
      userId,
      all.filter((r) => r.id !== id),
    );
  });
}
