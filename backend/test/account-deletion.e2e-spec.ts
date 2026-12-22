import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { PrismaService } from '../src/database/prisma.service';
import { API, auth, createTestApp, registerUser, resetDatabase, TestUser } from './helpers';

const DAILY = [0, 1, 2, 3, 4, 5, 6];
const PASSWORD = 'secret123';
// 1×1 PNG
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('Account deletion & privacy page (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  const deleteMe = (user: TestUser, body: Record<string, unknown> = { password: PASSWORD }) =>
    http().delete(`${API}/users/me`).set(auth(user)).send(body);

  async function createFamily(user: TestUser) {
    const res = await http()
      .post(`${API}/families`)
      .set(auth(user))
      .send({ name: 'Гэр бүл' })
      .expect(201);
    return res.body.data as { id: string; myMemberId: string };
  }

  async function addMember(owner: TestUser, role = 'MEMBER'): Promise<TestUser> {
    const inv = await http()
      .post(`${API}/families/current/invites`)
      .set(auth(owner))
      .send({ role })
      .expect(201);
    const member = await registerUser(app);
    await http()
      .post(`${API}/families/join`)
      .set(auth(member))
      .send({ code: inv.body.data.code })
      .expect(200);
    return member;
  }

  describe('validation & re-authentication', () => {
    it('requires authentication', async () => {
      await http().delete(`${API}/users/me`).send({ password: PASSWORD }).expect(401);
    });

    it('requires a password', async () => {
      const user = await registerUser(app);
      const res = await deleteMe(user, {}).expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects a wrong password with 401 INVALID_PASSWORD and keeps the account', async () => {
      const user = await registerUser(app);
      const res = await deleteMe(user, { password: 'wrong999' }).expect(401);
      expect(res.body.error.code).toBe('INVALID_PASSWORD');

      const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      expect(row.deletedAt).toBeNull();
      expect(row.email).toBe(user.email);
      // The session still works.
      await http().get(`${API}/users/me`).set(auth(user)).expect(200);
    });
  });

  describe('family ownership', () => {
    it('refuses an OWNER whose family has other members (409 OWNER_MUST_TRANSFER)', async () => {
      const owner = await registerUser(app);
      const family = await createFamily(owner);
      await addMember(owner);

      const res = await deleteMe(owner).expect(409);
      expect(res.body.error.code).toBe('OWNER_MUST_TRANSFER');

      // Nothing changed: transaction rolled back.
      const row = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
      expect(row.deletedAt).toBeNull();
      const fam = await prisma.family.findUniqueOrThrow({ where: { id: family.id } });
      expect(fam.deletedAt).toBeNull();
      expect(await prisma.familyMember.count({ where: { familyId: family.id } })).toBe(2);
      expect(
        await prisma.authSession.count({ where: { userId: owner.id, revokedAt: { not: null } } }),
      ).toBe(0);
    });

    it('soft-deletes the family when the OWNER is alone', async () => {
      const owner = await registerUser(app);
      const family = await createFamily(owner);
      await http()
        .post(`${API}/families/current/invites`)
        .set(auth(owner))
        .send({ role: 'MEMBER' })
        .expect(201);

      await deleteMe(owner).expect(204);

      const fam = await prisma.family.findUniqueOrThrow({ where: { id: family.id } });
      expect(fam.deletedAt).not.toBeNull();
      expect(await prisma.familyMember.count({ where: { familyId: family.id } })).toBe(0);
      expect(
        await prisma.familyInvite.count({ where: { familyId: family.id, revokedAt: null } }),
      ).toBe(0);
      expect(
        await prisma.auditLog.count({ where: { action: 'FAMILY_DISSOLVED', entityId: family.id } }),
      ).toBe(1);
    });

    it('a member leaves the family and its pending redemptions are cancelled', async () => {
      const owner = await registerUser(app);
      const family = await createFamily(owner);
      const member = await addMember(owner, 'CHILD');
      const reward = await prisma.reward.create({
        data: { familyId: family.id, createdById: owner.id, title: 'Кино', xpCost: 10 },
      });
      const redemption = await prisma.rewardRedemption.create({
        data: {
          rewardId: reward.id,
          familyId: family.id,
          userId: member.id,
          xpCost: 10,
          idempotencyKey: randomUUID(),
        },
      });

      await deleteMe(member).expect(204);

      expect(await prisma.familyMember.count({ where: { userId: member.id } })).toBe(0);
      const r = await prisma.rewardRedemption.findUniqueOrThrow({ where: { id: redemption.id } });
      expect(r.status).toBe('CANCELLED');
      const fam = await prisma.family.findUniqueOrThrow({ where: { id: family.id } });
      expect(fam.deletedAt).toBeNull();
      // The owner sees one member left.
      const members = await http()
        .get(`${API}/families/current/members`)
        .set(auth(owner))
        .expect(200);
      expect(members.body.data).toHaveLength(1);
    });
  });

  describe('effects', () => {
    let user: TestUser;
    let other: TestUser;
    let ledgerBefore: number;
    let completionsBefore: number;

    beforeAll(async () => {
      user = await registerUser(app);
      // A second session (another device).
      const login = await http()
        .post(`${API}/auth/login`)
        .send({ email: user.email, password: PASSWORD })
        .expect(200);
      other = {
        ...user,
        accessToken: login.body.data.tokens.accessToken,
        refreshToken: login.body.data.tokens.refreshToken,
      };

      const habit = await http()
        .post(`${API}/habits`)
        .set(auth(user))
        .send({ title: 'Ус уух', type: 'PERSONAL', scheduleDays: DAILY })
        .expect(201);
      await http()
        .post(`${API}/habits/${habit.body.data.id}/completions`)
        .set(auth(user))
        .send({ idempotencyKey: randomUUID(), note: 'хувийн тэмдэглэл' })
        .expect(201);

      await http().put(`${API}/users/me/photo`).set(auth(user)).send({ image: PNG }).expect(200);
      await prisma.pushToken.create({
        data: { userId: user.id, token: `ExponentPushToken[${randomUUID()}]`, platform: 'IOS' },
      });
      const conv = await prisma.aIConversation.create({
        data: { userId: user.id, title: 'Яриа' },
      });
      await prisma.aIMessage.create({
        data: { conversationId: conv.id, role: 'USER', content: 'хувийн асуулт' },
      });
      await prisma.aIUserPreference.create({ data: { userId: user.id, goals: 'Жин хасах' } });

      ledgerBefore = await prisma.xPTransaction.count({ where: { userId: user.id } });
      completionsBefore = await prisma.habitCompletion.count({ where: { completedById: user.id } });
      expect(ledgerBefore).toBeGreaterThan(0);
      expect(completionsBefore).toBe(1);

      await deleteMe(user).expect(204);
    });

    it('anonymises the account and profile', async () => {
      const row = await prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        include: { profile: true },
      });
      expect(row.deletedAt).not.toBeNull();
      expect(row.email).toBe(`deleted+${user.id}@invalid`);
      expect(row.passwordHash).not.toMatch(/^\$argon2/);
      expect(row.status).toBe('DISABLED');
      expect(row.profile).toMatchObject({
        displayName: 'Устгагдсан хэрэглэгч',
        avatarKey: 'fox',
        photoUpdatedAt: null,
      });
    });

    it('revokes every session: access and refresh tokens stop working', async () => {
      expect(await prisma.authSession.count({ where: { userId: user.id, revokedAt: null } })).toBe(
        0,
      );
      await http().get(`${API}/users/me`).set(auth(user)).expect(401);
      await http().get(`${API}/users/me`).set(auth(other)).expect(401);
      await http()
        .post(`${API}/auth/refresh`)
        .send({ refreshToken: other.refreshToken })
        .expect(401);
    });

    it('can never log in again, with the old or the anonymised e-mail', async () => {
      const a = await http()
        .post(`${API}/auth/login`)
        .send({ email: user.email, password: PASSWORD })
        .expect(401);
      expect(a.body.error.code).toBe('INVALID_CREDENTIALS');
      await http()
        .post(`${API}/auth/login`)
        .send({ email: `deleted+${user.id}@invalid`, password: PASSWORD })
        .expect((r) => expect([400, 401]).toContain(r.status));
    });

    it('deletes push tokens, photo, AI data and completion notes', async () => {
      expect(await prisma.pushToken.count({ where: { userId: user.id } })).toBe(0);
      expect(await prisma.userPhoto.count({ where: { userId: user.id } })).toBe(0);
      expect(await prisma.aIConversation.count({ where: { userId: user.id } })).toBe(0);
      expect(await prisma.aIMessage.count({ where: { conversation: { userId: user.id } } })).toBe(
        0,
      );
      expect(await prisma.aIUserPreference.count({ where: { userId: user.id } })).toBe(0);
      expect(
        await prisma.habitCompletion.count({
          where: { completedById: user.id, note: { not: null } },
        }),
      ).toBe(0);
    });

    it('keeps the XP ledger and completion history', async () => {
      expect(await prisma.xPTransaction.count({ where: { userId: user.id } })).toBe(ledgerBefore);
      expect(await prisma.habitCompletion.count({ where: { completedById: user.id } })).toBe(
        completionsBefore,
      );
      expect(
        await prisma.auditLog.count({ where: { action: 'USER_DELETED', entityId: user.id } }),
      ).toBe(1);
    });

    it('lets the same e-mail register again as a new account', async () => {
      const again = await registerUser(app, { email: user.email });
      expect(again.id).not.toBe(user.id);
      expect(again.email).toBe(user.email);
      const me = await http().get(`${API}/users/me`).set(auth(again)).expect(200);
      expect(me.body.data.gamification).toMatchObject({ lifetimeXP: 0 });
    });
  });

  describe('free text', () => {
    let owner: TestUser;
    let parent: TestUser;
    let familyId: string;
    let ids: {
      habitWithHistory: string;
      habitEmpty: string;
      habitArchived: string;
      familyHabit: string;
      redemption: string;
      pet: string;
    };
    let ledgerBefore: number;
    let completionsBefore: number;

    const createHabit = async (u: TestUser, body: Record<string, unknown>) =>
      (await http().post(`${API}/habits`).set(auth(u)).send(body).expect(201)).body.data as {
        id: string;
      };
    const complete = (u: TestUser, habitId: string, note: string) =>
      http()
        .post(`${API}/habits/${habitId}/completions`)
        .set(auth(u))
        .send({ idempotencyKey: randomUUID(), note })
        .expect(201);

    beforeAll(async () => {
      owner = await registerUser(app);
      familyId = (await createFamily(owner)).id;
      parent = await addMember(owner, 'PARENT');

      const withHistory = await createHabit(parent, {
        title: 'Хувийн нууц зорилго',
        description: 'хувийн тайлбар',
        type: 'PERSONAL',
        scheduleDays: DAILY,
        reminderTime: '07:30',
      });
      await complete(parent, withHistory.id, 'хувийн тэмдэглэл');
      const empty = await createHabit(parent, {
        title: 'Хоосон дадал',
        type: 'PERSONAL',
        scheduleDays: DAILY,
      });
      const archived = await createHabit(parent, {
        title: 'Устгасан дадал',
        type: 'PERSONAL',
        scheduleDays: DAILY,
      });
      await http().delete(`${API}/habits/${archived.id}`).set(auth(parent)).expect(200);
      const familyHabit = await createHabit(parent, {
        title: 'Гэр цэвэрлэх',
        description: 'гэр бүлийн тайлбар',
        type: 'FAMILY',
        completionMode: 'SHARED',
        scheduleDays: DAILY,
      });
      await complete(parent, familyHabit.id, 'гэр бүлийн тэмдэглэл');

      const reward = await prisma.reward.create({
        data: { familyId, createdById: owner.id, title: 'Кино', xpCost: 1 },
      });
      const redemption = await prisma.rewardRedemption.create({
        data: {
          rewardId: reward.id,
          familyId,
          userId: parent.id,
          xpCost: 1,
          status: 'APPROVED',
          note: 'хүсэлтийн тэмдэглэл',
          decisionNote: 'эцэг эхийн шийдвэр',
          decidedById: owner.id,
          decidedAt: new Date(),
          idempotencyKey: randomUUID(),
        },
      });
      const pet = await prisma.userPet.upsert({
        where: { userId: parent.id },
        create: { userId: parent.id, name: 'Миний үнэг', species: 'SNOW_FOX', level: 3 },
        update: { name: 'Миний үнэг', species: 'SNOW_FOX', level: 3 },
      });

      ids = {
        habitWithHistory: withHistory.id,
        habitEmpty: empty.id,
        habitArchived: archived.id,
        familyHabit: familyHabit.id,
        redemption: redemption.id,
        pet: pet.id,
      };
      ledgerBefore = await prisma.xPTransaction.count({ where: { userId: parent.id } });
      completionsBefore = await prisma.habitCompletion.count({
        where: { completedById: parent.id },
      });
      expect(completionsBefore).toBe(2);

      await deleteMe(parent).expect(204);
    });

    it('hard-deletes personal habits without completions (soft-deleted ones too)', async () => {
      expect(
        await prisma.habit.count({ where: { id: { in: [ids.habitEmpty, ids.habitArchived] } } }),
      ).toBe(0);
      expect(await prisma.habitScheduleDay.count({ where: { habitId: ids.habitEmpty } })).toBe(0);
    });

    it('archives a personal habit with completions and blanks its text', async () => {
      const h = await prisma.habit.findUniqueOrThrow({ where: { id: ids.habitWithHistory } });
      expect(h).toMatchObject({
        title: 'Устгагдсан дадал',
        description: null,
        reminderTime: null,
        status: 'ARCHIVED',
      });
      expect(h.deletedAt).not.toBeNull();
    });

    it('keeps family habits, completions and the XP ledger, and clears completion notes', async () => {
      const fh = await prisma.habit.findUniqueOrThrow({ where: { id: ids.familyHabit } });
      expect(fh).toMatchObject({
        title: 'Гэр цэвэрлэх',
        description: 'гэр бүлийн тайлбар',
        deletedAt: null,
      });
      expect(await prisma.habitCompletion.count({ where: { completedById: parent.id } })).toBe(
        completionsBefore,
      );
      expect(
        await prisma.habitCompletion.count({
          where: { completedById: parent.id, note: { not: null } },
        }),
      ).toBe(0);
      expect(await prisma.xPTransaction.count({ where: { userId: parent.id } })).toBe(ledgerBefore);
      // The owner still sees the family habit.
      const list = await http().get(`${API}/habits?scope=family`).set(auth(owner)).expect(200);
      expect(list.body.data.map((h: { id: string }) => h.id)).toContain(ids.familyHabit);
    });

    it("clears the requester's redemption note but keeps the parent's decisionNote", async () => {
      const r = await prisma.rewardRedemption.findUniqueOrThrow({ where: { id: ids.redemption } });
      expect(r).toMatchObject({
        note: null,
        decisionNote: 'эцэг эхийн шийдвэр',
        decidedById: owner.id,
        status: 'APPROVED',
      });
    });

    it('resets the pet name and keeps the rest of the pet', async () => {
      const pet = await prisma.userPet.findUniqueOrThrow({ where: { id: ids.pet } });
      expect(pet).toMatchObject({ name: 'Бамбаа', species: 'SNOW_FOX', level: 3 });
    });
  });

  describe('GET /privacy', () => {
    it('serves the privacy policy as HTML without auth or envelope', async () => {
      const res = await http().get('/privacy').expect(200);
      expect(res.headers['content-type']).toMatch(/^text\/html/);
      expect(res.text).toMatch(/<html/i);
    });

    it('is not under the API prefix', async () => {
      await http().get(`${API}/privacy`).expect(404);
    });
  });
});
