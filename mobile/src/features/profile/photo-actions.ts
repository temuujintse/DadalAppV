import * as Haptics from 'expo-haptics';
import { Alert, Linking } from 'react-native';
import { errorMessage } from '@/services/api/errors';
import { showNotice } from '@/store/notice.store';
import { useRemovePhoto, useUploadPhoto } from './api';
import { PhotoPermissionError, PhotoSource, pickProfilePhoto } from './pick-photo';

export const PHOTO_MESSAGES = {
  uploaded: 'Профайлын зураг шинэчлэгдлээ.',
  removed: 'Профайлын зураг устгагдлаа.',
  uploadFailed: 'Зураг хадгалж чадсангүй',
  removeFailed: 'Зураг устгаж чадсангүй',
  pickFailed: 'Зураг сонгож чадсангүй.',
  deniedTitle: 'Зөвшөөрөл хэрэгтэй',
  privacy: 'Зургийг зөвхөн та болон гэр бүлийн гишүүд харна.',
} as const;

export type PhotoPickOutcome = 'uploaded' | 'cancelled' | 'denied' | 'failed';

export interface PhotoPickDeps {
  pick: (source: PhotoSource) => Promise<string | null>;
  upload: (image: string) => Promise<unknown>;
  onUploaded: () => void;
  /** Permission denied: show the message with a way to the system settings. */
  onDenied: (message: string) => void;
  onError: (message: string) => void;
}

/**
 * The flow behind `usePhotoActions().pickFrom`: pick (camera / library) → upload.
 * Kept free of React so it can be unit-tested; the hook supplies the real deps.
 */
export async function pickAndUpload(
  source: PhotoSource,
  deps: PhotoPickDeps,
): Promise<PhotoPickOutcome> {
  let image: string | null;
  try {
    image = await deps.pick(source);
  } catch (err) {
    if (err instanceof PhotoPermissionError) {
      deps.onDenied(err.message);
      return 'denied';
    }
    deps.onError(err instanceof Error && err.message ? err.message : PHOTO_MESSAGES.pickFailed);
    return 'failed';
  }
  if (!image) return 'cancelled';
  try {
    await deps.upload(image);
  } catch (err) {
    deps.onError(`${PHOTO_MESSAGES.uploadFailed}: ${errorMessage(err)}`);
    return 'failed';
  }
  deps.onUploaded();
  return 'uploaded';
}

function alertDenied(message: string) {
  Alert.alert(PHOTO_MESSAGES.deniedTitle, message, [
    { text: 'Болих', style: 'cancel' },
    { text: 'Тохиргоо нээх', onPress: () => void Linking.openSettings() },
  ]);
}

function success(text: string) {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  showNotice(text);
}

/**
 * Profile photo actions shared by the Profile tab and /profile-edit: a source choice
 * (Камер / Зургийн сан), upload, confirmed removal, and Mongolian notices for every outcome.
 */
export function usePhotoActions(hasPhoto: boolean) {
  const upload = useUploadPhoto();
  const removePhoto = useRemovePhoto();

  const pickFrom = (source: PhotoSource) =>
    pickAndUpload(source, {
      pick: pickProfilePhoto,
      upload: (image) => upload.mutateAsync(image),
      onUploaded: () => success(PHOTO_MESSAGES.uploaded),
      onDenied: alertDenied,
      onError: (message) => showNotice(message, 'warning'),
    });

  const remove = () =>
    removePhoto.mutate(undefined, {
      onSuccess: () => success(PHOTO_MESSAGES.removed),
      onError: (err) =>
        showNotice(`${PHOTO_MESSAGES.removeFailed}: ${errorMessage(err)}`, 'warning'),
    });

  /** Asks before deleting: the preset avatar is shown instead. */
  const confirmRemove = () =>
    Alert.alert('Зургаа устгах уу?', 'Зургийн оронд таны аватар харагдана.', [
      { text: 'Болих', style: 'cancel' },
      { text: 'Устгах', style: 'destructive', onPress: remove },
    ]);

  /** Source choice; `withRemove` also offers deletion (Profile tab, where there is no separate button). */
  const choose = ({ withRemove = false }: { withRemove?: boolean } = {}) =>
    Alert.alert(hasPhoto ? 'Зураг солих' : 'Зураг нэмэх', PHOTO_MESSAGES.privacy, [
      { text: 'Камер', onPress: () => void pickFrom('camera') },
      { text: 'Зургийн сан', onPress: () => void pickFrom('library') },
      ...(withRemove && hasPhoto
        ? [{ text: 'Зураг устгах', style: 'destructive' as const, onPress: confirmRemove }]
        : []),
      { text: 'Болих', style: 'cancel' as const },
    ]);

  return {
    choose,
    pickFrom,
    confirmRemove,
    uploading: upload.isPending,
    removing: removePhoto.isPending,
    busy: upload.isPending || removePhoto.isPending,
  };
}
