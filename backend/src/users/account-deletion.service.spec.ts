import { AppException } from '../common/errors/app.exception';
import {
  AccountDeletionService,
  DEFAULT_PET_NAME,
  DELETED_HABIT_TITLE,
  DELETED_PASSWORD_HASH,
  DELETED_USER_DISPLAY_NAME,
  deletedEmail,
} from './account-deletion.service';

const USER_ID = '11111111-1111-4111-8111-111111111111';

/** Every model delegate the deletion touches, recorded in call order. */
function fakeTx(habits: { id: string; completions: number }[] = []) {
  const calls: string[] = [];
  const delegate = (name: string) =>
    new Proxy({} as Record<string, jest.Mock>, {
      get: (fns, method: string) =>
        (fns[method] ??= jest.fn((args: unknown) => {
          calls.push(`${name}.${method}`);
          if (name === 'habit' && method === 'findMany') {
            return Promise.resolve(
              habits.map((h) => ({ id: h.id, _count: { completions: h.completions } })),
            );
          }
          return Promise.resolve({ count: 1, args });
        })),
    });
  const models: Record<string, Record<string, jest.Mock>> = {};
  const tx = new Proxy(models, {
    get: (cache, model: string) => (cache[model] ??= delegate(model)),
  });
  return { tx, calls };
}

function setup(
  opts: {
    valid?: boolean;
    user?: boolean;
    leave?: () => Promise<unknown>;
    habits?: { id: string; completions: number }[];
  } = {},
) {
  const { tx, calls } = fakeTx(opts.habits);
  const prisma = {
    user: {
      findFirst: jest.fn().mockResolvedValue(opts.user === false ? null : { passwordHash: 'h' }),
    },
    $transaction: jest.fn((fn: (t: unknown) => Promise<unknown>) => fn(tx)),
  };
  const passwords = { verify: jest.fn().mockResolvedValue(opts.valid ?? true) };
  const families = {
    leaveForAccountDeletion: jest.fn(opts.leave ?? (() => Promise.resolve(null))),
  };
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  const service = new AccountDeletionService(
    prisma as never,
    passwords as never,
    families as never,
    audit as never,
  );
  return { service, prisma, passwords, families, audit, tx, calls };
}

describe('AccountDeletionService', () => {
  it('builds a unique, non-routable e-mail', () => {
    expect(deletedEmail(USER_ID)).toBe(`deleted+${USER_ID}@invalid`);
  });

  it('rejects a wrong password with INVALID_PASSWORD and changes nothing', async () => {
    const { service, prisma, families } = setup({ valid: false });
    const err = await service.deleteAccount(USER_ID, 'wrong').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppException);
    expect((err as AppException).getStatus()).toBe(401);
    expect((err as AppException).getResponse()).toMatchObject({ code: 'INVALID_PASSWORD' });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(families.leaveForAccountDeletion).not.toHaveBeenCalled();
  });

  it('still verifies a hash when the user is already gone (same timing, same error)', async () => {
    const { service, passwords } = setup({ user: false, valid: false });
    await expect(service.deleteAccount(USER_ID, 'x')).rejects.toBeInstanceOf(AppException);
    expect(passwords.verify).toHaveBeenCalledWith(undefined, 'x');
  });

  it('leaves the family first and aborts when the owner must transfer', async () => {
    const conflict = new Error('OWNER_MUST_TRANSFER');
    const { service, calls, audit } = setup({ leave: () => Promise.reject(conflict) });
    await expect(service.deleteAccount(USER_ID, 'ok')).rejects.toBe(conflict);
    expect(calls).toEqual([]);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('revokes sessions, deletes personal data and anonymises the user in one transaction', async () => {
    const { service, prisma, tx, calls, audit, families } = setup({
      leave: () => Promise.resolve({ familyDissolved: true }),
    });
    await service.deleteAccount(USER_ID, 'ok', '1.2.3.4');

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(families.leaveForAccountDeletion).toHaveBeenCalledWith(tx, USER_ID);
    expect(calls).toEqual(
      expect.arrayContaining([
        'authSession.updateMany',
        'pushToken.deleteMany',
        'passwordReset.deleteMany',
        'familyInvite.updateMany',
        'userPhoto.deleteMany',
        'aIConversation.deleteMany',
        'aIRecommendation.deleteMany',
        'aIPlan.deleteMany',
        'aIInsight.deleteMany',
        'aIPetInteraction.deleteMany',
        'aIUsageLog.deleteMany',
        'aIUserPreference.deleteMany',
        'notification.deleteMany',
        'syncOperation.deleteMany',
        'userProfile.updateMany',
        'user.update',
      ]),
    );
    // The append-only ledger and completions are never deleted.
    expect(calls.some((c) => c.startsWith('xPTransaction.'))).toBe(false);
    expect(calls).not.toContain('habitCompletion.deleteMany');
    // The user row is anonymised last.
    expect(calls[calls.length - 1]).toBe('user.update');

    const userUpdate = tx.user.update;
    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: USER_ID },
      data: expect.objectContaining({
        email: deletedEmail(USER_ID),
        passwordHash: DELETED_PASSWORD_HASH,
        status: 'DISABLED',
        deletedAt: expect.any(Date),
      }),
    });
    const profileUpdate = tx.userProfile.updateMany;
    expect(profileUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          displayName: DELETED_USER_DISPLAY_NAME,
          photoUpdatedAt: null,
        }),
      }),
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'USER_DELETED',
        entityId: USER_ID,
        metadata: { familyDissolved: true },
      }),
      tx,
    );
  });

  describe('free text', () => {
    it('clears completion and redemption notes (not decisionNote) and resets the pet name', async () => {
      const { service, tx } = setup();
      await service.deleteAccount(USER_ID, 'ok');

      expect(tx.habitCompletion.updateMany).toHaveBeenCalledWith({
        where: { completedById: USER_ID, note: { not: null } },
        data: { note: null },
      });
      expect(tx.rewardRedemption.updateMany).toHaveBeenCalledWith({
        where: { userId: USER_ID, note: { not: null } },
        data: { note: null },
      });
      const redemptionData = (tx.rewardRedemption.updateMany.mock.calls[0][0] as { data: object })
        .data;
      expect(redemptionData).not.toHaveProperty('decisionNote');
      expect(tx.userPet.updateMany).toHaveBeenCalledWith({
        where: { userId: USER_ID },
        data: { name: DEFAULT_PET_NAME },
      });
    });

    it('only looks at PERSONAL habits the user created', async () => {
      const { service, tx } = setup();
      await service.deleteAccount(USER_ID, 'ok');
      expect(tx.habit.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { creatorId: USER_ID, type: 'PERSONAL' } }),
      );
      // Nothing to delete or blank.
      expect(tx.habit.deleteMany).not.toHaveBeenCalled();
      expect(tx.habit.updateMany).not.toHaveBeenCalled();
    });

    it('hard-deletes personal habits without completions and blanks the ones with history', async () => {
      const { service, tx, calls } = setup({
        habits: [
          { id: 'h-empty', completions: 0 },
          { id: 'h-history', completions: 3 },
        ],
      });
      await service.deleteAccount(USER_ID, 'ok');

      expect(tx.habit.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['h-empty'] } } });
      expect(tx.habit.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['h-history'] } },
        data: {
          title: DELETED_HABIT_TITLE,
          description: null,
          reminderTime: null,
          status: 'ARCHIVED',
        },
      });
      expect(tx.habit.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['h-history'] }, deletedAt: null },
        data: { deletedAt: expect.any(Date) },
      });
      // Completions are never deleted, and the user row is still anonymised last.
      expect(calls).not.toContain('habitCompletion.deleteMany');
      expect(calls[calls.length - 1]).toBe('user.update');
    });
  });
});
