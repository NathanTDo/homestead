import * as ImagePicker from 'expo-image-picker';
import type { PickedAsset } from './store';

export const PHOTO_SELECTION_LIMIT = 10;

export type PickResult =
  | { status: 'picked'; assets: PickedAsset[] }
  | { status: 'cancelled' }
  | { status: 'denied' }
  | { status: 'unavailable' };

/**
 * Opens the system photo picker. The picker shows only what the user chooses and hands the app
 * those images, so no photo library permission is requested (it would only add a prompt).
 * A permission failure from the platform is still reported as `denied`.
 */
export async function pickPhotos(): Promise<PickResult> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: PHOTO_SELECTION_LIMIT,
      exif: true,
      quality: 1,
    });
    if (result.canceled) return { status: 'cancelled' };
    return result.assets?.length
      ? { status: 'picked', assets: result.assets }
      : { status: 'unavailable' };
  } catch (e) {
    return /permission|denied|authori[sz]/i.test(String(e))
      ? { status: 'denied' }
      : { status: 'unavailable' };
  }
}

export const DENIED_MESSAGE =
  'Homestead cannot open your photos. Allow photo access in Settings, then try again.';
export const UNAVAILABLE_MESSAGE = 'Could not open your photos. Try again.';
