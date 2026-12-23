import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { localDateString } from '../src/common/utils/timezone.util';
import { PrismaService } from '../src/database/prisma.service';
import { API, auth, createTestApp, registerUser, resetDatabase, TestUser } from './helpers';

const DAILY = [0, 1, 2, 3, 4, 5, 6];
const TZ = 'Asia/Ulaanbaatar';

/**
 * D22 "personal mode": a signed-in user without a family uses the app alone.
 * Locks the contract of the FH-Backend endpoints the mobile app calls for such a user:
 * personal data works, family-only endpoints answer 404 NOT_IN_FAMILY (never 403/500).
 */
describe('Personal mode — user without a family (e2e)', () => {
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

  const personalHabit = (u: TestUser, title = 'Ус уух') =>
    http()
      .post(`${API}/habits`)
      .set(auth(u))
      .send({ title, type: 'PERSONAL', scheduleDays: DAILY })
      .expect(201)
      .then((r) => r.body.data.id as string);

  const completionOp = (habitId: string) => ({
    operationId: randomUUID(),
    type: 'HABIT_COMPLETION',
    createdAt: new Date().toISOString(),
    payload: { habitId, localDate: localDateString(TZ), idempotencyKey: randomUUID() },
  });

  it('profile and family endpoints: family is null, family-only reads are 404 NOT_IN_FAMILY', async () => {
    const me = await registerUser(app);

    const profile = await http().get(`${API}/users/me`).set(auth(me)).expect(200);
    expect(profile.body.data.family).toBeNull();
    const authMe = await http().get(`${API}/auth/me`).set(auth(me)).expect(200);
    expect(authMe.body.data.family).toBeNull();

    for (const path of [
      '/families/current',
      '/families/current/members',
      '/families/current/invites',
    ]) {
      const res = await http().get(`${API}${path}`).set(auth(me)).expect(404);
      expect(res.body.error.code).toBe('NOT_IN_FAMILY');
    }
  });

  it('marks onboarding done without a family (one-way server flag, no schema change)', async () => {
    const me = await registerUser(app);
    const res = await http()
      .patch(`${API}/users/me`)
      .set(auth(me))
      .send({ onboardingCompleted: true })
      .expect(200);
    expect(res.body.data.profile.onboardingCompletedAt).toEqual(expect.any(String));
    expect(res.body.data.family).toBeNull();
  });

  it('habits: personal habits work end to end, family habits are refused with NOT_IN_FAMILY', async () => {
    const me = await registerUser(app);

    const empty = await http()
      .get(`${API}/habits?scope=all&status=ACTIVE`)
      .set(auth(me))
      .expect(200);
    expect(empty.body.data).toEqual([]);

    const id = await personalHabit(me);
    const family = await http()
      .post(`${API}/habits`)
      .set(auth(me))
      .send({
        title: 'Хог гаргах',
        type: 'FAMILY',
        completionMode: 'PER_MEMBER',
        scheduleDays: DAILY,
      })
      .expect(404);
    expect(family.body.error.code).toBe('NOT_IN_FAMILY');

    const all = await http().get(`${API}/habits?scope=all&status=ACTIVE`).set(auth(me)).expect(200);
    expect(all.body.data.map((h: { id: string }) => h.id)).toEqual([id]);
    const familyScope = await http()
      .get(`${API}/habits?scope=family&status=ACTIVE`)
      .set(auth(me))
      .expect(200);
    expect(familyScope.body.data).toEqual([]);

    const detail = await http().get(`${API}/habits/${id}`).set(auth(me)).expect(200);
    expect(detail.body.data).toMatchObject({ type: 'PERSONAL', familyId: null, canManage: true });
    await http().get(`${API}/habits/${id}/calendar`).set(auth(me)).expect(200);

    const done = await http()
      .post(`${API}/habits/${id}/completions`)
      .set(auth(me))
      .send({ idempotencyKey: randomUUID() })
      .expect(201);
    expect(done.body.data.rewards).toMatchObject({ personalXP: 10, familyXP: 0 });
    expect(done.body.data.family).toBeNull();

    const undo = await http()
      .delete(`${API}/completions/${done.body.data.completion.id}`)
      .set(auth(me))
      .expect(200);
    expect(undo.body.data.rewards).toMatchObject({ personalXP: -10, familyXP: 0 });
  });

  it('sync: push processes personal completions, pull returns family null and no members', async () => {
    const me = await registerUser(app);
    const id = await personalHabit(me);

    const push = await http()
      .post(`${API}/sync/push`)
      .set(auth(me))
      .send({ operations: [completionOp(id)] })
      .expect(200);
    expect(push.body.data.results[0]).toMatchObject({ status: 'PROCESSED' });

    const pull = await http().get(`${API}/sync/pull`).set(auth(me)).expect(200);
    expect(pull.body.data).toMatchObject({ family: null, members: [], pendingOperations: 0 });
    expect(pull.body.data.habits).toHaveLength(1);
    expect(pull.body.data.gamification.lifetimeXP).toBeGreaterThan(0);

    await http().get(`${API}/sync/status`).set(auth(me)).expect(200);
  });

  it('notifications: empty inbox, read-all works', async () => {
    const me = await registerUser(app);
    const list = await http().get(`${API}/notifications?limit=50`).set(auth(me)).expect(200);
    expect(list.body.data).toEqual([]);
    const unread = await http().get(`${API}/notifications/unread-count`).set(auth(me)).expect(200);
    expect(unread.body.data).toEqual({ unread: 0 });
    await http().post(`${API}/notifications/read-all`).set(auth(me)).expect(200);
  });

  it('switches family → personal → family without losing personal data', async () => {
    const me = await registerUser(app);
    const personal = await personalHabit(me);

    const fam = await http()
      .post(`${API}/families`)
      .set(auth(me))
      .send({ name: 'Манай гэр' })
      .expect(201);
    const familyHabit = await http()
      .post(`${API}/habits`)
      .set(auth(me))
      .send({
        title: 'Хог гаргах',
        type: 'FAMILY',
        completionMode: 'PER_MEMBER',
        scheduleDays: DAILY,
      })
      .expect(201);
    let pull = await http().get(`${API}/sync/pull`).set(auth(me)).expect(200);
    expect(pull.body.data.family).toMatchObject({ id: fam.body.data.id });
    expect(pull.body.data.habits).toHaveLength(2);

    // Sole owner leaves → family dissolved → user is personal again.
    await http()
      .delete(`${API}/families/current/members/${fam.body.data.myMemberId}`)
      .set(auth(me))
      .expect(200);
    pull = await http().get(`${API}/sync/pull`).set(auth(me)).expect(200);
    expect(pull.body.data).toMatchObject({ family: null, members: [] });
    expect(pull.body.data.habits.map((h: { id: string }) => h.id)).toEqual([personal]);
    await http().get(`${API}/habits/${familyHabit.body.data.id}`).set(auth(me)).expect(404);

    // The stale membership row of the dissolved family does not block a new family.
    await http().post(`${API}/families`).set(auth(me)).send({ name: 'Шинэ гэр' }).expect(201);
    const profile = await http().get(`${API}/users/me`).set(auth(me)).expect(200);
    expect(profile.body.data.family).toMatchObject({ name: 'Шинэ гэр' });
  });
});
