# Family Habit — Өгөгдлийн загвар (ERD)

> Эх сурвалж: `backend/prisma/schema.prisma` (41 model) ба `backend/prisma/migrations/*` (8 migration). Огноо: 2026-12-10.
> Энэ баримт кодод **одоо байгаа** зүйлийг тайлбарлана. Зөрчил, нээлттэй асуултыг төгсгөлийн хэсэгт жагсаасан.

## 1. Ерөнхий дүрэм

| Дүрэм | Хэрэгжилт |
|---|---|
| Primary key | UUID, PostgreSQL-ийн `gen_random_uuid()` (`@default(dbgenerated(...))`). Хүснэгт бүрт (`HabitScheduleDay`-ийн composite PK `(habitId, weekday)`-аас бусад). 1:1 хүснэгтүүд (`UserProfile`, `UserGamification`, `FamilyGamification`, `AIUserPreference`, `UserPhoto`) эзэмшигчийн id-г PK болгоно. |
| Цаг | Бүх timestamp `timestamptz(3)` (UTC). "Local calendar day" (`localDate`, `startDate`, `planDate` г.м.) нь `DATE` бөгөөд серверт хэрэглэгч/дадал/гэр бүлийн IANA timezone-оор тооцогдоно (`src/common/utils/timezone.util.ts`). |
| Soft delete | `deletedAt`: `User`, `Family`, `Habit`, `Reward`. Түүхийн мөрүүд (completion, XP ledger, audit) cascade-аар устахгүй (`onDelete: Restrict`). |
| Append-only | `XPTransaction`, `AuditLog` — UPDATE/DELETE-г DB trigger `family_habit_forbid_mutation()` хориглоно (`20261121065950_init`). |
| CHECK constraint | Prisma илэрхийлж чаддаггүй 19 cross-column дүрэм init migration-д raw SQL-ээр (§5). Prisma migrate эдгээрийг introspect хийдэггүй тул drift үүсгэхгүй. |
| Client generator | `prisma-client` → `backend/src/generated/prisma` (CJS). DB холболт `@prisma/adapter-pg` (`src/database/prisma.service.ts`). |

## 2. Домэйн бүрийн диаграм

### 2.1 Identity ба гэр бүл

```mermaid
erDiagram
  User ||--o| UserProfile : "profile (cascade)"
  User ||--o| UserPhoto : "photo (cascade)"
  User ||--o{ AuthSession : "sessions (cascade)"
  User ||--o{ PasswordReset : "cascade"
  User ||--o{ PushToken : "cascade"
  User ||--o| FamilyMember : "≤1 гэр бүл (userId UNIQUE)"
  Family ||--o{ FamilyMember : "cascade"
  Family ||--o{ FamilyInvite : "cascade"
  User ||--o{ Family : "createdBy (restrict)"
  User ||--o{ FamilyInvite : "createdBy (restrict)"
```

### 2.2 Дадал, биелэлт, streak

```mermaid
erDiagram
  User ||--o{ Habit : "creator (restrict)"
  Family |o--o{ Habit : "FAMILY үед (restrict)"
  Habit ||--o{ HabitAssignment : "cascade"
  Habit ||--o{ HabitScheduleDay : "cascade"
  Habit ||--o{ HabitCompletion : "restrict"
  User |o--o{ HabitCompletion : "owner userId (SHARED үед NULL)"
  User ||--o{ HabitCompletion : "completedBy (actor)"
  Habit ||--o{ HabitStreak : "PERSONAL/PER_MEMBER, cascade"
  Habit ||--o| FamilyHabitStreak : "SHARED, cascade"
```

### 2.3 Gamification, pet, quest, reward

```mermaid
erDiagram
  User ||--o| UserGamification : "personal wallet"
  Family ||--o| FamilyGamification : "family wallet"
  User |o--o{ XPTransaction : "PERSONAL"
  Family |o--o{ XPTransaction : "FAMILY"
  UserPet |o--o{ XPTransaction : "PET"
  Achievement ||--o{ UserAchievement : "restrict"
  User ||--o{ UserAchievement : "cascade"
  User ||--o| UserPet : "userId UNIQUE"
  UserPet ||--o{ PetCareAction : "cascade"
  UserPet ||--o{ UserPetAccessory : "cascade"
  PetAccessory ||--o{ UserPetAccessory : "restrict"
  Achievement |o--o{ PetAccessory : "unlock (SetNull)"
  Family |o--o{ Quest : "NULL = system quest"
  Quest ||--o{ QuestProgress : "cascade"
  Family ||--o{ Reward : "cascade"
  Reward ||--o{ RewardRedemption : "restrict"
  User ||--o{ RewardRedemption : "requester (restrict) / decidedBy (SetNull)"
```

### 2.4 AI, мэдэгдэл, синк, аудит

```mermaid
erDiagram
  User ||--o| AIUserPreference : cascade
  User ||--o{ AIConversation : cascade
  AIConversation ||--o{ AIMessage : cascade
  User ||--o{ AIRecommendation : cascade
  AIRecommendation ||--o| AIRecommendationFeedback : cascade
  Habit |o--o{ AIRecommendation : "createdHabit (SetNull)"
  User ||--o{ AIPlan : cascade
  AIPlan ||--o{ AIPlanItem : cascade
  Habit ||--o{ AIPlanItem : cascade
  User ||--o{ AIInsight : cascade
  User ||--o{ AIPetInteraction : cascade
  UserPet ||--o{ AIPetInteraction : cascade
  User ||--o{ AIUsageLog : cascade
  User ||--o{ Notification : cascade
  User ||--o{ SyncOperation : cascade
```

`AuditLog` нь зориуд **FK-гүй** — түүх нь тайлбарлаж буй мөрөөсөө удаан амьдарна.

## 3. Model-ууд

Тэмдэглэгээ: **PK** — primary key, **U** — unique, **IX** — index, **FK** — foreign key (onDelete).

### 3.1 Identity

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `User` | `email`, `passwordHash`, `status` (UserStatus), `lastLoginAt`, `deletedAt` | U `email`; IX `status` | Имэйлийг DTO-д lower-case болгож хадгална (`NormalizeEmail`, `src/common/validation.ts`) → case-insensitive uniqueness. `passwordHash` = Argon2id. |
| `UserProfile` | PK/FK `userId` (cascade), `displayName` ≤50, `avatarKey` (default `fox`), `photoUpdatedAt`, `timezone` (default `Asia/Ulaanbaatar`), `locale` (`mn`), `notificationSettings` JSON (`{}`), `onboardingCompletedAt` | — | Хүүхдийн мэдээлэл зориуд хязгаартай (нэр + avatar). `notificationSettings` одоогоор кодод ашиглагддаггүй (§7). |
| `UserPhoto` | PK/FK `userId` (cascade), `mime` ≤20, `data` bytea | — | ≤ 64 KB (`MAX_PHOTO_BYTES`, `src/users/photos.service.ts`), JPEG/PNG/WebP-г байтаар таньна. |
| `AuthSession` | `userId` FK cascade, `refreshTokenHash` (SHA-256 hex), `userAgent`, `expiresAt`, `lastUsedAt`, `revokedAt`, `revokeReason` | IX `(userId, revokedAt)`, IX `expiresAt` | Төхөөрөмж бүрт нэг мөр. Refresh token = `<sessionId>.<secret>`, refresh бүрт эргэнэ (`src/auth/token.service.ts`). `revokeReason`: `LOGOUT`, `REUSE_DETECTED`, `PASSWORD_RESET`. |
| `PasswordReset` | `userId` FK cascade, `codeHash` (HMAC), `attempts`, `expiresAt`, `usedAt` | IX `(userId, createdAt)` | 6 оронтой код, 5 буруу оролдлого / TTL-ээр хүчингүй (`src/auth/password-reset.service.ts`). |
| `PushToken` | `userId` FK cascade, `token` ≤255, `platform` (PushPlatform) | U `token`; IX `userId` | Token сүүлд бүртгүүлсэн хэрэглэгчид хамаарна. |

### 3.2 Гэр бүл

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `Family` | `name` ≤60, `avatarKey`, `timezone`, `plan` (FREE), `memberLimit` Int? , `leaderboardEnabled` (true), `createdById` FK restrict, `deletedAt` | IX `deletedAt`; CHECK `memberLimit IS NULL OR ≥ 1` | v1: FREE, `memberLimit = null` (хязгааргүй). Ганц эзэмшигч гарахад soft-delete. |
| `FamilyMember` | `familyId` FK cascade, `userId` FK cascade, `role` (FamilyRole, default MEMBER), `invitedById` (FK-гүй), `joinedAt` | **U `userId`** (нэг хэрэглэгч = нэг гэр бүл); U `(familyId, userId)`; IX `(familyId, role)` | Гэр бүлээс гарахад зөвхөн энэ мөр устна; completion/XP түүх үлдэнэ. |
| `FamilyInvite` | `familyId` FK cascade, `createdById` FK restrict, `tokenHash` ≤128, `role`, `maxUses` (1), `usedCount` (0), `expiresAt`, `revokedAt` | U `tokenHash`; IX `(familyId, revokedAt, expiresAt)`; CHECK `role <> 'OWNER'`; CHECK `maxUses ≥ 1 AND 0 ≤ usedCount ≤ maxUses` | Код зөвхөн HMAC-SHA256 hash-аар хадгалагдана. |

### 3.3 Дадал

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `Habit` | `creatorId` FK restrict, `familyId?` FK restrict, `title` ≤80, `description` ≤500, `icon`, `color` ≤9, `type`, `completionMode?`, `difficulty` (EASY), `status` (ACTIVE), `startDate`/`endDate` DATE, `timezone`, `reminderTime` "HH:mm", `deletedAt` | IX `(familyId, status)`, IX `(creatorId, status)`; CHECK `Habit_type_shape_check`, `Habit_date_range_check` (`endDate ≥ startDate`), `Habit_reminder_format_check` | PERSONAL ⇔ `familyId` ба `completionMode` NULL; FAMILY ⇔ хоёулаа заавал. `timezone`: PERSONAL бол үүсгэгчийн profile, FAMILY бол гэр бүлийн timezone (`src/habits/habits.service.ts`). |
| `HabitAssignment` | `habitId` FK cascade, `userId` FK cascade, `assignedById` FK restrict | U `(habitId, userId)`; IX `userId` | FAMILY дадалд хэн биелүүлэхийг заана. |
| `HabitScheduleDay` | PK `(habitId, weekday)` | CHECK `weekday BETWEEN 0 AND 6` | 0 = Ням … 6 = Бямба (JS). |
| `HabitCompletion` | `habitId` FK restrict, `familyId?` FK restrict, `userId?` (owner) FK restrict, `completedById` (actor) FK restrict, `localDate` DATE, `completionKey` ≤120, `idempotencyKey` ≤64, `note` ≤280, `source` (ONLINE/OFFLINE_SYNC), `clientCreatedAt` | **U `completionKey`**; U `(completedById, idempotencyKey)`; IX `(completedById, localDate)`, `(habitId, localDate)`, `(userId, localDate)`, `(familyId, localDate)`; CHECK `userId IS NOT NULL OR familyId IS NOT NULL` | `completionKey` = `<habitId>:<userId>:<YYYY-MM-DD>` (PERSONAL/PER_MEMBER) эсвэл `<habitId>:shared:<YYYY-MM-DD>` (SHARED, `userId = NULL`) → өдөрт нэг биелэлтийг DB түвшинд баталгаажуулна. `(completedById, localDate)` index-ийг `20261209090000_habit_completion_actor_index` (CONCURRENTLY) нэмсэн. |
| `HabitStreak` | `habitId`, `userId` (cascade), `currentStreak`, `longestStreak`, `lastCompletedDate` | U `(habitId, userId)`; IX `userId`; CHECK `currentStreak ≥ 0 AND longestStreak ≥ currentStreak` | PERSONAL ба PER_MEMBER. Биелэлт/undo бүрт түүхээс дахин тооцно. |
| `FamilyHabitStreak` | `habitId` (U), `familyId` (cascade), ижил тоолуурууд | IX `familyId`; ижил CHECK | SHARED дадлын гэр бүлийн streak. |

### 3.4 Gamification ба XP ledger (мөнгөтэй төстэй талбарууд)

XP нь "мөнгө"-тэй адил тул ledger + aggregate загвартай:

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `XPTransaction` | `walletType` (PERSONAL/FAMILY/PET), `kind` (EARN/SPEND/REVERSAL/ADJUSTMENT), `userId?`/`familyId?`/`petId?` (FK restrict), `amount` Int, `sourceType`, `sourceId?`, **`idempotencyKey` ≤160 U**, `actorId?`, `metadata` JSON | IX `(userId, createdAt)`, `(familyId, createdAt)`, `(petId, createdAt)`, `(sourceType, sourceId)`; CHECK `XPTransaction_wallet_owner_check` (walletType-д тохирох яг нэг owner); CHECK `XPTransaction_amount_sign_check` (EARN > 0; SPEND, REVERSAL < 0; ADJUSTMENT ≠ 0); trigger: append-only | **Эх сурвалж (source of truth).** Залруулга зөвхөн REVERSAL мөрөөр. `idempotencyKey`-г сервер үүсгэнэ (жишээ `completion:<id>:PERSONAL`, `redemption:<id>:spend`); давхардвал `INSERT … ON CONFLICT DO NOTHING`. |
| `UserGamification` | PK `userId`, `lifetimeXP`, **`balanceXP`**, `level`, `totalCompletions`, `completionDays`, `lastCompletionDate` | CHECK `lifetimeXP ≥ 0 AND balanceXP ≥ 0 AND level ≥ 1` | Унших зориулалттай aggregate. `lifetimeXP` level-ийг тодорхойлно, SPEND-д буурахгүй; `balanceXP` шагналд зарцуулагдана. |
| `FamilyGamification` | PK `familyId`, `lifetimeXP`, `level`, `questsCompleted` | CHECK `lifetimeXP ≥ 0 AND level ≥ 1` | Гэр бүлийн wallet-д зарцуулалт байхгүй. |
| `Achievement` | `key` U ≤60, `title`, `description`, `icon`, `condition` (AchievementCondition), `threshold`, `xpReward`, `sortOrder`, `isActive` | U `key` | Seed-ээр 9 ширхэг (`src/database/reference-data.ts`, `prisma/seed.ts`). |
| `UserAchievement` | `userId` cascade, `achievementId` restrict, `unlockedAt`, `claimedAt?` | U `(userId, achievementId)` | Нэг удаа нээгдэнэ, undo-д буцахгүй. |

**XP бичих дүрэм** (`src/gamification/xp-ledger.service.ts`): XP-г бичдэг цорын ганц газар `XpLedgerService`. Wallet бүрийн мөрийг `SELECT … FOR UPDATE` (raw SQL, `$queryRaw`)-ээр түгжиж, дараа нь баланс шалгаж → ledger мөр insert → aggregate update-ийг **дуудагчийн transaction дотор** хийнэ. Personal wallet-д `balanceXP + amount < 0` бол SPEND → 409 `INSUFFICIENT_XP`, REVERSAL → 409 `XP_ALREADY_SPENT`. `lifetimeXP`-д SPEND нөлөөлөхгүй; REVERSAL нь `max(0, …)`-ээр буурна. `level`-ийг үргэлж `lifetimeXP`-ээс дахин тооцно (`src/gamification/level.ts`). Бүх XP талбар `Int` (32-bit, бутархайгүй).

### 3.5 Pet

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `UserPet` | `userId` U (cascade), `name` ≤30 (default "Бамбаа"), `species` ≤30 (default `FOX`), `level`, `lifetimeXP`, `happiness` (80), `happinessUpdatedAt`, `lastCaredAt` | CHECK `happiness BETWEEN 0 AND 100 AND level ≥ 1 AND lifetimeXP ≥ 0` | Анх `GET /pet/me`-д үүснэ. Аз жаргал уншихад зөөлөн буурна (доод хязгаартай). `species`: `FOX`, `SNOW_FOX`, `NIGHT_FOX` (`src/pets/pet-rules.ts`) — DB-д enum биш string. |
| `PetCareAction` | `petId` cascade, `userId` cascade, `type` (PetCareType), `localDate`, `xpAwarded`, `happinessDelta`, `idempotencyKey` ≤64 | U `(userId, idempotencyKey)`; IX `(petId, type, createdAt)` | Cooldown-ийг сүүлийн action-аас тооцно. |
| `PetAccessory` | `key` U, `name`, `slot`, `rarity`, `unlockType`, `unlockValue?`, `achievementId?` (SetNull), `assetKey`, `sortOrder`, `isActive` | U `key` | Каталог, seed-ээр 7 ширхэг. |
| `UserPetAccessory` | `petId` cascade, `accessoryId` restrict, `equippedSlot?`, `unlockedAt`, `equippedAt?` | U `(petId, accessoryId)`; **U `(petId, equippedSlot)`** | Slot бүрт нэг өмссөн зүйл (PostgreSQL-д NULL-ууд давхцахгүй гэж тооцогдоно). |

### 3.6 Quest ба reward

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `Quest` | `key?` U, `familyId?` (cascade; NULL = system), `createdById?` (SetNull), `title`, `description`, `icon`, `period` (DAILY/WEEKLY), `scope` (USER/FAMILY), `goalType`, `goalTarget`, `xpReward`, `familyXpReward`, `isActive` | IX `(familyId, isActive)`; CHECK `goalTarget ≥ 1 AND xpReward ≥ 0 AND familyXpReward ≥ 0` | Seed: 5 system quest. Гэр бүлийн өөрийн quest үүсгэх API одоогоор байхгүй. |
| `QuestProgress` | `questId` cascade, `userId?`/`familyId?` (cascade), `periodKey` ≤12, `progress`, `target`, `status` (QuestProgressStatus), `completedAt`, `claimedAt`, `claimedById` (FK-гүй) | U `(questId, userId, periodKey)`; U `(questId, familyId, periodKey)`; IX `(userId, periodKey)`, `(familyId, periodKey)`; CHECK `QuestProgress_subject_check` (яг нэг subject) | `periodKey`: `2026-11-21` (DAILY) эсвэл `2026-W47` (WEEKLY). Явцыг эх өгөгдлөөс дахин тоолно. |
| `Reward` | `familyId` cascade, `createdById` restrict, `title`, `description?`, `icon`, **`xpCost`**, `isActive`, `deletedAt` | IX `(familyId, isActive)`; CHECK `xpCost > 0` | DTO-д 10–100 000. |
| `RewardRedemption` | `rewardId` restrict, `familyId` cascade, `userId` restrict, **`xpCost`** (хүсэлтийн үеийн snapshot), `status`, `note`, `decisionNote`, `decidedById?` (SetNull), `decidedAt`, `redeemedAt`, `idempotencyKey` | U `(userId, idempotencyKey)`; IX `(familyId, status, createdAt)`, `(userId, createdAt)`; CHECK `xpCost > 0` | PENDING → APPROVED → REDEEMED, эсвэл REJECTED/CANCELLED. XP зөвхөн approve-д нэг удаа хасагдана (`redemption:<id>:spend`). |

### 3.7 Мэдэгдэл, синк, аудит

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `Notification` | `userId` cascade, `type` (NotificationType), `title` ≤120, `body` ≤400, `data` JSON, `readAt` | IX `(userId, readAt, createdAt)` | Inbox. |
| `SyncOperation` | `userId` cascade, `operationId` UUID, `type` (SyncOperationType), `payload` JSON, `status`, `result` JSON, `errorCode`, `clientCreatedAt`, `processedAt` | U `(userId, operationId)`; IX `(userId, status, createdAt)` | Ижил `operationId` дахин ирвэл хадгалсан `result`-ыг буцаана. |
| `AuditLog` | `actorId?`, `familyId?`, `action` ≤60, `entityType` ≤40, `entityId?`, `metadata`, `ip` ≤64 | IX `(familyId, createdAt)`, `(actorId, createdAt)`, `(entityType, entityId)`; append-only trigger; **FK байхгүй** | Action-ууд: `src/common/audit/audit.service.ts` (`AuditAction`). |

### 3.8 AI (`src/ai`)

| Model | Гол талбарууд | Constraint / index | Тайлбар |
|---|---|---|---|
| `AIUserPreference` | PK `userId`, `aiEnabled` (true), `goals` ≤500, `availableMinutesPerDay?`, `preferredDifficulty?` | — | Opt-out = `aiEnabled=false`. |
| `AIConversation` | `userId`, `feature` (COACH_CHAT), `title` ≤80, `lastMessageAt` | IX `(userId, lastMessageAt)` | `AI_CONVERSATION_RETENTION_DAYS`-ээс удаан идэвхгүй бол устгагдана (`coach.service.ts`). |
| `AIMessage` | `conversationId` cascade, `role`, `content` ≤4000, `structured` JSON, `clientKey?` ≤80 | U `(conversationId, clientKey)`; IX `(conversationId, createdAt)` | `clientKey` → давтан илгээлт давхардахгүй. |
| `AIRecommendation` | `userId`, `requestKey` ≤80, `position`, `status`, `goal` ≤500, `payload` JSON, `createdHabitId?` (SetNull), `expiresAt`, `decidedAt` | U `(userId, requestKey, position)`; IX `(userId, status, createdAt)` | ≤3 санал нэг хүсэлтэд, 7 хоног хүчинтэй. |
| `AIRecommendationFeedback` | `recommendationId` U (cascade), `reason` ≤300 | — | Reject-ийн шалтгаан. |
| `AIUsageLog` | `userId`, `provider`, `model`, `feature`, `input/output/totalTokens`, `estimatedCost` Float?, `latencyMs`, `status`, `errorCode`, `requestId` | IX `(userId, createdAt)` | Prompt, хувийн мэдээлэл хадгалахгүй. Өдрийн квотыг эндээс тоолно. |
| `AIPlan` | `userId`, `planDate` DATE, `status` (AIPlanStatus), `requestKey`, `payload` JSON, `confirmedAt` | U `(userId, requestKey)`; IX `(userId, planDate, status)` | "Өдөрт нэг ACTIVE" дүрмийг service хангана (DB constraint биш). |
| `AIPlanItem` | `planId` cascade, `habitId` cascade, `startTime` "HH:mm", `durationMinutes`, `order`, `note` | IX `(planId, order)` | |
| `AIInsight` | `userId`, `periodType` (WEEKLY/MONTHLY), `periodKey` ≤20, `metrics` JSON, `insight` JSON | U `(userId, periodType, periodKey)` | Нэг үед нэг insight, дахин үүсгэхгүй. |
| `AIPetInteraction` | `userId`, `petId` cascade, `event`, `message` ≤300, `emotion`, `animation`, `suggestedAction`, `source` (TEMPLATE/AI) | IX `(userId, event, createdAt)` | AI-аар үүссэн pet мессежийн cache. |

## 4. Enum-ууд

| Enum | Утгууд |
|---|---|
| `UserStatus` | ACTIVE, DISABLED |
| `FamilyRole` | OWNER, PARENT, MEMBER, CHILD |
| `FamilyPlan` | FREE, PREMIUM |
| `HabitType` | PERSONAL, FAMILY |
| `HabitCompletionMode` | PER_MEMBER, SHARED |
| `HabitDifficulty` | EASY, MEDIUM, HARD |
| `HabitStatus` | ACTIVE, PAUSED, ARCHIVED — **PAUSED кодод ашиглагддаггүй** (§7) |
| `CompletionSource` | ONLINE, OFFLINE_SYNC |
| `XPWalletType` | PERSONAL, FAMILY, PET |
| `XPTransactionKind` | EARN, SPEND, REVERSAL, ADJUSTMENT |
| `XPSourceType` | HABIT_COMPLETION, COMPLETION_REVERSAL, QUEST, ACHIEVEMENT, PET_CARE, REWARD_REDEMPTION, ADMIN_ADJUSTMENT |
| `PetCareType` | FEED, PLAY, PET, BATH |
| `PetAccessorySlot` | HEAD, FACE, NECK, BODY, BACKGROUND |
| `PetAccessoryRarity` | COMMON, RARE, EPIC, LEGENDARY |
| `AccessoryUnlockType` | DEFAULT, PET_LEVEL, USER_LEVEL, ACHIEVEMENT |
| `QuestPeriod` | DAILY, WEEKLY |
| `QuestScope` | USER, FAMILY |
| `QuestGoalType` | COMPLETE_HABITS, COMPLETE_FAMILY_HABITS, COMPLETE_ALL_TODAY, PET_CARE, EARN_XP |
| `QuestProgressStatus` | IN_PROGRESS, COMPLETED, CLAIMED |
| `AchievementCondition` | FIRST_COMPLETION, STREAK_DAYS, ACTIVE_HABITS, FAMILY_QUESTS_COMPLETED, TOTAL_COMPLETION_DAYS, PET_LEVEL, USER_LEVEL |
| `RedemptionStatus` | PENDING, APPROVED, REJECTED, REDEEMED, CANCELLED |
| `NotificationType` | HABIT_REMINDER, DAILY_PROGRESS, STREAK_REMINDER, QUEST_COMPLETED, LEVEL_UP, ACHIEVEMENT_UNLOCKED, FAMILY_ACTIVITY, REWARD_APPROVED, REWARD_REQUESTED, PET_ACCESSORY_UNLOCKED, REWARD_REJECTED |
| `PushPlatform` | IOS, ANDROID |
| `SyncOperationType` | HABIT_COMPLETION, COMPLETION_UNDO, PET_CARE |
| `SyncOperationStatus` | PENDING, PROCESSED, REJECTED, CONFLICT, FAILED |
| `AIFeature` | COACH_RECOMMEND, COACH_CHAT, PLANNER, PET, ANALYTICS |
| `AIUsageStatus` | SUCCESS, ERROR |
| `AIRecommendationStatus` | PENDING, ACCEPTED, REJECTED, EXPIRED |
| `AIMessageRole` | USER, ASSISTANT |
| `AIPlanStatus` | DRAFT, ACTIVE, COMPLETED, CANCELLED |
| `AIInsightPeriod` | WEEKLY, MONTHLY |
| `AIPetSource` | TEMPLATE, AI |

## 5. Raw SQL CHECK constraint ба trigger (`20261121065950_init`)

| Хүснэгт | Constraint | Дүрэм |
|---|---|---|
| Habit | `Habit_type_shape_check` | (PERSONAL ∧ familyId NULL ∧ completionMode NULL) ∨ (FAMILY ∧ хоёулаа NOT NULL) |
| Habit | `Habit_date_range_check` | `endDate IS NULL OR endDate ≥ startDate` |
| Habit | `Habit_reminder_format_check` | `reminderTime ~ '^([01][0-9]\|2[0-3]):[0-5][0-9]$'` |
| HabitScheduleDay | `HabitScheduleDay_weekday_check` | `weekday BETWEEN 0 AND 6` |
| HabitCompletion | `HabitCompletion_owner_check` | `userId IS NOT NULL OR familyId IS NOT NULL` |
| HabitStreak / FamilyHabitStreak | `*_nonnegative_check` | `currentStreak ≥ 0 AND longestStreak ≥ currentStreak` |
| UserGamification | `UserGamification_values_check` | `lifetimeXP ≥ 0 AND balanceXP ≥ 0 AND level ≥ 1` |
| FamilyGamification | `FamilyGamification_values_check` | `lifetimeXP ≥ 0 AND level ≥ 1` |
| XPTransaction | `XPTransaction_wallet_owner_check` | walletType-д тохирох яг нэг owner багана |
| XPTransaction | `XPTransaction_amount_sign_check` | EARN > 0; SPEND/REVERSAL < 0; ADJUSTMENT ≠ 0 |
| UserPet | `UserPet_values_check` | `happiness 0..100`, `level ≥ 1`, `lifetimeXP ≥ 0` |
| FamilyInvite | `FamilyInvite_role_check` | `role <> 'OWNER'` |
| FamilyInvite | `FamilyInvite_uses_check` | `maxUses ≥ 1 AND usedCount ≥ 0 AND usedCount ≤ maxUses` |
| QuestProgress | `QuestProgress_subject_check` | яг нэг нь: `userId` эсвэл `familyId` |
| Quest | `Quest_values_check` | `goalTarget ≥ 1`, reward-ууд ≥ 0 |
| Reward / RewardRedemption | `*_cost_check` | `xpCost > 0` |
| Family | `Family_member_limit_check` | `memberLimit IS NULL OR memberLimit ≥ 1` |

Trigger: `XPTransaction_append_only`, `AuditLog_append_only` — `BEFORE UPDATE OR DELETE … EXECUTE FUNCTION family_habit_forbid_mutation()` (`restrict_violation`).

## 6. Migration-ууд

| Migration | Агуулга |
|---|---|
| `20261121065950_init` | 28 хүснэгт, enum, CHECK, trigger |
| `20261121080243_family_leaderboard_setting` | `Family.leaderboardEnabled` |
| `20261121094330_pet_happiness_timestamp` | `UserPet.happinessUpdatedAt` |
| `20261122041508_password_reset_and_push_tokens` | `PasswordReset`, `PushToken`, `NotificationType.REWARD_REJECTED` |
| `20261122050949_ai_foundation_and_coach` | AIUserPreference, AIConversation, AIMessage, AIRecommendation(+Feedback), AIUsageLog |
| `20261122065118_ai_planner_pet_analytics` | AIPlan, AIPlanItem, AIInsight, AIPetInteraction |
| `20261122073341_user_photo` | `UserPhoto`, `UserProfile.photoUpdatedAt` |
| `20261209090000_habit_completion_actor_index` | `CREATE INDEX CONCURRENTLY IF NOT EXISTS "HabitCompletion_completedById_localDate_idx"` — **файлд ганц statement** (CONCURRENTLY transaction block дотор ажиллахгүй). |

Migration дүрэм (AGENTS.md): additive, non-destructive; амьд хүснэгтэд index үүсгэхдээ `CREATE INDEX CONCURRENTLY`-г тусдаа migration файлд ганцаар нь.

## 7. Зөрчил / нээлттэй асуулт

1. **Streak хамгаалалт (ARCHITECTURE §13) хэрэгжээгүй.** `HabitStatus.PAUSED` enum байгаа ч кодод ашиглагддаггүй (`UpdateHabitDto.status` зөвхөн `ACTIVE | ARCHIVED`). §13-т дурдсан `StreakExemption` model schema-д байхгүй — шийдвэр гарсан, төлөвлөгдсөн гэж үзнэ.
2. **ARCHITECTURE §4 "28 хүснэгт"** — init migration-ийн тоо; одоо 41 model (AI 10, `PasswordReset`, `PushToken`, `UserPhoto` нэмэгдсэн).
3. **Spec §8 entity жагсаалт** `FamilyHabitStreak`, `Achievement/UserAchievement`, `Notification`, `AuditLog`, `AuthSession`, AI model-уудыг агуулаагүй (кодод нэмэгдсэн, ARCHITECTURE §4-т зөвхөн `AuthSession`-ийг тайлбарласан).
4. **`HabitCompletion_owner_check` нь schema-ийн тайлбараас сул.** Schema-ийн comment "SHARED үед userId = NULL, бусад үед заавал" гэдэг ч CHECK нь зөвхөн `userId IS NOT NULL OR familyId IS NOT NULL`-ийг шалгана — PER_MEMBER/PERSONAL мөрийн `userId`-г service хангадаг.
5. **`schema.prisma`-ийн `AuthSession` doc comment буруу байрлалтай** ("One row per signed-in device…" нь `PasswordReset`-ийн дээр байна).
6. **`UserProfile.notificationSettings`** багана байгаа ч кодод уншиж/бичдэг газар алга (API ч байхгүй).
7. **`src/common/constants.ts` comment "no photo uploads in v1"** — гэтэл `UserPhoto` ба `PUT /users/me/photo` хэрэгжсэн (ARCHITECTURE §11).
8. **`FamilyMember`** дээр `userId` UNIQUE ба `(familyId, userId)` UNIQUE хоёулаа — хоёр дахь нь илүүц (хор хөнөөлгүй).
9. **`AIUsageLog.estimatedCost`** (`Float`) хэзээ ч бичигддэггүй (`ai-orchestrator.service.ts` утга оноодоггүй). Зардлыг тооцох бол мөнгөн дүнг Float-оор биш Decimal/integer-ээр хадгалахыг санал болгоно.
10. **`AIPlan` "өдөрт нэг ACTIVE"** дүрэм DB constraint биш, зөвхөн service-д (ARCHITECTURE §9-ийн анхны санал ч мөн service-д гэсэн).
11. **`FamilyMember.invitedById`, `QuestProgress.claimedById`** — FK-гүй UUID багана (зориуд эсэх нь тодорхойгүй).
