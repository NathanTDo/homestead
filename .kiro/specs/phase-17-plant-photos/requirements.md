# Requirements: Phase 17 — Plant Photos

Users can keep photos of a plant in their garden and look at them on a gallery screen.

## REQ-001: Local Only

Photos shall stay on the device. They shall not be uploaded to, or referenced in, Supabase or any other service. Photos are lost when the app is uninstalled and are not backed up by the app. The gallery says so.

## REQ-002: Keyed by Plant

Photos belong to a plant (`plant_id`), not to a crop. They survive archiving a crop and adding the plant again.

## REQ-003: Adding

The user shall add several photos at once (up to 10 per pick) from the system photo picker. Cancelling does nothing. If an image cannot be copied, the others are still added and the user is told how many failed. No photo library permission is requested: the system picker hands the app only the images the user chooses. If the platform still reports a permission failure, the user gets a message with a button to open Settings.

## REQ-004: Gallery

The gallery shall show the photos in a grid of three columns, newest first by the date taken (from the photo's EXIF data), or the date added when that is unknown. It has loading, error and empty states, and an "Add photos" action. A photo that cannot be read shows a placeholder.

## REQ-005: Viewer

Tapping a photo shall open it full screen. The user swipes between photos, sees "n of total", can close it, and can delete the photo after a confirmation. Deleting removes the file and its record, then shows a neighbouring photo, or closes when none are left.

## REQ-006: Progress Row

The plant's progress tab shall end with a "Photo Gallery" row showing the photo count, which opens the gallery.
