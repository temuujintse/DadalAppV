import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-codes';
import type { PrismaTx } from '../database/prisma.service';
import { XpLedgerService } from './xp-ledger.service';

/** Minimal transaction double that records the order of calls. */
function fakeTx(wallet: { lifetimeXP: number; balanceXP: number; level: number }) {
  const calls: string[] = [];
  const tx = {
    $queryRaw: jest.fn((strings: TemplateStringsArray) => {
      calls.push(strings.join('?').includes('FOR UPDATE') ? 'lock' : 'raw');
      return Promise.resolve([]);
    }),
    userGamification: {
      createMany: jest.fn(() => {
        calls.push('ensure');
        return Promise.resolve({ count: 0 });
      }),
      findUniqueOrThrow: jest.fn(() => {
        calls.push('read');
        return Promise.resolve({ userId: 'u1', ...wallet });
      }),
      update: jest.fn(
        ({
          data,
        }: {
          data: {
            lifetimeXP: { increment: number };
            balanceXP: { increment: number };
            level: number;
          };
        }) => {
          calls.push('update');
          return Promise.resolve({
            userId: 'u1',
            lifetimeXP: wallet.lifetimeXP + data.lifetimeXP.increment,
            balanceXP: wallet.balanceXP + data.balanceXP.increment,
            level: data.level,
          });
        },
      ),
    },
    xPTransaction: {
      createMany: jest.fn(() => {
        calls.push('insert');
        return Promise.resolve({ count: 1 });
      }),
    },
  };
  return { tx: tx as unknown as PrismaTx, calls, raw: tx };
}

const entry = (kind: 'EARN' | 'SPEND' | 'REVERSAL', amount: number) => ({
  kind,
  amount,
  sourceType: 'REWARD_REDEMPTION' as const,
  idempotencyKey: `k-${kind}-${amount}`,
});

describe('XpLedgerService.postPersonal', () => {
  const ledger = new XpLedgerService();

  // Regression: the balance used to be read without a row lock, so two parents approving two
  // requests of the same child at the same time could both pass the check → negative balance.
  it('locks the wallet row before reading the balance', async () => {
    const { tx, calls } = fakeTx({ lifetimeXP: 100, balanceXP: 100, level: 2 });
    await ledger.postPersonal(tx, '00000000-0000-4000-8000-000000000001', entry('SPEND', -80));
    expect(calls).toEqual(['ensure', 'lock', 'read', 'insert', 'update']);
  });

  it('rejects a spend larger than the locked balance with INSUFFICIENT_XP and writes nothing', async () => {
    const { tx, raw } = fakeTx({ lifetimeXP: 100, balanceXP: 50, level: 2 });
    const err = await ledger
      .postPersonal(tx, '00000000-0000-4000-8000-000000000001', entry('SPEND', -80))
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppException);
    expect((err as AppException).code).toBe(ErrorCode.INSUFFICIENT_XP);
    expect((err as AppException).details).toEqual({ available: 50, required: 80 });
    expect(raw.xPTransaction.createMany).not.toHaveBeenCalled();
    expect(raw.userGamification.update).not.toHaveBeenCalled();
  });

  it('keeps XP_ALREADY_SPENT for a reversal of XP that was already spent', async () => {
    const { tx } = fakeTx({ lifetimeXP: 100, balanceXP: 5, level: 2 });
    const err = await ledger
      .postPersonal(tx, '00000000-0000-4000-8000-000000000001', entry('REVERSAL', -10))
      .catch((e: unknown) => e);
    expect((err as AppException).code).toBe(ErrorCode.XP_ALREADY_SPENT);
  });

  it('derives the level from the locked lifetime total', async () => {
    const { tx, raw } = fakeTx({ lifetimeXP: 0, balanceXP: 0, level: 1 });
    const res = await ledger.postPersonal(
      tx,
      '00000000-0000-4000-8000-000000000001',
      entry('EARN', 10_000),
    );
    const sent = raw.userGamification.update.mock.calls[0][0] as { data: { level: number } };
    expect(sent.data.level).toBeGreaterThan(1);
    expect(res?.leveledUp).toBe(true);
  });
});
