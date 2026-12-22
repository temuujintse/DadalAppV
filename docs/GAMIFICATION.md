# Gamification — Family Habit

> Эзэмшигч: **FH-AI-Game**. Огноо: 2026-12-10. Spec: `family_habit_spec.tex` 3-р бүлэг (Difficulty ба XP, Streak, XP wallet, Level, Achievement, Quest, Leaderboard, Reward). Шийдвэрүүд: `docs/ARCHITECTURE.md` §3, §7, §13.
> Энэ баримт нь **одоогийн код** (working tree)-ыг тайлбарлана: `backend/src/gamification`, `backend/src/streaks`, `backend/src/quests`, `backend/src/rewards`, `backend/src/completions` (XP-ийн дуудлага), `mobile/src/features/{gamification,quests,rewards}`.
> Pet XP ба арчилгаа: `docs/PET_SYSTEM.md`.

## 1. XP-ийн хэмжээ (сервер тооцно)

XP-ийг client-ээс хэзээ ч хүлээж авахгүй.

| Эх үүсвэр | XP | Wallet | Код |
|---|---|---|---|
| Дадал биелүүлэх EASY / MEDIUM / HARD | 10 / 20 / 30 | PERSONAL (+ FAMILY дадал бол FAMILY, + PET) | `gamification/xp-rules.ts` `HABIT_XP` |
| Хувийн quest (seed) | 20 | PERSONAL | `database/reference-data.ts` |
| Гэр бүлийн quest (seed) | 50 | FAMILY | мөн |
| Achievement | 25–200 | PERSONAL | мөн |
| Pet арчилгаа | 5–15 | PET | `pets/pet-rules.ts` `CARE_RULES` |
| Шагнал зөвшөөрөх | −xpCost (SPEND) | PERSONAL | `rewards/rewards.service.ts` |

## 2. XP ledger

### 2.1 Гурван wallet (`XPWalletType`)
- **PERSONAL** — `UserGamification`: `lifetimeXP`, `balanceXP` (зарцуулах боломжтой), `level`, `totalCompletions`, `completionDays`, `lastCompletionDate`.
- **FAMILY** — `FamilyGamification`: `lifetimeXP`, `level`, `questsCompleted` (зарцуулагдахгүй).
- **PET** — `UserPet.lifetimeXP`, `level`.

Нэг баланс болгон нийлүүлэхгүй (spec "XP wallet").

### 2.2 `XPTransaction` (append-only)
- `walletType`, `kind`, яг нэг owner багана (`userId` / `familyId` / `petId` — CHECK constraint), `amount` (EARN эерэг, SPEND/REVERSAL сөрөг — CHECK), `sourceType`, `sourceId`, `idempotencyKey` **UNIQUE** (≤160), `actorId`, `metadata`.
- **UPDATE/DELETE-г DB trigger хориглоно**; засвар зөвхөн REVERSAL мөрөөр (ARCHITECTURE §3).
- `kind` (`XPTransactionKind`): `EARN`, `SPEND`, `REVERSAL`, `ADJUSTMENT`.
- `sourceType` (`XPSourceType`): `HABIT_COMPLETION`, `COMPLETION_REVERSAL`, `QUEST`, `ACHIEVEMENT`, `PET_CARE`, `REWARD_REDEMPTION`, `ADMIN_ADJUSTMENT`.

### 2.3 Idempotency key-ийн хэлбэр (сервер үүсгэнэ)

| Үйлдэл | Key |
|---|---|
| Биелэлт | `completion:<completionId>:PERSONAL` · `:FAMILY` · `:PET` |
| Undo | `<анхны key>:reversal` |
| Achievement | `achievement:<achievementId>:<userId>` |
| Quest | `quest:<questProgressId>:PERSONAL` · `:FAMILY` |
| Pet арчилгаа | `care:<petCareActionId>` |
| Шагнал | `redemption:<redemptionId>:spend` |

### 2.4 `XpLedgerService` — XP бичдэг цорын ганц газар (`gamification/xp-ledger.service.ts`)
Үргэлж дуудагчийн `tx` дотор:
1. Wallet мөрийг үүсгэнэ (`createMany … skipDuplicates` = `ON CONFLICT DO NOTHING`, зэрэг үүсгэхэд аюулгүй).
2. **`SELECT … FOR UPDATE`** wallet мөрийг түгжинэ (`UserGamification` / `FamilyGamification` / `UserPet`) — зэрэг бичигчид дараалалд орно (жишээ нь 2 эцэг эх зэрэг 2 хүсэлт зөвшөөрөх).
3. PERSONAL: `balanceXP + amount < 0` бол SPEND → 409 `INSUFFICIENT_XP`, бусад (REVERSAL) → 409 `XP_ALREADY_SPENT`.
4. Ledger мөр `createMany … skipDuplicates` — key давхардвал `null` буцааж юу ч өөрчлөхгүй (transaction ажилласаар).
5. Aggregate шинэчилнэ: PERSONAL-д **SPEND нь lifetime-г буулгахгүй** (зөвхөн balance), EARN/REVERSAL/ADJUSTMENT нь lifetime ба balance хоёуланд; lifetime ≥ 0. `level = levelFromXp(lifetimeXP)`. `leveledUp = шинэ level > өмнөх`.

### 2.5 Биелэлтийн transaction (`completions/completions.service.ts`)
completion insert → streak дахин тооцох → personal XP → (FAMILY дадал бол) family XP → pet XP + аз жаргал → `refreshActivityStats` → achievement үнэлгээ → чимэглэлийн нээлт → quest дахин тоолох → хариу (`rewards`, `gamification`, `family`, `pet`, `achievementsUnlocked`, `accessoriesUnlocked`, `questsCompleted`).
- Family XP: **PER_MEMBER** — гишүүн бүрийн биелэлт тус бүр; **SHARED** — өдөрт нэг биелэлт тул нэг удаа. Personal XP зөвхөн биелүүлсэн гишүүнд.
- Offline sync нь ижил `CompletionsService`-ээр явдаг тул дүрэм ижил (ARCHITECTURE §3 "Offline sync").

### 2.6 Undo (`CompletionsService.undo` / `reverseXp`)
- Зөвхөн **өнөөдрийн** биелэлт (`UNDO_WINDOW_PASSED`).
- Тухайн биелэлтийн EARN мөр бүрт REVERSAL (PERSONAL, FAMILY, PET). Level lifetime-аас дахин тооцогдох тул зөвхөн энэ биелэлтээр ахисан бол буцна.
- Зарцуулсан XP-г буцаах боломжгүй бол 409 `XP_ALREADY_SPENT` — undo бүхэлдээ цуцлагдана.
- Achievement болон CLAIMED quest **үлдэнэ**; COMPLETED (claim хийгээгүй) quest IN_PROGRESS руу буцаж болно; streak дахин тооцогдоно; pet-ийн аз жаргал, чимэглэл үлдэнэ.
- Энэ дүрэм нь default — эзэмшигч баталгаажуулаагүй (ARCHITECTURE §7.3).

## 3. Level

`gamification/level.ts` (mobile-д харуулах зориулалттай хуулбар `mobile/src/features/gamification/level.ts`):

```
XP_next(L) = 100 + 50 × (L − 1)      // L → L+1 шилжихэд
```
Level 1→2: 100, 2→3: 150, 3→4: 200 … (level 5 хүрэхэд нийт 650 XP).
- Level үргэлж **lifetime XP-ээс** тооцогдоно (`levelFromXp`), `level` багана нь кэш. Шагналд зарцуулах нь level-ийг буулгахгүй.
- Personal, Family, Pet гурвуулаа ижил муруй.

## 4. Streak

### 4.1 Дүрэм (эзэмшигчийн шийдвэр 2026-11-21, spec v1.2 — ARCHITECTURE §7.1)
- Дадлын **timezone дахь local calendar date** дээр.
- **Зөвхөн хуваарьт (scheduled) гарагууд** биелэлт шаардана; хуваарьгүй өдөр streak тасалдуулахгүй.
- Өнөөдөр дуусаагүй байхад тасрахгүй.
- Өдөрт нэг биелэлт → өдөрт хамгийн ихдээ +1.

### 4.2 Тооцоо (`streaks/streak-calculator.ts`, цэвэр функц)
- `computeStreak({ completedDates, scheduleDays, startDate, endDate, today })` — `startDate`-ээс `min(today, endDate)` хүртэл өдөр бүрээр: биелэлттэй өдөр → `run + 1`, `longest` шинэчилнэ; биелэлтгүй **хуваарьт** өнгөрсөн өдөр → `run = 0`; хуваарьгүй өдөр ба өнөөдөр → өөрчлөхгүй. Буцаах: `current`, `longest`, `lastCompletedDate`.
- **Биелэлт/undo бүрт түүхээс бүрэн дахин тооцно** (`StreaksService.recalculate`, caller-ийн `tx` дотор) → давхар тоолох боломжгүй, undo-д ч зөв.
- Хадгалалт: хувийн / PER_MEMBER → `HabitStreak (habitId, userId)`; **SHARED** → `FamilyHabitStreak (habitId)` (гэр бүлийн түвшинд, `userId = null` биелэлтүүдээр).

### 4.3 Хадгалсан vs live streak
- Хадгалсан `currentStreak` нь зөвхөн биелэлт/undo үед бичигдэнэ. Хуваарьт өдөр алгассан ч мөр шууд шинэчлэгдэхгүй.
- Тиймээс **уншигч бүр** `liveStreak(row)` (`streaks/stored-streak.ts`) эсвэл `effectiveStreak`-ээр дамжина: `isStreakAlive` — `lastCompletedDate`-ийн дараагийн өдрөөс өнөөдөр хүртэл (хоёр талаас exclusive, `endDate`-ээр хязгаарлаж, ≤7 өдөр шалгана) хуваарьт өдөр байвал `current = 0`; `longest` хэвээр.
- `STREAK_HABIT_INCLUDE` нь шаардлагатай habit талбаруудыг (timezone, endDate, scheduleDays) ачаална.
- `liveStreak` ашигладаг газар: achievement metrics (`bestStreak`), AI coach context, AI analytics, pet companion (habit DTO-ийн streak).

### 4.4 Streak хамгаалалт — **шийдсэн, ХЭРЭГЖҮҮЛЭЭГҮЙ** (ARCHITECTURE §13, 2026-12-09, D1/D2; spec §Streak)
Төлөвлөгөө (UX төлөвлөгөөний Sprint 4, санаа #11):
- **Pause (A)**: дадлыг түр зогсоох (`PAUSED`) — зогссон өдрүүд хуваарьгүй өдөртэй адил, streak тасрахгүй. Хамгийн ихдээ **14 хоног**. FAMILY/SHARED дадлыг зөвхөн **OWNER/PARENT** зогсооно. Pause өдрүүд quest/achievement-ийн ахицад **тоологдохгүй**.
- **Freeze (B)**: хүн бүрт ISO долоо хоногт **1 автомат freeze** — хуваарьт өдөр алгасахад автоматаар зарцуулагдана, хуримтлагдахгүй. **XP-ээр худалдаж авахгүй**. SHARED дадалд гэр бүлийн түвшинд долоо хоногт 1.
- Техник: cron биш, read/write үед `StreakExemption`-оос тооцно (Render унтдаг). `computeStreak`, `isStreakAlive`, `liveStreak`, `stored-streak` бүгд ижил `excusedDates` оролт авна. Хуучин өгөгдөлд (exemption хоосон) streak өөрчлөгдөхгүй байх ёстой.
- **Одоогийн байдал**: `StreakExemption` model, `excusedDates` параметр байхгүй. `HabitStatus.PAUSED` enum schema-д бий ч ямар ч API/логик тавьдаггүй (`habits/dto/habit.dto.ts` зөвхөн `ACTIVE | ARCHIVED`); `ACTIVE` бус дадлыг биелүүлэх боломжгүй.

## 5. Achievement

- Каталог `Achievement` (`key`, `condition`, `threshold`, `xpReward`, `sortOrder`, `isActive`); эзэмшил `UserAchievement @@unique([userId, achievementId])` — **нэг удаа**.
- Нөхцөл (`gamification/achievement-rules.ts`, `UserMetrics` — серверт тооцно, `AchievementsService.metrics`):

| `condition` | Хэмжигдэхүүн |
|---|---|
| `FIRST_COMPLETION` | `totalCompletions` |
| `STREAK_DAYS` | `bestStreak` = өөрийн `HabitStreak` + оноогдсон SHARED `FamilyHabitStreak`-ийн **live** streak-ийн max |
| `ACTIVE_HABITS` | ACTIVE: өөрийн үүсгэсэн PERSONAL + оноогдсон FAMILY |
| `FAMILY_QUESTS_COMPLETED` | `FamilyGamification.questsCompleted` |
| `TOTAL_COMPLETION_DAYS` | `completionDays` (биелэлттэй ялгаатай өдөр) |
| `PET_LEVEL` | pet level |
| `USER_LEVEL` | lifetime XP-ийн level |

- `refreshActivityStats` нь `totalCompletions`, `completionDays`, `lastCompletionDate`-ийг **түүхээс дахин тоолно** (undo-д бат бөх).
- `evaluate(tx, userId)`: 3 хүртэл үе (achievement-ийн XP нь level өсгөж `USER_LEVEL`-ийг хангаж болно); нээгдэхэд `claimedAt = now` болж XP **шууд** олгогдоно (тусдаа claim алхамгүй). Дуудагддаг газар: биелэлт, pet арчилгаа, quest claim (гэр бүлийн quest бол **бүх гишүүнд**).
- Undo achievement-ийг хасахгүй.
- Seed (`database/reference-data.ts`): `first_step` (1 биелэлт, 25), `streak_3` (30), `streak_7` (75), `streak_30` (200), `habit_builder` (5 идэвхтэй дадал, 50), `family_teamwork` (1 гэр бүлийн quest, 60), `consistency_30` (30 өдөр, 150), `pet_level_5` (80), `level_10` (120).

## 6. Quest

- `Quest`: `key`, `period` (`DAILY`/`WEEKLY`), `scope` (`USER`/`FAMILY`), `goalType`, `goalTarget`, `xpReward`, `familyXpReward`, `familyId` (null = системийн quest), `isActive`. `QuestProgress`: `questId`, `userId` эсвэл `familyId`, `periodKey`, `progress`, `target`, `status` (`IN_PROGRESS`/`COMPLETED`/`CLAIMED`), `completedAt`, `claimedAt`, `claimedById`.
- **Үе** (`quests/quest-period.ts`): DAILY key `YYYY-MM-DD`; WEEKLY key `W<Даваа>` (долоо хоног **Даваагаас**). USER quest → хэрэглэгчийн timezone, FAMILY → гэр бүлийн timezone. `resetsAt` хариунд бий.
- **Дахин тоолох engine** (`QuestsService.refresh`): явцыг хэзээ ч нэмэгдүүлэхгүй, эх өгөгдлөөс тоолно — биелэлт, undo, care transaction дотор болон уншихад (`GET /quests`).

| `goalType` | Хэмжих зүйл |
|---|---|
| `COMPLETE_HABITS` | үеийн хэрэглэгчийн биелэлтийн тоо |
| `COMPLETE_ALL_TODAY` | өнөөдөр хуваарьт дадал ≥1 бөгөөд бүгд биелсэн бол 1 (SHARED-д гэр бүлийн биелэлт) |
| `PET_CARE` | үеийн `PetCareAction` тоо |
| `COMPLETE_FAMILY_HABITS` | одоогийн **бүх гишүүний бүх** биелэлт (хувийн + гэр бүлийн) |
| `EARN_XP` | PERSONAL EARN + REVERSAL (QUEST эх үүсвэрээс бусад) нийлбэр (seed-д ашиглагдаагүй) |

- Төлөв (`nextStatus`): CLAIMED хэзээ ч буцахгүй; бусад нь явцыг дагана (undo → COMPLETED → IN_PROGRESS).
- **Claim** `POST /quests/:id/claim`: дахин тоолно → COMPLETED биш бол 409 `QUEST_NOT_COMPLETED` → compare-and-swap `COMPLETED → CLAIMED` (зэрэг 2 claim-аас 1; бусад 409 `QUEST_ALREADY_CLAIMED`) → personal XP (`xpReward > 0`) → FAMILY бол `questsCompleted++`, family XP (`familyXpReward`), бусад гишүүдийн achievement үнэлгээ → claimer-ийн achievement → audit `QUEST_CLAIMED`. Гэр бүлийн quest-ийг аль ч гишүүн нэг удаа claim хийнэ (`claimedBy` харагдана).
- Гэр бүлгүй хэрэглэгч зөвхөн системийн USER quest-ийг харна.
- Seed: `daily_two_habits` (2 биелэлт, 20), `daily_all_done` (20), `daily_pet_care` (2 арчилгаа, 20), `family_daily_five` (гэр бүл 5, family 50), `family_weekly_thirty` (долоо хоногт 30, family 50).

## 7. Reward / redeem

`rewards/rewards.service.ts` (spec 5.6). Төлөв: `PENDING → APPROVED → REDEEMED`, эсвэл `REJECTED` / `CANCELLED`.
- **Каталог**: OWNER/PARENT үүсгэнэ/засна/устгана (soft delete → хүлээгдэж буй хүсэлтүүд `CANCELLED`, "Шагналыг устгасан"). Засварлахад хүлээгдэж буй хүсэлт хуучин үнээ хадгална (`RewardRedemption.xpCost` snapshot).
- **Хүсэлт** `POST /rewards/:id/redeem { idempotencyKey, note? }`: `(userId, idempotencyKey)` UNIQUE → replay (өөр шагналд ашигласан key → 409 `IDEMPOTENCY_KEY_REUSED`). Wallet мөрийг `FOR UPDATE` түгжиж **зарцуулах боломжтой = balanceXP − өөрийн PENDING хүсэлтүүдийн нийлбэр** шалгана; хүрэхгүй → 409 `INSUFFICIENT_XP`. Энэ үед **XP хасахгүй**.
- **Зөвшөөрөх** `POST /redemptions/:id/approve`: OWNER/PARENT (`DECIDE_REDEMPTIONS`); CAS `PENDING → APPROVED`; хүсэгчийн balance дахин шалгана; ledger SPEND `redemption:<id>:spend` — **XP нэг удаа**. Lifetime XP/level буурахгүй. Audit + мэдэгдэл.
- **Татгалзах / цуцлах**: XP хөдлөхгүй. Цуцлах — зөвхөн өөрийн PENDING хүсэлт.
- **Олгосон** `POST /redemptions/:id/complete`: `APPROVED → REDEEMED`.
- Өөрийн хүсэлтийг гэр бүлийн **өөр** эцэг эх шийднэ (403 `CANNOT_DECIDE_OWN`), ганц manager бол өөрөө.
- Гэр бүлээс гарахад хүлээгдэж буй хүсэлт цуцлагдана (ARCHITECTURE §3).

## 8. Leaderboard

`GET /gamification/leaderboard?period=week|month|all` (default `week`, `gamification.service.ts`):
- Зөвхөн **нэг гэр бүлийн дотор**; дэлхийн leaderboard байхгүй.
- Үе: долоо хоног Даваагаас / сарын 1-нээс, **гэр бүлийн timezone**-оор; `all` — хязгааргүй.
- XP = үеийн PERSONAL ledger-ийн `EARN + REVERSAL + ADJUSTMENT` нийлбэр (SPEND тооцохгүй), ≥0. Тэнцүү XP → тэнцүү байр (1, 2, 2, 4). Гишүүн бүрт level, avatar, `isMe`.
- `Family.leaderboardEnabled = false` (OWNER/PARENT унтраана, `families.service.ts`) → `enabled: false`, хоосон жагсаалт — хүүхдэд дарамт болохоос сэргийлэх.

## 9. Endpoints (`/api/v1`)

| Method | Route | Тайлбар |
|---|---|---|
| GET | `/gamification/me` | Level, XP (lifetime/balance), статистик |
| GET | `/gamification/family` | Family level, XP, долоо хоногийн XP, `leaderboardEnabled` |
| GET | `/gamification/me/transactions` | Хувийн ledger (шинэ нь эхэнд, монгол тайлбартай) |
| GET | `/gamification/leaderboard?period=` | §8 |
| GET | `/gamification/achievements` | Бүх achievement + progress + `unlockedAt` |
| GET | `/quests` · `/quests/:id` | Идэвхтэй quest + явц (уншихад дахин тоолно) |
| POST | `/quests/:id/claim` | §6 |
| GET / POST | `/rewards` | Каталог (manager идэвхгүйг ч харна) / үүсгэх |
| PATCH / DELETE | `/rewards/:id` | Засах / soft delete |
| POST | `/rewards/:id/redeem` | Хүсэлт |
| GET | `/redemptions` | Миний эсвэл (manager) гэр бүлийн хүсэлтүүд |
| POST | `/redemptions/:id/approve` · `/reject` · `/complete` · `/cancel` | §7 |

## 10. Mobile

- `mobile/src/features/gamification/api.ts` — `useMyGamification`, `useFamilyGamification`, `useXpHistory`, `useLeaderboard`, `useAchievements`, `refreshProgress`.
- `level.ts` — зөвхөн progress bar-д (backend level-ийг эзэмшинэ).
- `components/CelebrationHost.tsx` — root-д нэг удаа mount хийгдэнэ. `mobile/src/store/celebration.store.ts` `celebrateCompletion` / `celebrateClaim` / `celebrateCare` (replay үед юу ч харуулахгүй).
- **Celebration (Direction B "Crisp & Warm", 2026-12-22; `docs/research/MOTION_RESEARCH.md` §4-B).** Модал (RN `Modal`) байхгүй, юу ч дэлгэцийг хаадаггүй, юу ч мөнхөд давтагддаггүй:
  - **T1 — дадал биелсэн**: +XP toast (дээрээс 8px + opacity, `motion.spring.snappy` ~150ms, 1.6s харагдаад 150ms-д бүдгэрнэ, tap-аар хаагдана) + pet `HAPPY` (≤ 900ms). Haptic `impact.light` нь check-off товчных (FH-Mobile).
  - **T2 — quest биелсэн, achievement, чимэглэл**: toast-ын доор inline карт (tap → хаах; quest бол «Даалгавар» руу), 4s дараа өөрөө хаагдана. Чимэглэлд жижиг pet `UNLOCK` (≤ 1.2s). Haptic `notification.success`.
  - **T3 — level-up (хэрэглэгч, гэр бүл, pet)**: доод талд blocking биш sheet — tap эсвэл доош татаж хаана, 6s дараа өөрөө хаагдана. Badge `motion.spring.check`, цагираг **нэг л удаа** эргэнэ (700ms; хуучин `withRepeat(-1)` + unmount-гүй spin leak засагдсан). Pet level-up-д pet `LEVEL_UP`. Haptic `notification.success`.
  - Нэг удаад **нэг** celebration. Харагдаж байх хооронд ирсэн бүгд дараагийн нэг celebration-д нэгтгэгдэнэ (`mergeCelebrations`: T3 зүйл эхэнд, бусад нь богино мөр; "quest ready" ганц). Screen reader асаалттай үед өөрөө хаагдахгүй, `announceForAccessibility`-ээр уншуулна.
  - Quest claim-ийн Success haptic ба түүний дараах celebration-ий Success давхцахгүй (`features/gamification/haptics.ts` `successHaptic`, 1.5s дотор нэг).
  - Reduce Motion (систем эсвэл апп): spatial хөдөлгөөн 0, opacity ≤ 120ms, pet still pose, цагираг эргэхгүй — зөвхөн текст + haptic.
- `components/LeaderboardCard.tsx` — гэр бүлийн тэргүүлэгчид.
- Дэлгэц: `app/progress.tsx` (Миний ахиц), `app/(tabs)/quests.tsx`, `app/(tabs)/rewards.tsx`; `mobile/src/features/quests/api.ts` (claim → `QUEST_COMPLETED` pet event), `mobile/src/features/rewards`.
- XP нь сервер баталгаажуулсны дараа л харагдана (офлайн outbox, ARCHITECTURE §3).
- Тест: backend `xp-ledger.service.spec.ts`, `streaks/stored-streak.spec.ts`, `rewards/rewards-replay.spec.ts`, `test/gamification.e2e-spec.ts`, `test/quests-rewards.e2e-spec.ts`.

## 11. Зөрчил / нээлттэй асуулт

1. **Leaderboard-ийн ADJUSTMENT**: ARCHITECTURE §3 "EARN+REVERSAL (зарцуулалт тооцохгүй)" гэсэн; код `EARN, REVERSAL, ADJUSTMENT`-ийг тоолдог (`gamification.service.ts` leaderboard). Аль нь зөв вэ?
2. **Achievement claim**: spec "Achievement reward-ийг нэг л удаа claim хийж болно" — код тусдаа claim хийдэггүй, нээгдэхэд XP-г автоматаар олгож `claimedAt` тавьдаг. Нэг удаа гэдэг нь хангагдсан ч гараар claim хийх UX байхгүй.
3. **Streak хамгаалалт (§13)** шийдсэн ч хэрэгжээгүй; `HabitStatus.PAUSED` schema-д бий, API байхгүй. Хэрэгжүүлэхэд `docs/ARCHITECTURE.md` §13 + spec §Streak-ийг дагана.
4. **Undo-гийн XP дүрэм** (REVERSAL, level буцах, achievement үлдэх, зарцуулсан XP → undo хориг) эзэмшигч баталгаажуулаагүй (ARCHITECTURE §7.3).
5. **Хуваарь өөрчлөгдөхөд** streak-ийг түүхэнд ч шинэ хуваариар тооцно (ARCHITECTURE §7.6) — нээлттэй.
6. **`computeStreak` хуваарьгүй өдрийн биелэлтийг тоолдог** (`isDone` нь хуваарь шалгахгүй `run + 1`). Онлайн биелэлт хуваарь шалгадаг ч хуваарь өөрчлөгдсөний дараа хуучин биелэлтүүд streak-ийг "хуваарьгүй өдөр"-өөр өсгөж болно. Зориуд эсэх — баталгаажуулах.
7. **`EARN_XP` quest** нь `ADJUSTMENT`-ийг тоолдоггүй, leaderboard тоолдог — тууштай бус (seed-д `EARN_XP` quest байхгүй).
8. **Гэр бүлийн quest "5 дадал"** нь гишүүдийн хувийн биелэлтийг ч тоолдог — ARCHITECTURE §3-д шийдсэн, spec "Family quest" тодорхой заагаагүй.
9. **Phase 5-аас өмнөх биелэлтүүд XP-гүй** (dev өгөгдөл, ARCHITECTURE §7.8) — backfill хийх эсэх.
10. **Spec палитр** (Primary #F97316, Purple #8B5CF6 — quest/special reward) нь ARCHITECTURE §12-ийн шинэ палитраар (#6C63FF …) солигдсон; spec шинэчлэгдээгүй.
