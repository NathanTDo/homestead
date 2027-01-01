import * as ImagePicker from 'expo-image-picker';
import { pickPhotos } from '../../src/features/photos/picker';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
}));
const launch = ImagePicker.launchImageLibraryAsync as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('pickPhotos', () => {
  it('asks for several images and needs no library permission', async () => {
    launch.mockResolvedValue({ canceled: true, assets: null });
    await pickPhotos();
    expect(launch).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 10,
        exif: true,
      }),
    );
    expect(ImagePicker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
  });

  it('returns one picked image', async () => {
    launch.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.jpg' }] });
    expect(await pickPhotos()).toEqual({ status: 'picked', assets: [{ uri: 'file:///a.jpg' }] });
  });

  it('returns several picked images, also when access is limited to some photos', async () => {
    const assets = [{ uri: 'file:///a.jpg' }, { uri: 'file:///b.jpg' }];
    launch.mockResolvedValue({ canceled: false, assets });
    expect(await pickPhotos()).toEqual({ status: 'picked', assets });
  });

  it('does nothing when cancelled', async () => {
    launch.mockResolvedValue({ canceled: true, assets: null });
    expect(await pickPhotos()).toEqual({ status: 'cancelled' });
  });

  it('reports denied access', async () => {
    launch.mockRejectedValue(new Error('Permission denied'));
    expect(await pickPhotos()).toEqual({ status: 'denied' });
  });

  it('reports an unavailable picker or an empty result', async () => {
    launch.mockRejectedValue(new Error('boom'));
    expect(await pickPhotos()).toEqual({ status: 'unavailable' });
    launch.mockResolvedValue({ canceled: false, assets: [] });
    expect(await pickPhotos()).toEqual({ status: 'unavailable' });
  });
});
