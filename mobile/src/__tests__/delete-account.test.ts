import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { clearReminders } from '@/features/notifications/reminders';
import {
  DELETE_ACCOUNT_MESSAGES,
  DeleteAccountError,
  deleteAccount,
} from '@/features/profile/delete-account';
import { api } from '@/services/api/client';
import { ApiError } from '@/services/api/errors';
import { isOnline } from '@/services/offline/connectivity';
import { purgeOfflineUser } from '@/services/offline/lifecycle';
import { useCelebrationStore } from '@/store/celebration.store';
import { useNoticeStore } from '@/store/notice.store';
import { useSessionStore } from '@/store/session.store';

jest.mock('@/services/api/client', () => ({ api: { delete: jest.fn() } }));
jest.mock('@/services/offline/connectivity', () => ({ isOnline: jest.fn() }));
jest.mock('@/services/offline/lifecycle', () => ({ purgeOfflineUser: jest.fn() }));
jest.mock('@/features/notifications/reminders', () => ({ clearReminders: jest.fn() }));
jest.mock('@/features/pets/animation/pet-animation', () => ({ emitPetEvent: jest.fn() }));
jest.mock('@/store/session.store', () => {
  const { create } = jest.requireActual<typeof import('zustand')>('zustand');
  return {
    useSessionStore: create(() => ({
      status: 'signedIn',
      userId: 'user-1',
      tokens: null,
      signOut: jest.fn(),
    })),
  };
});

const mockDelete = jest.mocked(api.delete);
const mockOnline = jest.mocked(isOnline);
const mockPurge = jest.mocked(purgeOfflineUser);
const mockClearReminders = jest.mocked(clearReminders);
const signOut = jest.fn(async () => {
  useSessionStore.setState({ status: 'signedOut', userId: null });
});

async function failure(promise: Promise<unknown>): Promise<DeleteAccountError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(DeleteAccountError);
    return err as DeleteAccountError;
  }
  throw new Error('expected deleteAccount to fail');
}

function expectNothingCleared() {
  expect(signOut).not.toHaveBeenCalled();
  expect(mockPurge).not.toHaveBeenCalled();
  expect(mockClearReminders).not.toHaveBeenCalled();
}

describe('deleteAccount', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOnline.mockReturnValue(true);
    useSessionStore.setState({ status: 'signedIn', userId: 'user-1', signOut } as never);
    useCelebrationStore.setState({ toast: { id: 1, personalXP: 5, familyXP: 5, petXP: 0 } });
    useNoticeStore.setState({ notice: null });
  });

  it('on 204 sends the password and clears every piece of local data', async () => {
    mockDelete.mockResolvedValue(undefined);

    await deleteAccount('secret123');

    expect(mockDelete).toHaveBeenCalledWith('/users/me', { body: { password: 'secret123' } });
    expect(mockClearReminders).toHaveBeenCalled();
    // signOut clears SecureStore tokens + query cache; route guards then land on welcome.
    expect(signOut).toHaveBeenCalled();
    expect(useSessionStore.getState().status).toBe('signedOut');
    expect(mockPurge).toHaveBeenCalledWith('user-1');
    expect(signOut.mock.invocationCallOrder[0]).toBeLessThan(
      mockPurge.mock.invocationCallOrder[0],
    );
    expect(useCelebrationStore.getState().toast).toBeNull();
    expect(useNoticeStore.getState().notice?.text).toBe(DELETE_ACCOUNT_MESSAGES.done);
  });

  it('409 OWNER_MUST_TRANSFER keeps the session and asks to transfer ownership', async () => {
    mockDelete.mockRejectedValue(
      new ApiError(409, 'OWNER_MUST_TRANSFER', 'Эзэмшлээ эхлээд шилжүүлнэ үү.'),
    );

    const err = await failure(deleteAccount('secret123'));

    expect(err.reason).toBe('ownerMustTransfer');
    expect(err.message).toBe(DELETE_ACCOUNT_MESSAGES.ownerMustTransfer);
    expectNothingCleared();
  });

  it('401 INVALID_PASSWORD reports a wrong password and keeps local data', async () => {
    mockDelete.mockRejectedValue(new ApiError(401, 'INVALID_PASSWORD', 'Нууц үг буруу.'));

    const err = await failure(deleteAccount('wrong'));

    expect(err.reason).toBe('invalidPassword');
    expect(err.message).toBe(DELETE_ACCOUNT_MESSAGES.invalidPassword);
    expectNothingCleared();
  });

  it('offline: does not call the API and says internet is needed', async () => {
    mockOnline.mockReturnValue(false);

    const err = await failure(deleteAccount('secret123'));

    expect(err.reason).toBe('offline');
    expect(err.message).toBe(DELETE_ACCOUNT_MESSAGES.offline);
    expect(mockDelete).not.toHaveBeenCalled();
    expectNothingCleared();
  });

  it('network failure mid-request is treated as offline', async () => {
    mockDelete.mockRejectedValue(ApiError.client('NETWORK_ERROR'));

    const err = await failure(deleteAccount('secret123'));

    expect(err.reason).toBe('offline');
    expectNothingCleared();
  });

  it('other errors surface the server message', async () => {
    mockDelete.mockRejectedValue(ApiError.client('TIMEOUT'));
    await expect(deleteAccount('x')).rejects.toMatchObject({ reason: 'offline' });

    mockDelete.mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'boom'));
    const err = await failure(deleteAccount('x'));
    expect(err.reason).toBe('other');
    expect(err.message).toBe('boom');
    expectNothingCleared();
  });
});
