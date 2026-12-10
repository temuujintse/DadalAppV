import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-codes';
import type { AuditService } from '../common/audit/audit.service';
import type { PrismaService } from '../database/prisma.service';
import type { FamilyAccessService } from '../families/family-access.service';
import type { XpLedgerService } from '../gamification/xp-ledger.service';
import type { NotificationsService } from '../notifications/notifications.service';
import { RewardsService } from './rewards.service';

const USER = '00000000-0000-4000-8000-000000000001';
const KEY = '00000000-0000-4000-8000-0000000000aa';

function service(existing: { rewardId: string } | null) {
  const stored = existing && {
    id: 'r1',
    rewardId: existing.rewardId,
    userId: USER,
    xpCost: 50,
    status: 'PENDING',
    note: null,
    decisionNote: null,
    createdAt: new Date(),
    decidedAt: null,
    redeemedAt: null,
    reward: { id: existing.rewardId, title: 'Кино', icon: 'gift' },
    user: { id: USER, profile: null },
    decidedBy: null,
  };
  const prisma = {
    rewardRedemption: { findUnique: jest.fn().mockResolvedValue(stored) },
    familyMember: { count: jest.fn().mockResolvedValue(2) },
    $transaction: jest.fn(),
  };
  const access = {
    requireMembership: jest.fn().mockResolvedValue({ id: 'm1', familyId: 'f1', role: 'CHILD' }),
  };
  const svc = new RewardsService(
    prisma as unknown as PrismaService,
    access as unknown as FamilyAccessService,
    {} as XpLedgerService,
    {} as AuditService,
    {} as NotificationsService,
  );
  return { svc, prisma };
}

describe('RewardsService.redeem idempotency', () => {
  it('returns the stored request when the same key is retried for the same reward', async () => {
    const { svc, prisma } = service({ rewardId: 'reward-a' });
    const res = await svc.redeem(USER, 'reward-a', KEY);
    expect(res.id).toBe('r1');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  // Regression: a key reused for a different reward silently answered with the other request.
  it('rejects a key that was already used for another reward', async () => {
    const { svc, prisma } = service({ rewardId: 'reward-a' });
    const err = await svc.redeem(USER, 'reward-b', KEY).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppException);
    expect((err as AppException).code).toBe(ErrorCode.IDEMPOTENCY_KEY_REUSED);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
