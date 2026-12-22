# Family Habit — REST API

> Эх сурвалж: `backend/src/**/*.controller.ts`, `backend/src/**/dto/*.ts`, `backend/src/common/*`. Огноо: 2026-12-10.
> Swagger (dev): `/api/v1/docs`, JSON: `/api/v1/docs-json` (`SWAGGER_ENABLED`, production-д default унтраалттай).
> Энэ баримт кодын **одоогийн** байдлыг тайлбарлана. Spec/ARCHITECTURE-тэй зөрөх зүйлсийг төгсгөлд жагсаасан.

## 1. Ерөнхий гэрээ

### 1.1 Base path, auth
- Base path: **`/api/v1`** (`API_PREFIX`, `src/app.setup.ts`). `/health` ч мөн энэ prefix-ийн доор: `GET /api/v1/health`.
- Prefix-ээс гадуур ганц route: **`GET /privacy`** (Public, envelope-гүй) — `backend/static/privacy.html`-ийг `text/html; charset=utf-8`, `Cache-Control: public, max-age=300`-тэй өгнө (`src/privacy/privacy.controller.ts`). Нийтийн URL: https://family-habit-api.onrender.com/privacy. Файл байхгүй бол 404. Swagger-д ороогүй.
- Бүх route **JWT шаардана** (global `JwtAuthGuard`, `src/auth/jwt-auth.guard.ts`), `@Public()` гэж тэмдэглэснээс бусад. Header: `Authorization: Bearer <accessToken>`. Guard нь token-ийн signature/issuer/audience/хугацааг шалгаад, **хүсэлт бүрт** `AuthSession` идэвхтэй (revoke/expire болоогүй) ба хэрэглэгч `ACTIVE`, устаагүй эсэхийг DB-ээс шалгана.
- Хэрэглэгчийн id-г зөвхөн token-оос авна (`@CurrentUser()`); familyId/role-ийг client-ээс хэзээ ч авахгүй — `FamilyAccessService` DB membership-ээс тодорхойлно.

### 1.2 Response envelope (`src/common/interceptors/response-envelope.interceptor.ts`)
```json
{ "success": true, "data": <payload>, "meta": { "page": 1, "limit": 20, "total": 57, "totalPages": 3 } }
```
`meta` зөвхөн pagination-тэй жагсаалтад. Хоосон хариу `data: null`. Үл хамаарах: `GET /users/:id/photo` (raw image bytes), `GET /privacy` (HTML), `DELETE /users/me` (204, body-гүй).

### 1.3 Алдааны envelope (`src/common/filters/all-exceptions.filter.ts`)
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Оруулсан мэдээлэл буруу байна.", "details": [{ "field": "title", "errors": ["..."] }], "requestId": "..." } }
```
- `code` тогтвортой (`src/common/errors/error-codes.ts`; нэр солихгүй, зөвхөн нэмнэ), `message` монголоор.
- Ерөнхий кодууд: 400 `VALIDATION_ERROR` / `BAD_REQUEST`, 401 `UNAUTHORIZED` / `TOKEN_INVALID` / `SESSION_REVOKED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`, 413 `PAYLOAD_TOO_LARGE`, 429 `RATE_LIMITED`, 500 `INTERNAL_ERROR`.
- Prisma: P2002 → 409 `CONFLICT`, P2025 → 404 `NOT_FOUND`, P2034 (serialization) → 409 `CONFLICT` (retry хийж болно). Буруу JSON → 400, хэт том body → 413.
- `x-request-id`: ирсэн header зөв хэлбэртэй (`[A-Za-z0-9._-]{8,64}`) бол хэрэглэнэ, үгүй бол UUID үүсгээд response header-т буцаана.

### 1.4 Validation (`src/common/validation.ts`)
Global `ValidationPipe`: `whitelist + forbidNonWhitelisted + transform`, implicit conversion унтраалттай. Тодорхойлогдоогүй талбар → 400 `VALIDATION_ERROR`. String талбаруудыг `@Trim()`, имэйлийг `@NormalizeEmail()` (trim + lower-case). Path-ийн `:id` бүр `UuidPipe`-ээр шалгагдана (буруу бол 400).

### 1.5 Pagination (`src/common/dto/paginated.ts`)
`?page=1..10000&limit=1..100`. Default `limit` = 20; completion түүх ба XP ledger = 30; pet түүх = 20.

### 1.6 Rate limit (`src/app.module.ts`, `src/common/guards/rate-limit.ts`)
`@nestjs/throttler`, IP-аар (production-д `trust proxy = 1`):
- **default**: `RATE_LIMIT_DEFAULT` (default 120) хүсэлт / 60 сек — бүх route.
- **sensitive**: `RATE_LIMIT_AUTH` (default 10) / 60 сек — зөвхөн `@SensitiveRateLimit()` route-ууд (доорх хүснэгтэд 🔒; `DELETE /users/me` ч багтана).
- `GET /health` — `@SkipThrottle()`.
- Хэтэрвэл 429 `RATE_LIMITED`. AI-ийн өдрийн квот тусдаа (429 `AI_QUOTA_EXCEEDED`, §11).

### 1.7 Эрх (role)
`FamilyRole`: OWNER, PARENT, MEMBER, CHILD. Эрхийн матриц: `src/families/family-policy.ts`.

| Permission | OWNER | PARENT | MEMBER | CHILD |
|---|:-:|:-:|:-:|:-:|
| UPDATE_FAMILY, INVITE_MEMBERS, REMOVE_MEMBERS, MANAGE_FAMILY_HABITS, MANAGE_QUESTS, MANAGE_REWARDS, DECIDE_REDEMPTIONS | ✓ | ✓ | | |
| CHANGE_ROLES, TRANSFER_OWNERSHIP | ✓ | | | |

Хүснэгтүүдэд "Эрх" баганад: **Public** — token шаардахгүй; **Auth** — нэвтэрсэн хэн ч; **Member** — гэр бүлд харьяалагдах (үгүй бол 404 `NOT_IN_FAMILY`); **Manager** — OWNER/PARENT (үгүй бол 403 `FORBIDDEN`).

---

## 2. Auth — `src/auth`

| Method | Path | Эрх | Request | Response (`data`) | Алдаа |
|---|---|---|---|---|---|
| POST | `/auth/register` 🔒 | Public | `RegisterDto` | 201 `AuthResultDto` | 400, 409 `EMAIL_TAKEN`, 429 |
| POST | `/auth/login` 🔒 | Public | `LoginDto` | 200 `AuthResultDto` | 400, 401 `INVALID_CREDENTIALS`, 429 |
| POST | `/auth/refresh` 🔒 | Public | `{ refreshToken }` (≤200) | 200 `TokenPairDto` | 400, 401 `TOKEN_INVALID` / `SESSION_REVOKED`, 429 |
| POST | `/auth/logout` | Auth | — | `null` | 401 |
| GET | `/auth/me` | Auth | — | `MeDto` (= `GET /users/me`) | 401 |
| POST | `/auth/password/forgot` 🔒 | Public | `{ email }` | `null` (имэйл бүртгэлтэй эсэхээс үл хамааран ижил) | 400, 429 |
| POST | `/auth/password/reset` 🔒 | Public | `{ email, code: "^\d{6}$", password }` | `null`; бүх session цуцлагдана | 400 `RESET_CODE_INVALID`, 429 |

- `RegisterDto`: `email` (≤254), `password` (8–128, үсэг + тоо), `displayName` (1–50), `avatarKey?` (`USER_AVATAR_KEYS`, default `fox`), `timezone?` (IANA).
- `LoginDto`: `email`, `password` (≤128).
- `AuthResultDto`: `{ user: MeDto, tokens: TokenPairDto }`.
- `TokenPairDto`: `{ accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt }` (ISO). Access JWT `JWT_ACCESS_TTL_SECONDS` (default 900), refresh `REFRESH_TOKEN_TTL_DAYS` (default 30), refresh бүрт эргэнэ. Дэлгэрэнгүй: `docs/SECURITY.md`.

## 3. Users — `src/users`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/users/me` | Auth | — | `MeDto` | 401 |
| PATCH | `/users/me` | Auth | `UpdateMeDto` | `MeDto` | 400, 401 |
| PUT | `/users/me/photo` | Auth | `{ image: base64 (≤90 000 тэмдэгт) }` | `MeDto` | 400 `INVALID_IMAGE`, 401, 413 |
| DELETE | `/users/me/photo` | Auth | — | `MeDto` | 401 |
| DELETE | `/users/me` 🔒 | Auth | `{ password }` (1–128) | **204** (body-гүй) | 400 `VALIDATION_ERROR`, 401 `INVALID_PASSWORD`, 409 `OWNER_MUST_TRANSFER`, 429 |
| GET | `/users/:id/photo` | Auth; зөвхөн өөрөө эсвэл нэг гэр бүлийн гишүүн | — | **raw bytes** (`Content-Type` = jpeg/png/webp, `Cache-Control: private, max-age=31536000, immutable`) | 401, 404 `PHOTO_NOT_FOUND` (эрхгүй ч 404) |

**`DELETE /users/me` — бүртгэл устгах** (`src/users/account-deletion.service.ts`, App Store 5.1.1(v)):
- Нууц үгээр дахин баталгаажуулна; буруу бол 401 `INVALID_PASSWORD` (бусад мэдээлэл задлахгүй). Mobile client энэ кодыг refresh хийх шалтгаан гэж үзэхгүй.
- Гэр бүлээс одоогийн "гарах" логикоор гарна (ARCHITECTURE §3): OWNER өөр гишүүнтэй бол 409 `OWNER_MUST_TRANSFER` ("Гэр бүлээс гарахаас өмнө эзэмшигчийн эрхээ өөр гишүүнд шилжүүлнэ үү."), юу ч өөрчлөгдөхгүй; ганцаараа бол гэр бүл soft-delete + урилгууд revoke. Pending reward хүсэлт `CANCELLED`, habit assignment устана.
- Амжилттай бол нэг serializable transaction-д: бүх `AuthSession` revoke (`ACCOUNT_DELETED`) → access/refresh token шууд хүчингүй; push token, нууц үг сэргээх код, профайл зураг, AI өгөгдөл (яриа+мессеж, санал, төлөвлөгөө, insight, pet AI мессеж, usage log, AI тохиргоо), notification inbox, sync operation устна; хэрэглэгчийн үүсгэсэн идэвхтэй урилга revoke; хэрэглэгчийн бичсэн чөлөөт текст: completion-ий `note` болон өөрийн reward redemption-ий `note` → `null` (эцэг эхийн `decisionNote` хадгалагдана), pet-ийн нэр → `Бамбаа` (species/level/XP/accessory хэвээр); хэрэглэгчийн үүсгэсэн PERSONAL дадал: completion-гүй бол hard delete (schedule/assignment/streak/AI plan item cascade), completion-тэй бол `title: "Устгагдсан дадал"`, `description`/`reminderTime: null`, `status: ARCHIVED`, `deletedAt` (completion мөр `onDelete: Restrict`). FAMILY дадал, completion мөр, XP ledger хадгалагдана (anonymize хийсэн `User`-ээр); профайл → `displayName: "Устгагдсан хэрэглэгч"`, `avatarKey: fox`, `photoUpdatedAt: null`, `notificationSettings: {}`; `User` → `email: deleted+<id>@invalid`, ашиглагдахгүй `passwordHash`, `status: DISABLED`, `deletedAt` тавигдана. Audit `USER_DELETED` (ip-тэй).
- Үлдэх: `User` мөр (anonymized), completion түүх, append-only XP ledger, streak/achievement/pet/quest progress, audit log — бүгд anonymized `User`-ээр холбогдоно.
- Устгасан хэрэглэгч дахин нэвтрэх боломжгүй; ижил имэйлээр шинээр бүртгүүлж болно (шинэ хэрэглэгч, хуучин өгөгдөлгүй).

- `MeDto`: `{ id, email, createdAt, profile: { displayName, avatarKey, photoUrl, timezone, locale, onboardingCompletedAt }, family: { id, name, avatarKey, memberId, role } | null, gamification: { level, lifetimeXP, balanceXP } }`.
- `UpdateMeDto`: `displayName?`, `avatarKey?`, `timezone?`, `onboardingCompleted?: boolean`.
- Зураг: decode хийсний дараа ≤ 64 KB, төрлийг magic byte-аар таньна (`src/users/photos.service.ts`). `photoUrl` = `/api/v1/users/<id>/photo?v=<photoUpdatedAt>`.

## 4. Families & invites — `src/families`, `src/invites`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| POST | `/families` | Auth (гэр бүлгүй) | `CreateFamilyDto` | 201 `FamilyDto` (caller = OWNER) | 400, 401, 409 `ALREADY_IN_FAMILY` |
| GET | `/families/current` | Member | — | `FamilyDto` | 401, 404 `NOT_IN_FAMILY` |
| PATCH | `/families/current` | Manager | `UpdateFamilyDto` | `FamilyDto` | 400, 401, 403, 404 |
| GET | `/families/current/members` | Member | — | `FamilyMemberDto[]` | 401, 404 |
| PATCH | `/families/current/members/:id` | OWNER | `{ role: PARENT\|MEMBER\|CHILD }` | `FamilyMemberDto[]` | 400 `CANNOT_TARGET_SELF`, 401, 403, 404 `MEMBER_NOT_FOUND` |
| DELETE | `/families/current/members/:id` | Member (өөрийгөө = гарах) / OWNER, PARENT (бусдыг) | — | `{ familyDissolved: boolean }` | 400, 401, 403, 404, 409 `OWNER_MUST_TRANSFER` |
| POST | `/families/current/transfer-ownership` | OWNER | `{ memberId: uuid }` | `FamilyMemberDto[]` (caller → PARENT) | 400 `CANNOT_TARGET_SELF`, 401, 403, 404 |
| POST | `/families/current/invites` | Manager | `CreateInviteDto` | 201 `CreatedInviteDto` (`code` зөвхөн нэг удаа) | 400, 401, 403, 404 |
| GET | `/families/current/invites` | Manager | — | `InviteDto[]` (идэвхтэй) | 401, 403, 404 |
| DELETE | `/families/current/invites/:id` | Manager | — | `null` | 400, 401, 403, 404 |
| POST | `/families/join` 🔒 | Auth | `{ code }` (≤20, `[A-Za-z0-9\s-]`) | `FamilyDto` | 400, 401, 404 `INVITE_INVALID`, 409 `ALREADY_IN_FAMILY` / `FAMILY_FULL`, 410 `INVITE_EXPIRED` / `INVITE_USED_UP`, 429 |

- `CreateFamilyDto`: `name` (1–60), `avatarKey?` (`FAMILY_AVATAR_KEYS`), `timezone?` (default: үүсгэгчийн timezone).
- `UpdateFamilyDto`: `name?`, `avatarKey?`, `timezone?`, `leaderboardEnabled?`.
- `FamilyDto`: `{ id, name, avatarKey, timezone, plan, createdAt, memberCount, myMemberId, myRole, leaderboardEnabled, gamification: { lifetimeXP, level } }`.
- `FamilyMemberDto`: `{ id (FamilyMember id), userId, displayName, avatarKey, photoUrl, role, joinedAt, isMe }`.
- `CreateInviteDto`: `role?` (PARENT\|MEMBER\|CHILD, default MEMBER; OWNER → PARENT/MEMBER/CHILD, PARENT → MEMBER/CHILD урина), `maxUses?` (1–20, default 1), `expiresInHours?` (1–168, default `INVITE_TTL_HOURS`=72).
- `InviteDto`: `{ id, role, maxUses, usedCount, expiresAt, createdAt, createdByName }`.
- Устгах дүрэм (`canRemoveMember`): OWNER-ийг хасахгүй; PARENT зөвхөн MEMBER/CHILD-ийг. OWNER өөр гишүүнтэй үед гарахын өмнө эрхээ шилжүүлнэ; ганцаараа бол гэр бүл soft-delete. Гарахад хүлээгдэж буй reward хүсэлтүүд цуцлагдана.

## 5. Habits — `src/habits`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| POST | `/habits` | Auth (PERSONAL) / Manager (FAMILY) | `CreateHabitDto` | 201 `HabitDetailDto` | 400 `VALIDATION_ERROR`/`INVALID_ASSIGNEES`, 401, 403, 404, 422 `DATE_OUT_OF_RANGE` |
| GET | `/habits?scope=all\|personal\|family\|today&status=ACTIVE\|ARCHIVED` | Auth | query | `HabitDto[]` | 400, 401 |
| GET | `/habits/:id` | харах эрхтэй | — | `HabitDetailDto` | 400, 401, 404 `HABIT_NOT_FOUND` |
| PATCH | `/habits/:id` | удирдах эрхтэй | `UpdateHabitDto` | `HabitDetailDto` | 400, 401, 403, 404, 422 |
| DELETE | `/habits/:id` | удирдах эрхтэй | — | `null` (soft delete, түүх үлдэнэ) | 400, 401, 403, 404 |
| POST | `/habits/:id/assignments` | удирдах эрхтэй (FAMILY) | `{ userIds: uuid[1..200] }` | `HabitDetailDto` | 400, 401, 403, 404 |
| GET | `/habits/:id/calendar?month=YYYY-MM` | харах эрхтэй | query | `HabitCalendarDto` | 400, 401, 404 |

Эрх (`src/habits/habit-policy.ts`): PERSONAL — зөвхөн үүсгэгч харна/удирдна/биелүүлнэ. FAMILY — гэр бүлийн бүх гишүүн харна, OWNER/PARENT удирдна, **зөвхөн оноогдсон** гишүүн биелүүлнэ. Харах эрхгүй бол 404 (байгаа эсэхийг ил гаргахгүй).

- `CreateHabitDto`: `title` (1–80), `description?` (≤500), `icon?` (`HABIT_ICON_KEYS`), `color?` (`HABIT_COLORS`), `type` (PERSONAL\|FAMILY), `completionMode` (FAMILY-д заавал: PER_MEMBER\|SHARED), `difficulty?`, `scheduleDays` (0–6, 1–7 давхардалгүй), `assignedUserIds?` (FAMILY; default бүх гишүүн), `startDate?`/`endDate?` (`YYYY-MM-DD`, default өнөөдөр), `reminderTime?` (`HH:mm`). `timezone` талбар **байхгүй** — сервер тогтооно.
- `UpdateHabitDto`: `title?`, `description?` (null = арилгах), `icon?`, `color?`, `difficulty?`, `scheduleDays?`, `endDate?` (nullable), `reminderTime?` (nullable), `status?` (ACTIVE\|ARCHIVED). `type`, `completionMode` өөрчлөгдөхгүй.
- `HabitDto`: `{ id, type, completionMode, title, description, icon, color, difficulty, xpReward, status, startDate, endDate, reminderTime, timezone, scheduleDays, familyId, creatorId, assignees: PersonRef[], canManage, canComplete, today: { date, isScheduled, isCompleted, completionId, completedBy, canUndo }, streak: { current, longest } }`.
- `HabitDetailDto` = `HabitDto` + `todayByMember: (PersonRef & { completed })[] | null` (PER_MEMBER).
- `HabitCalendarDto`: `{ month, today, days: { date, isScheduled, isCompleted, isFuture }[], scheduledCount, completedCount }`.
- `PersonRef` (`src/common/dto/person-ref.dto.ts`): `{ userId, displayName, avatarKey, photoUrl }`.

## 6. Completions — `src/completions`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| POST | `/habits/:id/completions` | биелүүлэх эрхтэй | `CompleteHabitDto` | **201** `CompletionResultDto` (шинэ) / **200** (`replayed: true`) | 400, 401, 403 `NOT_ASSIGNED`, 404, 409 `ALREADY_COMPLETED` / `IDEMPOTENCY_KEY_REUSED` / `HABIT_NOT_ACTIVE`, 422 `DATE_OUT_OF_RANGE` / `NOT_SCHEDULED_TODAY` |
| GET | `/habits/:id/completions?page&limit` | харах эрхтэй | pagination (default 30) | `CompletionDto[]` + `meta` | 400, 401, 404 |
| DELETE | `/completions/:id` | зөвхөн биелүүлсэн гишүүн | — | `UndoResultDto` | 400, 401, 404 `COMPLETION_NOT_FOUND`, 409 `UNDO_WINDOW_PASSED` / `XP_ALREADY_SPENT` |

- `CompleteHabitDto`: `idempotencyKey` (UUID), `localDate?` (онлайн үед зөвхөн өнөөдөр — серверийн цагаар, дадлын timezone), `note?` (≤280).
- `CompletionResultDto`: `{ completion: CompletionDto, streak, replayed, rewards: { personalXP, familyXP, petXP }, gamification: LevelState, family: LevelState | null, pet: PetProgress | null, achievementsUnlocked[], accessoriesUnlocked[], questsCompleted[] }`.
- `CompletionDto`: `{ id, habitId, localDate, completedBy: PersonRef, note, source, createdAt }`.
- `LevelState`: `{ level, lifetimeXP, balanceXP, xpIntoLevel, xpForNextLevel, leveledUp }`.
- `UndoResultDto`: `{ habitId, streak, rewards, gamification, … }` — XP REVERSAL мөрөөр буцна; зарцуулсан XP бол 409 `XP_ALREADY_SPENT`. Зөвхөн өнөөдрийн биелэлт.
- Нэг transaction: idempotency → эрх → огноо/хуваарь → insert (`completionKey` UNIQUE) → streak → XP (personal, family, pet) → статистик → achievement → quest. SHARED дадлыг өөр гишүүн аль хэдийн биелүүлсэн бол 409 `ALREADY_COMPLETED` (хэн биелүүлснийг `details`-д).

## 7. Gamification — `src/gamification`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/gamification/me` | Auth | — | `MyGamificationDto` | 401 |
| GET | `/gamification/family` | Member | — | `FamilyGamificationDto` | 401, 404 |
| GET | `/gamification/me/transactions?page&limit` | Auth | pagination (default 30) | `XpTransactionDto[]` + `meta` | 400, 401 |
| GET | `/gamification/leaderboard?period=week\|month\|all` | Member | query (default `week`) | `LeaderboardDto` | 400, 401, 404 |
| GET | `/gamification/achievements` | Auth | — | `AchievementDto[]` | 401 |

- `MyGamificationDto`: `{ level, lifetimeXP, balanceXP, xpIntoLevel, xpForNextLevel, totalCompletions, completionDays, bestStreak, achievementsUnlocked, achievementsTotal }`.
- `FamilyGamificationDto`: `{ familyId, name, avatarKey, level, lifetimeXP, xpIntoLevel, xpForNextLevel, questsCompleted, weekXP, leaderboardEnabled }`.
- `XpTransactionDto`: `{ id, kind, amount, sourceType, title, createdAt }` (зөвхөн PERSONAL wallet).
- `LeaderboardDto`: `{ period, enabled, startsAt, entries: { rank, userId, displayName, avatarKey, photoUrl, role, xp, level, isMe }[] }` — зөвхөн өөрийн гэр бүл; `leaderboardEnabled=false` үед `enabled:false`.
- `AchievementDto`: `{ id, key, title, icon, xpReward, condition, threshold, progress, unlockedAt }`.

## 8. Pet — `src/pets`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/pet/me` | Auth | — | `PetDto` (анх хандахад үүснэ) | 401 |
| PATCH | `/pet/me` | Auth | `{ name?: 1–30, species?: FOX\|SNOW_FOX\|NIGHT_FOX }` | `PetDto` | 400, 401 |
| POST | `/pet/me/care` | Auth | `{ type: PET\|FEED\|PLAY\|BATH, idempotencyKey: uuid }` | `CareResultDto` | 400, 401, **429 `CARE_COOLDOWN`** |
| GET | `/pet/me/accessories` | Auth | — | `AccessoryDto[]` | 401 |
| POST | `/pet/me/accessories/:id/equip` | Auth | — | `PetDto` | 400, 401, 403 `ACCESSORY_LOCKED`, 404 `ACCESSORY_NOT_FOUND` |
| POST | `/pet/me/accessories/:id/unequip` | Auth | — | `PetDto` | 400, 401, 403, 404 |
| GET | `/pet/me/history?page&limit` | Auth | pagination (default 20) | `PetHistoryItemDto[]` + `meta` | 400, 401 |

- `PetDto`: `{ id, name, species, level, lifetimeXP, xpIntoLevel, xpForNextLevel, happiness, mood, lastCaredAt, care: { type, xp, happiness, cooldownMinutes, availableAt }[], equipped: { id, key, name, slot, assetKey }[], accessoriesUnlocked, accessoriesTotal }`.
- `CareResultDto`: `{ petXP, happinessDelta, replayed, leveledUp, pet, accessoriesUnlocked[], questsCompleted[], achievementsUnlocked[] }`.
- `AccessoryDto`: `{ id, key, name, slot, rarity, assetKey, unlockType, requirement, progress, unlocked, equipped, unlockedAt }`.
- `PetHistoryItemDto`: `{ id, amount, title, createdAt }`.

## 9. Quests — `src/quests`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/quests` | Auth | — | `QuestDto[]` (идэвхтэй, одоогийн үеийн явцтай) | 401 |
| GET | `/quests/:id` | Auth (харагдах quest) | — | `QuestDto` | 400, 401, 404 `QUEST_NOT_FOUND` |
| POST | `/quests/:id/claim` | Auth (FAMILY quest-ийг гэр бүлийн аль ч гишүүн) | — | `ClaimResultDto` | 400, 401, 404, 409 `QUEST_NOT_COMPLETED` / `QUEST_ALREADY_CLAIMED` |

- `QuestDto`: `{ id, key, title, icon, period, scope, goalType, target, progress, status, xpReward, familyXpReward, periodKey, resetsAt, claimedAt, claimedBy: PersonRef | null }`.
- `ClaimResultDto`: `{ quest, rewards, gamification, family: LevelState | null, achievementsUnlocked[] }`.
- Quest үүсгэх/засах API **байхгүй** (`MANAGE_QUESTS` permission тодорхойлогдсон ч ашиглагдаагүй).

## 10. Rewards & redemptions — `src/rewards`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/rewards` | Member (Manager идэвхгүйг ч харна) | — | `RewardDto[]` | 401, 404 |
| POST | `/rewards` | Manager | `CreateRewardDto` | 201 `RewardDto[]` (бүх каталог) | 400, 401, 403, 404 |
| PATCH | `/rewards/:id` | Manager | `UpdateRewardDto` | `RewardDto[]` | 400, 401, 403, 404 `REWARD_NOT_FOUND` |
| DELETE | `/rewards/:id` | Manager | — | `null` (soft; хүлээгдэж буй хүсэлт цуцлагдана) | 400, 401, 403, 404 |
| POST | `/rewards/:id/redeem` | Member | `{ idempotencyKey: uuid, note?: ≤280 }` | 201 `RedemptionDto` (XP хасахгүй) | 400, 401, 404, 409 `INSUFFICIENT_XP` / `IDEMPOTENCY_KEY_REUSED` |
| GET | `/redemptions?scope=mine\|family&status=` | Member (`family` → Manager) | query (default `mine`) | `RedemptionDto[]` | 400, 401, 403, 404 |
| POST | `/redemptions/:id/approve` | Manager | `{ note?: ≤280 }` | `RedemptionDecisionResultDto` (XP нэг удаа SPEND) | 400, 401, 403 `CANNOT_DECIDE_OWN`, 404 `REDEMPTION_NOT_FOUND`, 409 `REDEMPTION_INVALID_STATE` / `INSUFFICIENT_XP` |
| POST | `/redemptions/:id/reject` | Manager | `{ note? }` | `RedemptionDecisionResultDto` | 400, 401, 403, 404, 409 |
| POST | `/redemptions/:id/complete` | Manager | — | `RedemptionDecisionResultDto` (APPROVED → REDEEMED) | 400, 401, 403, 404, 409 |
| POST | `/redemptions/:id/cancel` | хүсэлт гаргагч өөрөө | — | `RedemptionDecisionResultDto` | 400, 401, 404, 409 |

- `CreateRewardDto`: `title` (1–80), `description?` (≤280), `icon?` (`REWARD_ICON_KEYS`), `xpCost` (10–100 000). `UpdateRewardDto`: бүгд optional + `isActive?`.
- `RewardDto`: `{ id, title, description, icon, xpCost, isActive, createdBy: PersonRef, createdAt, availableXP, canRedeem }`. `availableXP` = balance − хүлээгдэж буй хүсэлтүүдийн нийлбэр.
- `RedemptionDto`: `{ id, reward: { id, title, icon }, xpCost, status, note, decisionNote, requester, decidedBy, createdAt, decidedAt, redeemedAt, canDecide, canCancel, canComplete }`.
- `RedemptionDecisionResultDto`: `{ redemption, requesterWallet: LevelState | null }`.
- Өөрийн хүсэлтийг шийдэх: гэр бүлд >1 manager байвал 403 `CANNOT_DECIDE_OWN`.

## 11. AI — `src/ai` (`ai.controller.ts`)

AI дуудлага бүр `AIOrchestrator`-оор (`src/ai/ai-orchestrator.service.ts`): идэвхжүүлэлт → өдрийн квот → token хязгаар → provider → zod шалгалт → гаралтын аюулгүй байдал → `AIUsageLog`.
AI-ийн нийтлэг алдаа: 503 `AI_DISABLED` (тохиргоо/key/opt-out), 429 `AI_QUOTA_EXCEEDED` (`AI_DAILY_USER_LIMIT`, default 10/өдөр, хэрэглэгчийн timezone), 400 `BAD_REQUEST` (prompt > `AI_MAX_INPUT_TOKENS`), 422 `AI_REFUSED`, 502 `AI_BAD_OUTPUT`, 503 `AI_UNAVAILABLE`.

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/ai/status` | Auth | — | `{ enabled, reason: NOT_CONFIGURED\|DISABLED\|USER_DISABLED\|null, dailyLimit, usedToday, remainingToday }` | 401 |
| GET | `/ai/preferences` | Auth | — | `AIPreferencesDto` | 401 |
| PATCH | `/ai/preferences` | Auth | `{ aiEnabled?, goals?: ≤500\|null, availableMinutesPerDay?: 5–600\|null, preferredDifficulty?\|null }` | `AIPreferencesDto` | 400, 401 |
| POST | `/ai/coach/recommendations` 🔒 | Auth | `{ goal: 1–500, idempotencyKey: uuid }` | 201 `RecommendationDto[]` (≤3, PENDING) | 400, 401, 422, 429, 502, 503 |
| GET | `/ai/coach/recommendations?status=` | Auth | `PENDING\|ACCEPTED\|REJECTED\|EXPIRED` (default PENDING) | `RecommendationDto[]` | 400, 401 |
| POST | `/ai/coach/recommendations/:id/accept` | Auth | `{ title?: ≤80, scheduleDays?: 0–6[], reminderTime?: HH:mm }` | `{ recommendation, habit: HabitDetailDto }` (PERSONAL дадал `HabitsService.create`-ээр) | 400, 401, 404 `RECOMMENDATION_NOT_FOUND`, 409 `RECOMMENDATION_DECIDED`, 410 `RECOMMENDATION_EXPIRED` |
| POST | `/ai/coach/recommendations/:id/reject` | Auth | `{ reason?: ≤300 }` | `RecommendationDto` | 400, 401, 404, 409, 410 |
| POST | `/ai/coach/chat` 🔒 | Auth | `{ conversationId?: uuid, message: 1–1000, clientKey: uuid }` | `{ conversationId, userMessage, assistantMessage }` | 400, 401, 404 `CONVERSATION_NOT_FOUND`, 422, 429, 502, 503 |
| GET | `/ai/conversations` | Auth | — | `{ id, title, lastMessageAt, createdAt }[]` | 401 |
| GET | `/ai/conversations/:id` | Auth (өөрийнх) | — | `ConversationDto` (+ `messages[]`) | 401, 404 |
| DELETE | `/ai/conversations/:id` | Auth (өөрийнх) | — | `null` | 401, 404 |
| POST | `/ai/planner/generate` 🔒 | Auth | `{ idempotencyKey: uuid, availableFrom?: HH:mm, availableTo?: HH:mm }` | 201 `PlanDto` (DRAFT) | 400, 401, 409, 429, 502, 503 |
| GET | `/ai/planner?date=YYYY-MM-DD` | Auth | query (default өнөөдөр) | `{ date, active: PlanDto\|null, draft: PlanDto\|null }` | 400, 401 |
| POST | `/ai/planner/:id/confirm` | Auth (өөрийнх) | — | `PlanDto` (ACTIVE, өдөрт нэг) | 401, 404, 409, 410 |
| POST | `/ai/planner/:id/regenerate` 🔒 | Auth (өөрийнх) | `{ idempotencyKey: uuid }` | 201 `PlanDto` | 400, 401, 404, 409, 429, 502, 503 |
| POST | `/ai/pet/interact` | Auth | `{ event?: PET_EVENTS }` | `{ event, message, emotion, animation, suggestedAction, source: TEMPLATE\|AI }` | 400, 401 |
| GET | `/ai/analytics/weekly` | Auth | — | `AnalyticsDto` | 401 |
| GET | `/ai/analytics/monthly` | Auth | — | `AnalyticsDto` | 401 |

- `RecommendationDto`: `{ id, status, goal, proposal: { title, description, icon, difficulty, frequency, scheduleDays, estimatedMinutes, reason, expectedBenefit }, createdHabitId, expiresAt, createdAt }`.
- `PlanDto`: `{ id, date, status, summary, warnings: { code, message }[], totalMinutes, confirmedAt, createdAt, items: { id, habitId, title, startTime, durationMinutes, order, note, completed }[] }`.
- `AnalyticsDto`: `{ metrics: HabitMetricsDto, insight: { summary, positiveHighlights[], improvementAreas[], suggestions[], periodComparison } | null, insightStatus: READY\|NO_DATA\|DISABLED\|UNAVAILABLE, insightMessage }` — metrics AI-гүй ч буцна; AI алдаа HTTP алдаа болохгүй, `insightStatus`-аар.
- `/ai/pet/interact`: template-first; зөвхөн тусгай event-д AI (өдөрт нэг cache), алдаа/квот үед template — HTTP алдаа буцаахгүй.

## 12. Notifications — `src/notifications`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| GET | `/notifications?page&limit` | Auth | pagination (default 20) | `NotificationDto[]` + `meta` | 400, 401 |
| GET | `/notifications/unread-count` | Auth | — | `{ unread }` | 401 |
| POST | `/notifications/read-all` | Auth | — | `{ unread }` | 401 |
| POST | `/notifications/:id/read` | Auth (өөрийнх) | — | `NotificationDto` | 401, 404 |
| PUT | `/notifications/push-token` | Auth | `{ token: ExponentPushToken[...] (≤255), platform: IOS\|ANDROID }` | `null` | 400, 401 |
| DELETE | `/notifications/push-token` | Auth | `{ token: ≤255 }` | `null` | 400, 401 |

`NotificationDto`: `{ id, type, title, body, data, readAt, createdAt }`.

## 13. Offline sync — `src/sync`

| Method | Path | Эрх | Request | Response | Алдаа |
|---|---|---|---|---|---|
| POST | `/sync/push` | Auth | `{ operations: SyncOperationInput[1..100] }` | 200 `{ serverTime, results: SyncOperationResult[] }` (илгээсэн дарааллаар) | 400, 401, 429 |
| GET | `/sync/pull` | Auth | `?since=ISO8601` (хүлээн авна, **ашиглагддаггүй**) | `{ serverTime, habits: HabitDto[], gamification: MyGamificationDto, family: FamilyDto\|null, members: FamilyMemberDto[], pendingOperations }` | 400, 401 |
| GET | `/sync/status` | Auth | — | `{ serverTime, offlineWindowDays, counts, lastProcessedAt, recent: { operationId, type, status, errorCode, createdAt, processedAt }[] (≤20) }` | 401 |

- `SyncOperationInput`: `{ operationId: uuid, type: HABIT_COMPLETION\|COMPLETION_UNDO\|PET_CARE, createdAt: ISO8601, payload: object }`.
  - `HABIT_COMPLETION`: `{ habitId, localDate, idempotencyKey, note? }` — өнгөрсөн `OFFLINE_SYNC_WINDOW_DAYS` (default 3) хоног хүртэл, ирээдүй хориотой.
  - `COMPLETION_UNDO`: `{ completionId }`.
  - `PET_CARE`: `{ type, idempotencyKey }`.
- `SyncOperationResult`: `{ operationId, type, status: PROCESSED\|REJECTED\|CONFLICT\|FAILED, errorCode, message, replayed, data }`. PROCESSED/REJECTED/CONFLICT — эцсийн; FAILED — түр, client backoff-оор дахин илгээнэ. Үйлдэл бүр тусдаа (partial success); онлайн route-уудтай ижил service-ээр явдаг тул XP/streak/quest дүрэм ижил.

## 14. Health

| Method | Path | Эрх | Response |
|---|---|---|---|
| GET | `/health` | Public, throttle-гүй | `{ status: "ok", database: "up", time }` |

## 15. Зөрчил / нээлттэй асуулт

1. **ARCHITECTURE §5-ын хүснэгт бүрэн биш:** `/auth/password/forgot|reset`, `/users/me/photo`, `/users/:id/photo`, `/notifications/*` байхгүй (зарим нь §10–11-д). Мөн §5-д "rate limit (RATE_LIMIT_AUTH/мин)" нь зөвхөн register/login/refresh гэсэн ч код дээр sensitive limiter **нь password forgot/reset, `/families/join`, AI recommendations/chat/planner generate/regenerate**-д ч үйлчилнэ.
2. **Spec §9 habit create жишээ** `schedule` ба `timezone` талбартай; код `scheduleDays` хүлээн авдаг, `timezone`-г хүлээн авахгүй (`forbidNonWhitelisted` → 400). Timezone-г сервер тогтооно (PERSONAL: үүсгэгчийн profile, FAMILY: гэр бүл).
3. **Spec §9 completion response жишээ** нь `success`-ийн хажууд шууд `completion` (`status: "COMPLETED"`) байна; код `data` envelope-д ороосон, `CompletionDto`-д `status` талбар байхгүй.
4. **`GET /sync/pull?since=`** нь DTO-д validate хийгддэг ч service ашигладаггүй — үргэлж бүтэн snapshot. Spec "Өөрчлөлт татах" (delta) гэж бичсэн.
5. **AI throttling нь IP-аар** (sensitive limiter); хэрэглэгч тус бүрийн rate limit байхгүй — `docs/SECURITY.md` §9.
6. **`MANAGE_QUESTS` permission** тодорхойлогдсон ч quest удирдах endpoint байхгүй (ARCHITECTURE §8: "гэр бүлийн өөрийн quest үүсгэх → дараа").
7. **Streak хамгаалалт (ARCHITECTURE §13)** — pause/freeze API байхгүй; `UpdateHabitDto.status` `PAUSED`-ийг хүлээн авахгүй. Төлөвлөгдсөн.
8. **Notification тохиргоо:** spec "Notification-ийн давтамж/цагийг хэрэглэгч тохируулна" гэдэг; `UserProfile.notificationSettings` байгаа ч API байхгүй.
9. ~~**Account устгах endpoint байхгүй**~~ — шийдэгдсэн 2026-12-17: `DELETE /users/me` (дээрх Users хэсэг).
10. **`PUT /users/me/photo` хэт том зураг** нь 413 биш 400 `INVALID_IMAGE` буцаана (64 KB-аас том ч body limit-д багтвал); 413 нь зөвхөн Express body limit (~100 KB)-ээс хэтэрвэл.
