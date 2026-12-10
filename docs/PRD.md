# Family Habit — Бүтээгдэхүүний шаардлага (PRD)

> Огноо: 2026-12-10 · Эх сурвалж: `family_habit_spec.tex` (v1.2), `docs/ARCHITECTURE.md`, одоогийн код (`fix/codex-review-issues` салбар).
> Энэ баримт нь spec-ийг товчилж, **кодоор шалгасан** хувилбар юм. Код ба spec зөрсөн газрыг шийдэлгүйгээр §10 "Зөрчил / нээлттэй асуулт"-д жагсаав.

Тэмдэглэгээ: ✅ хэрэгжсэн · 🟡 хэсэгчлэн · ⏳ төлөвлөсөн (шийдвэр гарсан, код алга) · ❌ хэрэгжээгүй / шийдвэр хүлээж буй.

---

## 1. Алсын хараа

Family Habit (Dadal) нь хувь хүн болон гэр бүлийн гишүүдэд өдөр тутмын дадал хэвшүүлэхэд туслах, тоглоомчилсон (XP, level, quest, achievement, reward, pet) mobile app юм (spec §1 "Бүтээгдэхүүний зорилго"). Уриа: *Build better habits together.*

Үндсэн зарчим (spec §1):
1. Цөөн алхамтай, ойлгомжтой.
2. Өдрийн биелэлт хурдан (нэг товшилт).
3. Эерэг урамшуулал, шууд feedback; шийтгэлгүй (pet-ийн аз жаргал 25-аас доош буурахгүй, XP/level хасагдахгүй — ARCHITECTURE §3).
4. Хүүхэд ба насанд хүрэгчдэд тохирсон интерфэйс.
5. Offline үед үндсэн completion ажиллана.
6. XP ба ахицыг зөвхөн сервер тооцно (client-ийн XP-д итгэхгүй).
7. Хувийн болон гэр бүлийн өгөгдөл тусгаарлагдсан.

Хамрах хүрээ (v1): auth, family, habit, completion, streak, XP, pet, quest, reward, offline sync. **v1-д орохгүй:** subscription/төлбөр, өргөн analytics, дэлхийн leaderboard (spec §1, §5).

## 2. Зорилтот хэрэглэгч

Хүүхэд, өсвөр насныхан, насанд хүрэгчид, эцэг эх (spec "Баталгаажсан бүтээгдэхүүний шийдвэр"). Схемд нас/төрсөн огноо **байхгүй** — хүүхдийг зөвхөн `FamilyRole.CHILD`-ээр ялгана.

## 3. Хэрэглэгч ба эрх

Нэг хэрэглэгч нэг л гэр бүлд (`FamilyMember.userId` UNIQUE, `backend/prisma/schema.prisma`). Гэр бүлгүй хэрэглэгч хувийн дадал ашиглаж болно. Эрх нэг газарт: `backend/src/families/family-policy.ts`.

`enum FamilyRole { OWNER PARENT MEMBER CHILD }`

| Эрх (`FamilyPermission`) | OWNER | PARENT | MEMBER | CHILD |
|---|:-:|:-:|:-:|:-:|
| UPDATE_FAMILY (нэр, timezone, `leaderboardEnabled`) | ✅ | ✅ | – | – |
| INVITE_MEMBERS | ✅ (PARENT/MEMBER/CHILD) | ✅ (MEMBER/CHILD) | – | – |
| REMOVE_MEMBERS | ✅ | ✅ | – | – |
| CHANGE_ROLES, TRANSFER_OWNERSHIP | ✅ | – | – | – |
| MANAGE_FAMILY_HABITS | ✅ | ✅ | – | – |
| MANAGE_QUESTS | ✅ | ✅ | – | – |
| MANAGE_REWARDS, DECIDE_REDEMPTIONS | ✅ | ✅ | – | – |

- OWNER-ийг урилгаар өгөхгүй (`invitableRoles`, DB CHECK).
- Бүх гишүүн хувийн дадал үүсгэж, оноогдсон гэр бүлийн дадлаа биелүүлж, шагнал хүснэ. CHILD хувийн дадал үүсгэж чадна (ARCHITECTURE §7.7 — нээлттэй).
- OWNER гарах: бусад гишүүнтэй бол эхлээд эзэмшил шилжүүлнэ; ганцаараа бол гэр бүл soft-delete (ARCHITECTURE §3).
- Family isolation: familyId-г зөвхөн DB membership-ээс авна, өөр гэр бүлийн id → 404 (`FamilyAccessService`).

## 4. Үндсэн функцууд ба төлөв

### 4.1 Бүртгэл, нэвтрэлт, профайл
| Функц | Төлөв | Код |
|---|---|---|
| Register / login / refresh (rotation) / logout / me | ✅ | `backend/src/auth/auth.controller.ts`, Argon2id, access JWT 15 мин |
| Нууц үг сэргээх (имэйл код) | 🟡 код бэлэн, `RESEND_API_KEY` байхгүй бол имэйл явахгүй | `POST /auth/password/forgot|reset`, `backend/src/mail/mail.service.ts` |
| Профайл (нэр, avatar, timezone), профайлын зураг | ✅ | `/users/me`, `PUT|DELETE /users/me/photo`, `GET /users/:id/photo` |
| Onboarding: нэр/avatar → гэр бүл үүсгэх/нэгдэх | ✅ | `mobile/app/(onboarding)/*` |
| Onboarding: анхны дадал сонгох, pet сонгох (spec алхам 4–5) | ❌ | onboarding-д алга; pet-ийг `/pet` дэлгэцэд нэрлэнэ |
| **Бүртгэл устгах** (`DELETE /users/me`) | ❌ **release blocker** | `users.controller.ts`-д алга |
| Settings: хэл, privacy | ❌ | `mobile/app/profile.tsx`-д timezone, мэдэгдэл, Reduce Motion л бий |

### 4.2 Гэр бүл ба урилга
| Функц | Төлөв | Код |
|---|---|---|
| Гэр бүл үүсгэх, засах, гишүүд, эрх солих, хасах/гарах, эзэмшил шилжүүлэх | ✅ | `backend/src/families/` |
| Урилгын код (10 тэмдэгт Crockford base32, HMAC hash, хугацаа, maxUses, revoke, rate limit) | ✅ | `backend/src/invites/`, `mobile/app/invite.tsx` (текстээр хуваалцана) |
| Deep link / QR урилга, хүүхдийг нууц үггүй нэмэх | ❌ (ROADMAP Sprint 2/5) | |
| Гэр бүлийн гишүүний хязгаар | ✅ хязгааргүй (`Family.memberLimit` null), `Family.plan FREE|PREMIUM` бэлэн | |

### 4.3 Дадал ба хуваарь
- `HabitType { PERSONAL FAMILY }`, `HabitCompletionMode { PER_MEMBER SHARED }` (зөвхөн FAMILY-д), `HabitDifficulty { EASY MEDIUM HARD }`, хуваарь = долоо хоногийн гараг (`HabitScheduleDay`), эхлэх/дуусах огноо, сануулгын цаг, өнгө/icon. ✅ `backend/src/habits/`.
- PERSONAL: зөвхөн үүсгэгч. FAMILY: бүх гишүүн харна, OWNER/PARENT удирдана, **зөвхөн оноогдсон гишүүн** биелүүлнэ (`habit-policy.ts`). Төрөл/горим үүсгэсний дараа өөрчлөгдөхгүй. ✅
- Жагсаалт `?scope=all|personal|family|today`, дэлгэрэнгүй, сарын календарь, soft delete, архив. ✅
- `HabitStatus { ACTIVE PAUSED ARCHIVED }` — `PAUSED` схемд байгаа ч DTO зөвхөн `'ACTIVE' | 'ARCHIVED'` зөвшөөрнө (`backend/src/habits/dto/habit.dto.ts:209,238`). Pause ⏳ (§5.2).

### 4.4 Биелэлт (completion)
✅ `backend/src/completions/completions.service.ts`
- Онлайн биелэлт зөвхөн **өнөөдөр** (серверийн цаг, habit-ийн timezone) ба **хуваарьт өдөр** (`NOT_SCHEDULED_TODAY`).
- Нэг transaction: idempotency → эрх → огноо/хуваарь → insert (unique `completionKey`) → streak → personal XP → family XP → pet XP → статистик → achievement → quest.
- Uniqueness: PERSONAL ба PER_MEMBER = habit + user + date; SHARED = habit + date. Ижил idempotencyKey → анхны хариу (`replayed`), өөр key → 409 `ALREADY_COMPLETED`.
- Undo (`DELETE /completions/:id`) зөвхөн өнөөдрийнхийг; XP-г REVERSAL мөрөөр буцаана, зарцуулсан XP байвал 409 `XP_ALREADY_SPENT`; achievement үлдэнэ.
- Биелэлт self-reported (эцэг эхийн баталгаажуулалт ❌, ROADMAP D6).

### 4.5 Streak
✅ `backend/src/streaks/streak-calculator.ts`, `stored-streak.ts`, `streaks.service.ts`. Дүрэм §5.1. SHARED дадлын streak тусдаа `FamilyHabitStreak` хүснэгтэд. Streak хамгаалалт (pause + freeze) ⏳ — §5.2.

### 4.6 XP ба level
✅ `backend/src/gamification/`
- Гурван тусдаа wallet: `XPWalletType { PERSONAL FAMILY PET }`; нэгтгэхгүй.
- `XPTransaction` append-only ledger (UPDATE/DELETE-г DB trigger хориглоно), `XPTransactionKind { EARN SPEND REVERSAL ADJUSTMENT }`.
- XP-ийн хэмжээ сервер дээр (`xp-rules.ts`): EASY 10 · MEDIUM 20 · HARD 30. Daily quest 20, Family quest 50 Family XP, achievement 25–200, pet care 5–15 Pet XP.
- Level: `XP_next = 100 + 50 × (L − 1)` (`level.ts`), үргэлж lifetime XP-ээс; шагналд зарцуулахад level буурахгүй (`UserGamification.lifetimeXP` vs `balanceXP`).
- Family XP: PER_MEMBER — гишүүн бүрийн биелэлт тус бүр; SHARED — өдөрт нэг удаа.

### 4.7 Quest
✅ `backend/src/quests/` — `QuestPeriod { DAILY WEEKLY }`, `QuestScope { USER FAMILY }`, `QuestGoalType { COMPLETE_HABITS COMPLETE_FAMILY_HABITS COMPLETE_ALL_TODAY PET_CARE EARN_XP }`.
- Seed-ийн 5 system quest (`backend/src/database/reference-data.ts`): 3 хувийн өдрийн (20 XP), гэр бүлийн өдрийн "Гэр бүлийн 5" ба долоо хоногийн "Хамтын долоо хоног" (50 Family XP).
- Явцыг эх өгөгдлөөс дахин тоолно; claim гараар (`POST /quests/:id/claim`, үе бүрт нэг удаа). Долоо хоног Даваагаас.
- Гэр бүл өөрийн quest үүсгэх ❌ (`MANAGE_QUESTS` эрх бий, endpoint алга).

### 4.8 Achievement
✅ `backend/src/gamification/achievements.service.ts`, `achievement-rules.ts` — 9 achievement (25–200 XP), нөхцөл `AchievementCondition { FIRST_COMPLETION STREAK_DAYS ACTIVE_HABITS FAMILY_QUESTS_COMPLETED TOTAL_COMPLETION_DAYS PET_LEVEL USER_LEVEL }`. Нээгдэхэд XP **автоматаар** нэг удаа олгогдоно (`claimedAt` = нээгдсэн цаг) — §10-ыг үз.

### 4.9 Leaderboard
✅ `GET /gamification/leaderboard?period=week|month|all` — зөвхөн гэр бүл дотор, EARN+REVERSAL (зарцуулалт тооцохгүй). `Family.leaderboardEnabled`-ийг OWNER/PARENT унтраана. Cooperative горим ❌ (ROADMAP D3).

### 4.10 Reward
✅ `backend/src/rewards/` — гэр бүлийн каталог (OWNER/PARENT), `RedemptionStatus { PENDING APPROVED REJECTED REDEEMED CANCELLED }`.
- Хүсэлтэд XP хасахгүй, гэхдээ "зарцуулах боломжтой = balance − хүлээгдэж буй хүсэлт" шалгана.
- XP зөвхөн **approve** үед нэг удаа (SPEND). Reject/cancel → XP хөдлөхгүй. Өөрийн хүсэлтийг өөр эцэг эх шийднэ (ганц бол өөрөө).

### 4.11 Pet
✅ `backend/src/pets/`, `mobile/src/features/pets/`
- Анх хандахад үүснэ; нэр, дүр (`FOX`, `SNOW_FOX`, `NIGHT_FOX`).
- Pet XP: биелэлт бүрт difficulty-ийн XP + аз жаргал +5; undo → REVERSAL.
- Care `PetCareType { FEED PLAY PET BATH }` (5/10/15/10 Pet XP), төрөл бүр cooldown, idempotent.
- Аз жаргал цагт 1.5 буурна, **25-аас доош буурахгүй**.
- Accessory: `AccessoryUnlockType { DEFAULT PET_LEVEL USER_LEVEL ACHIEVEMENT }`, 5 slot, slot бүрт нэг, нэг удаа нээгдвэл үүрд (7 seed accessory).
- Animation: **9 төлөв** (`IDLE HAPPY SAD EATING CARE LEVEL_UP SLEEPING CELEBRATE UNLOCK`, `pet-animation.ts`) — owner-ийн шийдвэр, хэвээр байна. Renderer нь SVG + Reanimated (Rive ❌, dev build шаардана). 21:00–07:00 унтана.
- Pet adventure ❌ (ROADMAP Big bet, D11).

### 4.12 AI (Coach, Planner, Pet Companion, Insights)
🟡 Код ✅ (`backend/src/ai/`, `mobile/app/ai/coach.tsx`, `mobile/app/ai/insights.tsx`), гэхдээ production-д `OPENAI_API_KEY` байхгүй тул AI "идэвхгүй" харагдана; AI Phase 6 (Security & Optimization) ❌.
- Coach: ≤3 дадлын санал → Accept нь `HabitsService.create`-ээр (AI XP/streak/role-ийг шууд өөрчлөхгүй) + чат.
- Planner: өнөөдрийн биелээгүй дадлын цагийн төлөвлөгөө (DRAFT → ACTIVE).
- Pet Companion: template-first, зарим event-д AI өдөрт нэг удаа.
- Analytics: долоо хоног/сарын metrics (backend) + AI тайлбар (тоо зохиосон бол татгалзана).
- Хамгаалалт: `AI_DAILY_USER_LIMIT` (default 10), token хязгаар, хэрэглэгчийн opt-out, PII (нэр/имэйл) дамжуулахгүй, prompt хадгалахгүй.

### 4.13 Мэдэгдэл
| Функц | Төлөв | Код |
|---|---|---|
| Дадлын сануулга (local notification, `reminderTime`) | ✅ | `mobile/src/features/notifications/reminder-plan.ts` |
| Апп доторх inbox, уншсан тэмдэглэх | ✅ | `/notifications`, `mobile/app/notifications.tsx` |
| Push (Expo): гишүүн нэгдсэн, SHARED дадал биелсэн, шагналын хүсэлт/шийдвэр | 🟡 код ✅; iOS-д APNs key/credential тохируулаагүй | `notifications.service.ts`, `push.service.ts` |
| `NotificationType`-ийн `DAILY_PROGRESS`, `STREAK_REMINDER`, `LEVEL_UP`, `QUEST_COMPLETED` г.м. серверээс илгээх | ❌ (enum бий, илгээгч код алга) | |
| Permission priming, нуджийн цаг, comeback | ❌ (ROADMAP Sprint 1/4) | |

### 4.14 Offline
✅ `docs/OFFLINE_SYNC.md` — SQLite outbox + cache, `POST /sync/push|GET /sync/pull|GET /sync/status`. `SyncOperationType { HABIT_COMPLETION COMPLETION_UNDO PET_CARE }` л offline ажиллана; бусад (habit үүсгэх, reward, family) online-only. Цонх `OFFLINE_SYNC_WINDOW_DAYS` = 3 (0–14), ирээдүй хориотой. Үр дүн PROCESSED / CONFLICT / REJECTED / FAILED.

### 4.15 Дэлгэц ба навигаци
Доод tab: Нүүр, Дадал, Даалгавар, Гэр бүл, Шагнал (`mobile/app/(tabs)/`) — spec-тэй ижил. Нэмэлт: Pet, Profile, Progress, Notifications, AI coach/insights, Habit new/detail/edit, Invite. ✅

## 5. Бизнес дүрэм (owner-ийн баталсан)

### 5.1 Streak = зөвхөн хуваарьт өдөр (шийдсэн 2026-11-21, ARCHITECTURE §7.1) ✅
- Habit-ийн timezone дахь local calendar date.
- Хуваарьт өдөр бүр биелэлт шаардана; хуваарьт өдрийг алгасвал current streak 0.
- Хуваарьт бус өдөр streak тасалдуулахгүй; өнөөдөр дуусаагүй байхад тасрахгүй.
- Өдөрт нэг биелэлт тул streak өдөрт ≤ 1 өснө.
- Биелэлт/undo бүрт түүхээс бүрэн дахин тооцно; уншихдаа алдсан хуваарьт өдөр байвал 0 (`isStreakAlive`, `liveStreak`).

### 5.2 Streak хамгаалалт (шийдсэн 2026-12-09, ARCHITECTURE §13, D1/D2) ⏳ **хэрэгжээгүй**
- **Pause:** дадлыг ≤ **14 хоног** түр зогсооно; зогссон өдөр = хуваарьгүй өдөр. FAMILY/SHARED дадлыг зөвхөн OWNER/PARENT зогсооно. Pause өдрүүд quest/achievement-ийн ахицад тоологдохгүй.
- **Freeze:** хувь хүнд ISO долоо хоногт **1 автомат** freeze, хуваарьтай өдрийг алгасахад өөрөө зарцуулагдана, хуримтлагдахгүй. **XP-ээр худалдаж авахгүй.** SHARED дадалд гэр бүлийн түвшинд долоо хоногт 1.
- Техник: cron-гүй, read/write үед `StreakExemption`-оос тооцоолно; `computeStreak`/`isStreakAlive`/`liveStreak`/`stored-streak` ижил `excusedDates` авна; хуучин өгөгдөлд streak өөрчлөгдөхгүй. ROADMAP Sprint 4 (#11).

### 5.3 Өнгөний палитр (шийдсэн 2026-11-25, ARCHITECTURE §12) ✅
Primary **#6C63FF** · Secondary **#8B85FF** · Accent **#FFB84D** · Background **#F7F7FC** · Text **#25243A** (`mobile/src/theme/index.ts`). Жижиг текстэд ≥ 4.5:1 хувилбар (primaryText #5249D8, purpleText #5B54D6, warningText #8A5A00). Дэлгэрэнгүй: `docs/DESIGN_SYSTEM.md`.

### 5.4 Бусад баталсан / default дүрэм
- Pet 9 animation төлөвтэй; AI-ийн EXCITED→CELEBRATE, CARING→CARE (ARCHITECTURE §7.4).
- Undo-ийн XP дүрэм (REVERSAL, level буцна, achievement үлдэнэ, зарцуулсан XP буцаахгүй) — **default, owner баталгаажуулаагүй** (ARCHITECTURE §7.3).
- Offline цонх 3 хоног — **default, баталгаажуулаагүй** (ARCHITECTURE §7.2).
- Хуваарь өөрчлөгдөхөд streak-ийг шинэ хуваариар (түүхэнд ч) тооцно (ARCHITECTURE §7.6).

## 6. Функциональ бус шаардлага

| Сэдэв | Шаардлага / одоогийн байдал |
|---|---|
| Аюулгүй байдал | JWT + live session guard, refresh rotation + reuse detection, Argon2id, rate limit (auth, join), DTO whitelist + `forbidNonWhitelisted`, family isolation, токен зөвхөн SecureStore-д. Дэлгэрэнгүй `docs/SECURITY.md` (⏳). |
| Өгөгдлийн бүрэн бүтэн байдал | XP ledger append-only, completion uniqueness DB-д, idempotency key, DB CHECK constraint-ууд. |
| Нууцлал (хүүхэд) | AI-д нэр/имэйл/гэр бүлийн нэр дамжихгүй; хүүхдэд насанд тохирсон өнгө аяс. Privacy policy ❌, бүртгэл устгах ❌. |
| Хүртээмж | WCAG AA текстийн contrast (`a11y.test.ts`), 44pt хүрэх талбай, Dynamic Type, Reduce Motion (систем ∨ апп). |
| Гүйцэтгэл | Локал хэмжилт: `/habits?scope=today` 676 req/s p99 90 ms (ARCHITECTURE §6). |
| Offline | Үндсэн completion, undo, pet care offline ажиллана; XP зөвхөн сервер баталгаажуулсны дараа. |
| Хэл | UI ба серверийн алдааны мессеж монгол; `code` тогтвортой англи. |
| Deployment | Backend Render (Docker), mobile EAS. iOS native build зөвхөн EAS-аар (Xcode 16.4 хангалтгүй). `docs/DEPLOYMENT.md`. |
| Чанар | backend/mobile typecheck + lint + test, e2e бодит PostgreSQL дээр, CI (`.github/workflows/ci.yml`). `docs/TESTING_STRATEGY.md`. |

## 7. Хэрэгжсэн / хэрэгжээгүй — хураангуй

| Хэсэг | Төлөв |
|---|---|
| Auth, профайл, зураг | ✅ |
| Нууц үг сэргээх | 🟡 (`RESEND_API_KEY`) |
| Бүртгэл устгах, privacy policy | ❌ blocker |
| Гэр бүл, урилга (код) | ✅ |
| Deep link/QR урилга, managed child | ❌ |
| Дадал, хуваарь, биелэлт, undo, календарь | ✅ |
| Streak (хуваарьт өдөр) | ✅ |
| Streak pause/freeze | ⏳ (шийдсэн, Sprint 4) |
| XP ledger, level, leaderboard | ✅ |
| Quest (system), achievement | ✅ |
| Гэр бүлийн өөрийн quest | ❌ |
| Reward + approval | ✅ |
| Pet (XP, care, happiness, accessory, 9 төлөв) | ✅ (Rive ❌) |
| AI Coach/Planner/Pet/Insights | 🟡 (key алга, Phase 6 ❌) |
| Local сануулга, inbox | ✅ |
| Push | 🟡 (APNs) |
| Offline sync | ✅ |
| Android build | ❌ (хараахан хийгээгүй) |
| Subscription, analytics/event tracking | ❌ (v1-д орохгүй; D13) |

## 8. Release blocker-ууд

1. **Бүртгэл устгах** — `DELETE /users/me` + mobile товч (App Store 5.1.1(v)); PII anonymize, push token, зураг, AI яриа устгах.
2. **Privacy policy** — hosted URL, апп дотор холбоос, store-ийн privacy label; CHILD role-тэй тул хүүхдийн өгөгдлийн мэдүүлэг (`docs/DEPLOYMENT.md` шалгах хуудас).
3. **AI Phase 6** — Security & Optimization (ARCHITECTURE §8).
4. **Android build** — EAS Android production build + Google Play submit хийгдээгүй.
5. **`RESEND_API_KEY`** (+ `MAIL_FROM` баталгаажсан домэйн) Render-д — үгүй бол нууц үг сэргээх имэйл явахгүй.
6. **APNs key** — iOS push-ийн credential (EAS) тохируулах.

Дараалал ба хугацаа: `docs/ROADMAP.md` Sprint 0.

## 9. Хэмжүүр

Activation, D1/D7 retention-ийг хэмжих хэрэгсэл одоогоор **байхгүй** (апп-д analytics SDK алга). Сонголт нь owner-ийн шийдвэр D13 (`docs/ROADMAP.md`).

## 10. Зөрчил / нээлттэй асуулт

| # | Зөрчил | Spec | ARCHITECTURE | Код |
|---|---|---|---|---|
| 1 | Өнгөний токен | "Color tokens" хүснэгт хуучин улбар шар палитр (#F97316, #FFF9F3, #1E293B …) хэвээр | §12 шинэ палитр (#6C63FF …) | `theme/index.ts` = §12. **Spec-ийн хүснэгт шинэчлэгдээгүй.** |
| 2 | Текстийн өнгө | — | §3 "Текстийн өнгө" мөр нь хуучин `primaryText #C2410C` г.м., §7.12 #F97316 товч | §12 ба код #5249D8 г.м. — §3/§7.12 хуучирсан (§12 "орлоно" гэсэн ч мөрүүд засагдаагүй). |
| 3 | Achievement claim | "Achievement reward-ийг нэг л удаа claim хийж болно" (гараар claim гэж ойлгогдоно) | — | Нээгдэхэд XP автоматаар, `claimedAt` = нээгдсэн цаг; claim endpoint алга. |
| 4 | Pet SLEEPING | "хэрэглэгчийн тохируулсан амралтын цагт" | §3: 21:00–07:00 | `pet-animation.ts`: 21–07 тогтмол, тохиргоо алга. |
| 5 | Pet animation хэрэгсэл | Rive (эсвэл Lottie/sprite) | §3, §7.10: SVG + Reanimated | SVG + Reanimated. Spec зөвшөөрсөн fallback-ын аль нь ч биш. |
| 6 | Onboarding | 6 алхам: … анхны дадал, pet сонгох | — | Нэр/avatar + гэр бүл л. |
| 7 | Settings дэлгэц | хэл, timezone, notification, privacy | — | Profile-д timezone/мэдэгдэл/Reduce Motion; хэл, privacy алга. |
| 8 | Quest төрөл | daily, weekly, family | §8 "гэр бүлийн өөрийн quest → дараа" | Хувийн weekly quest seed-д алга (weekly зөвхөн FAMILY); custom quest endpoint алга. |
| 9 | Мэдэгдлийн төрлүүд | Notification давтамж/цагийг хэрэглэгч тохируулна | — | `NotificationType`-ийн 11 утгын олонх нь (DAILY_PROGRESS, STREAK_REMINDER, LEVEL_UP …) илгээгддэггүй. |
| 10 | `PAUSED` | §Streak: pause шийдсэн | §13: хэрэгжээгүй | Enum-д бий, DTO хориглоно, логик алга. Owner-ийн шийдвэр баримтжсан, код хүлээгдэж буй. |
| 11 | Undo XP дүрэм, offline цонх 3 хоног | — | §7.2, §7.3 default, баталгаажуулаагүй | Хэрэгжсэн. Owner баталгаажуулах. |
| 12 | CHILD хувийн дадал үүсгэх | тодорхой хориг байхгүй | §7.7 нээлттэй | Зөвшөөрнө. |
| 13 | Spec-ийн endpoint жагсаалт | 28 endpoint | §5 илүү бүрэн | Код spec-ээс олон endpoint-той (notifications, password, AI, photo); spec-ийн жагсаалт хуучирсан. `docs/API.md` (⏳)-д тусгах. |
