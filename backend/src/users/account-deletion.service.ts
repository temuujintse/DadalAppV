import { Injectable } from '@nestjs/common';
import { AuditAction, AuditService } from '../common/audit/audit.service';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-codes';
import { PasswordService } from '../auth/password.service';
import { PrismaService, PrismaTx } from '../database/prisma.service';
import { FamiliesService } from '../families/families.service';
import { Prisma } from '../generated/prisma/client';

export const DELETED_USER_DISPLAY_NAME = 'Устгагдсан хэрэглэгч';
export const DELETED_USER_AVATAR_KEY = 'fox';
/** Not a valid argon2 hash → `PasswordService.verify` always returns false for it. */
export const DELETED_PASSWORD_HASH = '!deleted';
/** Title left on a PERSONAL habit that must stay (it has completions) after its text is erased. */
export const DELETED_HABIT_TITLE = 'Устгагдсан дадал';
/**
 * Pet name after deletion. All species share the schema default (`UserPet.name @default`);
 * keep in sync with prisma/schema.prisma.
 */
export const DEFAULT_PET_NAME = 'Бамбаа';

/** Unique, non-routable address (RFC 6761 `.invalid`), so the real e-mail can register again. */
export function deletedEmail(userId: string): string {
  return `deleted+${userId}@invalid`;
}

/**
 * Account deletion (App Store 5.1.1(v)). The User row is kept and anonymised, never hard-deleted:
 * history tables (completions, append-only XP ledger, audit log) reference it with
 * `onDelete: Restrict`. Personal data with no history value is deleted, free text that sits on
 * history rows (notes, personal habit titles, pet name) is blanked; everything runs in one
 * serializable transaction so a failure (e.g. OWNER_MUST_TRANSFER) changes nothing.
 */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly families: FamiliesService,
    private readonly audit: AuditService,
  ) {}

  async deleteAccount(userId: string, password: string, ip?: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { passwordHash: true },
    });
    // Re-authentication. Verify outside the transaction (argon2 is slow) and always run it.
    const valid = await this.passwords.verify(user?.passwordHash, password);
    if (!user || !valid) {
      throw AppException.unauthorized(ErrorCode.INVALID_PASSWORD, 'Нууц үг буруу байна.');
    }

    await this.prisma.$transaction(
      async (tx) => {
        // Same rules as leaving: OWNER with other members → 409, alone → family soft-deleted.
        const left = await this.families.leaveForAccountDeletion(tx, userId);
        await this.erasePersonalData(tx, userId);
        await this.audit.record(
          {
            action: AuditAction.USER_DELETED,
            entityType: 'User',
            entityId: userId,
            actorId: userId,
            metadata: { familyDissolved: left?.familyDissolved ?? false },
            ip,
          },
          tx,
        );
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private async erasePersonalData(tx: PrismaTx, userId: string): Promise<void> {
    const now = new Date();

    // Sessions & devices
    await tx.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now, revokeReason: 'ACCOUNT_DELETED' },
    });
    await tx.pushToken.deleteMany({ where: { userId } });
    await tx.passwordReset.deleteMany({ where: { userId } });

    // Invites this user created stop working (FK is Restrict, rows stay).
    await tx.familyInvite.updateMany({
      where: { createdById: userId, revokedAt: null },
      data: { revokedAt: now },
    });

    // Profile photo
    await tx.userPhoto.deleteMany({ where: { userId } });

    // AI data (messages cascade from conversations, items from plans, feedback from recommendations)
    await tx.aIConversation.deleteMany({ where: { userId } });
    await tx.aIRecommendation.deleteMany({ where: { userId } });
    await tx.aIPlan.deleteMany({ where: { userId } });
    await tx.aIInsight.deleteMany({ where: { userId } });
    await tx.aIPetInteraction.deleteMany({ where: { userId } });
    await tx.aIUsageLog.deleteMany({ where: { userId } });
    await tx.aIUserPreference.deleteMany({ where: { userId } });

    // Inbox and offline-sync payloads
    await tx.notification.deleteMany({ where: { userId } });
    await tx.syncOperation.deleteMany({ where: { userId } });

    // Free-text notes on completions; the completion rows themselves stay (history).
    await tx.habitCompletion.updateMany({
      where: { completedById: userId, note: { not: null } },
      data: { note: null },
    });

    await this.erasePersonalHabits(tx, userId, now);

    // The requester's own note on redemptions. `decisionNote` was written by a parent and stays.
    await tx.rewardRedemption.updateMany({
      where: { userId, note: { not: null } },
      data: { note: null },
    });

    // Pet name is free text; species, level, XP and accessories stay.
    await tx.userPet.updateMany({ where: { userId }, data: { name: DEFAULT_PET_NAME } });

    // Anonymise the profile and the account. XP ledger / completions keep pointing at this row.
    await tx.userProfile.updateMany({
      where: { userId },
      data: {
        displayName: DELETED_USER_DISPLAY_NAME,
        avatarKey: DELETED_USER_AVATAR_KEY,
        photoUpdatedAt: null,
        notificationSettings: {},
      },
    });
    await tx.user.update({
      where: { id: userId },
      data: {
        email: deletedEmail(userId),
        passwordHash: DELETED_PASSWORD_HASH,
        status: 'DISABLED',
        lastLoginAt: null,
        deletedAt: now,
      },
    });
  }

  /**
   * PERSONAL habits the user created (soft-deleted ones included). A habit without completions is
   * hard-deleted (schedule days, assignments, streaks and AI plan items cascade). A habit with
   * completions cannot be: `HabitCompletion.habitId` is `onDelete: Restrict` and completion rows
   * are history the XP ledger points at, so it is archived, soft-deleted and its free text blanked.
   * FAMILY habits belong to the family and are not touched.
   */
  private async erasePersonalHabits(tx: PrismaTx, userId: string, now: Date): Promise<void> {
    const habits = await tx.habit.findMany({
      where: { creatorId: userId, type: 'PERSONAL' },
      select: { id: true, _count: { select: { completions: true } } },
    });
    const removable = habits.filter((h) => h._count.completions === 0).map((h) => h.id);
    const kept = habits.filter((h) => h._count.completions > 0).map((h) => h.id);

    if (removable.length > 0) {
      await tx.habit.deleteMany({ where: { id: { in: removable } } });
    }
    if (kept.length > 0) {
      await tx.habit.updateMany({
        where: { id: { in: kept } },
        data: {
          title: DELETED_HABIT_TITLE,
          description: null,
          reminderTime: null,
          status: 'ARCHIVED',
        },
      });
      await tx.habit.updateMany({
        where: { id: { in: kept }, deletedAt: null },
        data: { deletedAt: now },
      });
    }
  }
}
