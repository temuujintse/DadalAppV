import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PHOTO_MESSAGES, PhotoPickDeps, pickAndUpload } from '@/features/profile/photo-actions';
import { PhotoPermissionError, PhotoSource } from '@/features/profile/pick-photo';
import { ApiError } from '@/services/api/errors';

jest.mock('@/features/profile/api', () => ({
  useUploadPhoto: jest.fn(),
  useRemovePhoto: jest.fn(),
}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-image-picker', () => ({}));

function makeDeps(pick: PhotoPickDeps['pick'], upload: PhotoPickDeps['upload'] = async () => ({})) {
  return {
    pick: jest.fn(pick),
    upload: jest.fn(upload),
    onUploaded: jest.fn(),
    onDenied: jest.fn(),
    onError: jest.fn(),
  };
}

describe('pickAndUpload (usePhotoActions flow)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uploads the picked photo and reports success', async () => {
    const deps = makeDeps(async () => 'BASE64');
    await expect(pickAndUpload('library', deps)).resolves.toBe('uploaded');
    expect(deps.pick).toHaveBeenCalledWith('library');
    expect(deps.upload).toHaveBeenCalledWith('BASE64');
    expect(deps.onUploaded).toHaveBeenCalledTimes(1);
    expect(deps.onError).not.toHaveBeenCalled();
  });

  it('does nothing when the picker is cancelled', async () => {
    const deps = makeDeps(async () => null);
    await expect(pickAndUpload('camera', deps)).resolves.toBe('cancelled');
    expect(deps.upload).not.toHaveBeenCalled();
    expect(deps.onUploaded).not.toHaveBeenCalled();
    expect(deps.onDenied).not.toHaveBeenCalled();
    expect(deps.onError).not.toHaveBeenCalled();
  });

  it.each<PhotoSource>(['camera', 'library'])(
    'shows the permission message (with settings link) when %s access is denied',
    async (source) => {
      const deps = makeDeps(async () => {
        throw new PhotoPermissionError(source, 'Зөвшөөрөл өгөөгүй байна.');
      });
      await expect(pickAndUpload(source, deps)).resolves.toBe('denied');
      expect(deps.onDenied).toHaveBeenCalledWith('Зөвшөөрөл өгөөгүй байна.');
      expect(deps.upload).not.toHaveBeenCalled();
      expect(deps.onError).not.toHaveBeenCalled();
    },
  );

  it('reports an upload failure in Mongolian and does not claim success', async () => {
    const deps = makeDeps(
      async () => 'BASE64',
      async () => {
        throw new ApiError(0, 'NETWORK', 'Сүлжээний алдаа');
      },
    );
    await expect(pickAndUpload('library', deps)).resolves.toBe('failed');
    expect(deps.onUploaded).not.toHaveBeenCalled();
    expect(deps.onError).toHaveBeenCalledTimes(1);
    expect(String(deps.onError.mock.calls[0]?.[0])).toMatch(
      new RegExp(`^${PHOTO_MESSAGES.uploadFailed}`),
    );
  });

  it('reports a processing error from the picker', async () => {
    const deps = makeDeps(async () => {
      throw new Error('Зургийг боловсруулж чадсангүй.');
    });
    await expect(pickAndUpload('library', deps)).resolves.toBe('failed');
    expect(deps.onError).toHaveBeenCalledWith('Зургийг боловсруулж чадсангүй.');
    expect(deps.upload).not.toHaveBeenCalled();
  });
});
