# Design: Phase 17 — Plant Photos

## Storage (`src/features/photos/store.ts`)

- Metadata: one AsyncStorage list per signed-in user, key `homestead.plant-photos.v2.<userId>`, records `{ id, plantId, file, addedAt, takenAt }`. Records are validated when read. Corrupt storage counts as no photos.
- Files: copied with the `expo-file-system` object API (`File`, `Directory`, `Paths.document`) to `plant-photos/<userId>/<plantId>/<id>.<ext>`. The record keeps the path relative to the documents directory, because the absolute path can change when iOS updates the app. The picker's temporary uri is never stored.
- Scoping: `listPhotos`, `addPhotos` and `removePhoto` take the user id as their first argument (the store stays pure). `usePlantPhotos` reads it from `useAuth`. A second account on the same device sees none of the first account's photos. Signing out deletes nothing, so the first user finds their photos again. The user id names a directory, so anything outside `[\w-]` is refused. Data saved under the old unscoped key (`v1`) from before this change is not migrated and is not read.
- Every change runs one at a time (`serial`), because each one rewrites the whole list.
- `listPhotos` drops records whose file is missing and saves the pruned list. `removePhoto` deletes the file, then the record. A missing file is fine. Any other delete failure throws and keeps the record, so the delete can be retried (the viewer tells the user).
- Order: newest first by `takenAt ?? addedAt`.

## Picker (`picker.ts`)

`launchImageLibraryAsync` with images, multiple selection, a limit of 10 and `exif`. It is the system picker, so no permission call is made. Results: `picked`, `cancelled`, `denied` (the platform threw a permission error) or `unavailable`.

## UI

- `usePlantPhotos(plantId)` wraps `useAsyncData` and adds `add`, `remove` and `refresh`. A removed photo disappears at once. The plant details progress tab calls `refresh` when the screen regains focus (not on the first focus), so the gallery row count is current after adding or deleting photos.
- `PhotoThumb`, `PhotoViewer` (`src/components/photos`). The viewer is a `Modal` with a paging `FlatList` (`windowSize` 3), so only neighbouring full-size images are mounted, and the Android back button closes it.
- Thumbnails (known limitation): `PhotoThumb` loads the original file at a fixed size with `resizeMode="cover"` and `resizeMethod="resize"` (Android only). `expo-image-picker` cannot return a reduced copy (`quality` only changes JPEG compression, not pixel size), and `expo-image` and `expo-image-manipulator` are not installed, so no real thumbnails are made and iOS decodes each original. The grid limits the cost by windowing (`initialNumToRender` 18, `maxToRenderPerBatch` 18, `windowSize` 5, `removeClippedSubviews`), so only nearby cells are mounted. A very large library on a low-memory phone may still use a lot of memory. Fix later by generating a thumbnail on import (needs `expo-image-manipulator`) or using `expo-image`.
- `app/(tabs)/plant/[slug]/photos.tsx` is the gallery. It shows the back header in its loading and error states too. `PlantDetailsHeader` gets `hideShare`. `CropProgress` gets `photoCount` and `onOpenPhotos` for its last row.

## Privacy

`tests/photos/privacy.test.ts` fails if these sources import Supabase, repositories or services. No database migration.
