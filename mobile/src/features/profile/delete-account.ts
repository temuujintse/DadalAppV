import { useMutation } from '@tanstack/react-query';
import { clearReminders } from '@/features/notifications/reminders';
import { api } from '@/services/api/client';
import { ApiError, errorMessage } from '@/services/api/errors';
import { isOnline } from '@/services/offline/connectivity';
import { purgeOfflineUser } from '@/services/offline/lifecycle';
import { useCelebrationStore } from '@/store/celebration.store';
import { showNotice } from '@/store/notice.store';
import { useSessionStore } from '@/store/session.store';

/**
 * Account deletion (Sprint 0): `DELETE /users/me` with password re-authentication.
 *   204 → the account is gone; wipe everything this user left on the device.
 *   401 INVALID_PASSWORD → wrong password.
 *   409 OWNER_MUST_TRANSFER → owner of a family with other members.
 * Deletion is never queued offline: it needs a live answer from the server.
 */
export type DeleteAccountFailure = 'offline' | 'invalidPassword' | 'ownerMustTransfer' | 'other';

export class DeleteAccountError extends Error {
  constructor(
    readonly reason: DeleteAccountFailure,
    message: string,
  ) {
    super(message);
    this.name = 'DeleteAccountError';
  }
}

export const DELETE_ACCOUNT_MESSAGES = {
  offline: 'Бүртгэл устгахад интернэт холболт шаардлагатай. Холболтоо шалгаад дахин оролдоно уу.',
  invalidPassword: 'Нууц үг буруу байна.',
  ownerMustTransfer:
    'Та гэр бүлийн эзэн байна. Бүртгэлээ устгахаас өмнө эзэмшлийг өөр гишүүнд шилжүүлнэ үү.',
  done: 'Таны бүртгэл устгагдлаа.',
} as const;

function classify(err: unknown): DeleteAccountError {
  if (err instanceof ApiError) {
    if (err.isNetwork) return new DeleteAccountError('offline', DELETE_ACCOUNT_MESSAGES.offline);
    if (err.status === 401 && err.code === 'INVALID_PASSWORD') {
      return new DeleteAccountError('invalidPassword', DELETE_ACCOUNT_MESSAGES.invalidPassword);
    }
    if (err.status === 409 && err.code === 'OWNER_MUST_TRANSFER') {
      return new DeleteAccountError('ownerMustTransfer', DELETE_ACCOUNT_MESSAGES.ownerMustTransfer);
    }
  }
  return new DeleteAccountError('other', errorMessage(err));
}

/**
 * Removes every trace of the deleted account from this device: tokens (SecureStore), the
 * in-memory query cache, the SQLite cache / outbox / sync issues, scheduled local reminders
 * and transient UI stores. Signing out flips the route guards, so the app lands on welcome.
 */
export async function wipeLocalAccount(userId: string | null): Promise<void> {
  await clearReminders();
  // Sign-out clears tokens + query cache and stops this user's cache persistence first, so no
  // late write can recreate rows after the purge below.
  await useSessionStore.getState().signOut();
  if (userId) await purgeOfflineUser(userId);
  useCelebrationStore.setState({ toast: null, queue: [] });
}

export async function deleteAccount(password: string): Promise<void> {
  if (!isOnline()) throw new DeleteAccountError('offline', DELETE_ACCOUNT_MESSAGES.offline);
  const userId = useSessionStore.getState().userId;
  try {
    await api.delete<void>('/users/me', { body: { password } });
  } catch (err) {
    throw classify(err);
  }
  await wipeLocalAccount(userId);
  showNotice(DELETE_ACCOUNT_MESSAGES.done);
}

export function useDeleteAccount() {
  return useMutation<void, DeleteAccountError, string>({ mutationFn: deleteAccount });
}
