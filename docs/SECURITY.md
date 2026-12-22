# Family Habit — Аюулгүй байдал

> Эх сурвалж: `backend/src/auth`, `backend/src/common`, `backend/src/config/env.ts`, `backend/src/families`, `backend/src/ai`, `backend/test/security.e2e-spec.ts`. Огноо: 2026-12-10.
> Кодын **одоогийн** байдлыг тайлбарлана. Мэдэгдэж буй сул тал §11, зөрчил §12.

## 1. Ерөнхий зарчим

- Client-ийн илгээсэн `userId`, `familyId`, role, XP дүн, completion owner-т **итгэхгүй** (spec §9 "API security"). Identity нь зөвхөн access token-оос, гэр бүл ба role нь зөвхөн DB membership-ээс.
- Бүх route default-аар хамгаалагдсан (global guard); нээлттэй route-ийг `@Public()`-ээр тодорхой зарлана.
- Алдааны хариунд stack trace, SQL, Prisma meta хэзээ ч гарахгүй (`AllExceptionsFilter`).
- Мөнгөтэй төстэй XP-ийн өөрчлөлт бүр transaction + unique idempotency key + append-only ledger-тэй (`docs/ERD.md` §3.4).

## 2. Authentication

### 2.1 Access token (`src/auth/token.service.ts`, `src/auth/jwt-auth.guard.ts`)
- JWT **HS256**, secret `JWT_ACCESS_SECRET` (≥ 32 тэмдэгт, env-д шалгагдана). Claim: `sub` (userId), `sid` (sessionId), `iss = family-habit-api`, `aud = family-habit-app`.
- Хугацаа `JWT_ACCESS_TTL_SECONDS` (default 900 = 15 мин, 60–86 400).
- Шалгалт: `algorithms: ['HS256']` (`alg:none`, өөр algorithm татгалзана), issuer, audience, хугацаа, `sub`/`sid` UUID хэлбэр. Алдаа бүр → 401 `TOKEN_INVALID`.
- **Хүсэлт бүрт** `AuthSession`-ийг DB-ээс уншиж: байгаа, `userId` таарсан, `revokedAt` хоосон, хугацаа дуусаагүй, хэрэглэгч `ACTIVE` ба `deletedAt` хоосон эсэхийг шалгана → үгүй бол 401 `SESSION_REVOKED`. Тиймээс logout, reuse detection, нууц үг сэргээлт нь access token-ийн хугацаа дуусахыг хүлээлгүй шууд үйлчилнэ.

### 2.2 Refresh token (rotation)
- Opaque `<sessionId>.<secret>`; `secret` = 32 санамсаргүй byte (base64url). DB-д зөвхөн **SHA-256 hash** (`AuthSession.refreshTokenHash`).
- Хугацаа `REFRESH_TOKEN_TTL_DAYS` (default 30), refresh бүрт сунгагдана.
- `POST /auth/refresh` бүрт шинэ secret үүсгэнэ. Шинэчлэлт нь **compare-and-swap** (`updateMany where refreshTokenHash = хуучин AND revokedAt IS NULL`) — зэрэг хоёр refresh-ээс зөвхөн нэг нь амжина.
- **Reuse detection:** хүчинтэй session-д хуучин (аль хэдийн эргэсэн) secret ирвэл тухайн session `REUSE_DETECTED` шалтгаанаар цуцлагдаж, `SESSION_REUSE_DETECTED` audit бичигдэнэ (hash-ийг `timingSafeEqual`-аар харьцуулна).
- `POST /auth/logout` одоогийн session-ийг `LOGOUT` шалтгаанаар цуцална.
- Mobile token-ийг зөвхөн SecureStore-д (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`) хадгална, SQLite/AsyncStorage-д plaintext биш (ARCHITECTURE §3).

### 2.3 Нууц үг (`src/auth/password.service.ts`, `src/auth/dto/auth.dto.ts`)
- **Argon2id**, m = 19 456 KiB, t = 2, p = 1 (OWASP).
- Бодлого: 8–128 тэмдэгт, дор хаяж нэг үсэг (`\p{L}`) ба нэг тоо.
- Login: имэйл байхгүй үед ч **dummy hash**-тай verify хийж хариуны хугацааг тэнцүүлнэ; имэйл/нууц үг/идэвхгүй хэрэглэгч бүгд ижил 401 `INVALID_CREDENTIALS`.
- Register нь бүртгэлтэй имэйлд 409 `EMAIL_TAKEN` буцаадаг (бүртгэлийн UX-ийн төлөө — enumeration боломжтой, §11).

### 2.4 Нууц үг сэргээх (`src/auth/password-reset.service.ts`)
- `POST /auth/password/forgot`: имэйл бүртгэлтэй эсэхээс үл хамааран ижил `200 null`. Бүртгэлтэй бол 6 оронтой код (`crypto.randomInt`), хуучин идэвхтэй кодуудыг хүчингүй болгоно, DB-д зөвхөн **HMAC-SHA256** (`password-reset:<userId>:<code>`, pepper = `INVITE_TOKEN_SECRET`).
- TTL `PASSWORD_RESET_TTL_MINUTES` (default 15, 5–120). Нэг кодонд **5 буруу оролдлого** (conditional increment → зэрэг таавар хязгаараас хэтрэхгүй).
- Амжилттай reset: кодыг нэг удаа claim (CAS), нууц үг солих, **хэрэглэгчийн бүх session-ийг** `PASSWORD_RESET`-ээр цуцлах, audit — нэг transaction-д.
- Имэйл: Resend HTTP API (`src/mail/mail.service.ts`), 10 сек timeout, хэзээ ч throw хийхгүй.

### 2.5 Бүртгэл устгах (`src/users/account-deletion.service.ts`)
- `DELETE /api/v1/users/me` `{ password }` — нууц үгээр дахин баталгаажуулна (argon2 verify transaction-оос гадна, хэрэглэгч олдохгүй ч dummy hash-аар шалгана), буруу бол 401 `INVALID_PASSWORD`. Sensitive limiter (10/мин/IP).
- Hard delete хийхгүй: completion, XP ledger (append-only), audit нь `User`-д `onDelete: Restrict`-ээр холбогдсон тул `User` мөрийг **anonymize** хийнэ: `email = deleted+<id>@invalid` (RFC 6761 `.invalid`, unique), `passwordHash = '!deleted'` (argon2 hash биш → verify үргэлж false), `status = DISABLED`, `deletedAt`; профайлын нэр "Устгагдсан хэрэглэгч", avatar `fox`, зураг/тохиргоо цэвэрлэнэ.
- Устгах: push token, нууц үг сэргээх код, профайл зураг, бүх AI өгөгдөл (яриа/мессеж, санал+feedback, төлөвлөгөө, insight, pet AI мессеж, usage log, AI тохиргоо), notification, sync operation payload, completion-гүй PERSONAL дадал (хэрэглэгчийн үүсгэсэн, soft-delete болсон ч). Хоосолно (мөр нь түүхэнд үлдэнэ): completion `note`, өөрийн redemption `note` (эцэг эхийн `decisionNote` үлдэнэ), pet нэр → `Бамбаа`, completion-тэй PERSONAL дадал → `title "Устгагдсан дадал"`, `description`/`reminderTime` null, `ARCHIVED` + `deletedAt`. Хадгална: FAMILY дадал, completion мөр, XP ledger, audit. Бүх session revoke (`ACCOUNT_DELETED`); guard/refresh нь `deletedAt`/`status`-ийг хүсэлт бүрт шалгадаг тул бусад төхөөрөмжийн token шууд хүчингүй.
- Гэр бүл: одоогийн leave дүрэм (OWNER + бусад гишүүн → 409 `OWNER_MUST_TRANSFER`; ганцаараа → гэр бүл soft-delete). Бүгд нэг serializable transaction — алдаа гарвал юу ч өөрчлөгдөхгүй.
- Үлдэх (anonymized `User`-ээр): completion, XP ledger, streak, achievement, pet (нэр нь хэрэглэгчийн өгсөн текст байж болно), quest progress, reward/redemption түүх, audit log.

## 3. Authorization (family-scoped)

- **`FamilyAccessService`** (`src/families/family-access.service.ts`): гэр бүлийг зөвхөн `FamilyMember.userId` (UNIQUE)-ээр DB-ээс олно; soft-delete болсон гэр бүлийг тооцохгүй. Гэр бүлгүй бол 404 `NOT_IN_FAMILY`. Family-scoped query бүр эндээс эхэлнэ.
- Өөр гэр бүлийн өгөгдөл (habit, reward, redemption, member, photo) → **404** (байгаа эсэхийг ил гаргахгүй).
- Role матриц — `src/families/family-policy.ts` (цэвэр функц, unit test-тэй): OWNER бүх эрх; PARENT — гэр бүл засах, урих (MEMBER/CHILD), MEMBER/CHILD-ийг хасах, гэр бүлийн дадал/reward удирдах, хүсэлт шийдэх; MEMBER, CHILD — удирдах эрхгүй. OWNER-ийг зөвхөн transfer-ээр; урилгаар OWNER өгөх боломжгүй (DTO + DB CHECK).
- Habit (`src/habits/habit-policy.ts`): PERSONAL — зөвхөн үүсгэгч; FAMILY — гэр бүлийн гишүүд харна, OWNER/PARENT удирдана, зөвхөн оноогдсон гишүүн биелүүлнэ.
- Completion undo — зөвхөн биелүүлсэн гишүүн, зөвхөн өнөөдөр (бусад нь 404/409).
- Reward хүсэлт: эцэг эх өөрийн хүсэлтийг шийдэхгүй (гэр бүлд >1 manager байвал 403 `CANNOT_DECIDE_OWN`).
- Профайл зураг: зөвхөн өөрөө ба нэг гэр бүлийн гишүүд; бусдад 404 (`src/users/photos.service.ts`).
- AI өгөгдөл (яриа, санал, төлөвлөгөө, insight) — зөвхөн `userId`-аар шүүнэ.
- Урилгын код: 10 тэмдэгт Crockford base32 (~50 bit), DB-д зөвхөн **HMAC-SHA256** (`INVITE_TOKEN_SECRET`), хугацаа + `maxUses` + revoke; `usedCount`-ийг conditional update-ээр нэмдэг тул зэрэг join `maxUses`-ээс хэтрэхгүй.

## 4. Rate limiting ба throttling

`@nestjs/throttler` 6.8 (`src/app.module.ts`), **IP + route**-аар (default tracker `req.ip`; production-д `trust proxy = 1`, `src/app.setup.ts`). Storage — default **in-memory** (процесс тус бүрт, restart-д тэглэгдэнэ).

| Throttler | Хязгаар | Хамрах хүрээ |
|---|---|---|
| `default` | `RATE_LIMIT_DEFAULT` (120) / 60 сек | Бүх route (`/health`-ээс бусад) |
| `sensitive` | `RATE_LIMIT_AUTH` (10) / 60 сек | `@SensitiveRateLimit()`: `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/password/forgot`, `/auth/password/reset`, `/families/join`, `DELETE /users/me`, `/ai/coach/recommendations` (POST), `/ai/coach/chat`, `/ai/planner/generate`, `/ai/planner/:id/regenerate` |

Бусад хамгаалалт: AI өдрийн квот (`AI_DAILY_USER_LIMIT`, default 10, хэрэглэгчийн timezone-ий шөнө дундаас), pet care cooldown (429 `CARE_COOLDOWN`), нууц үг сэргээх кодын 5 оролдлого. Хэтэрвэл 429 `RATE_LIMITED`.

## 5. Input validation ба HTTP хамгаалалт

- Global `ValidationPipe` (`src/common/validation.ts`): `whitelist`, **`forbidNonWhitelisted`** (mass assignment хориг), `transform`, implicit conversion унтраалттай. Алдаа → 400 `VALIDATION_ERROR` + `details[]`.
- String-ийн урт, enum/allow-list (icon, color, avatar), UUID (`UuidPipe` бүх `:id`-д), `YYYY-MM-DD`, `HH:mm`, IANA timezone (`IsTimeZone`), Expo push token regex.
- Pagination `page ≤ 10 000`, `limit ≤ 100` (их `page` SQL OFFSET-ийг overflow хийж 500 өгдөг байсныг засав — `paginated.spec.ts`).
- JSON body limit — Express default (~100 KB); хэтэрвэл 413 `PAYLOAD_TOO_LARGE`; буруу JSON → 400 (500 биш).
- Зураг: magic byte-аар JPEG/PNG/WebP таньна (client-ийн mime-д итгэхгүй), decode хийсний дараа ≤ 64 KB.
- **Helmet** security header-ууд; **CORS**: `CORS_ORIGINS` (production-д `*` бол асахгүй), `credentials: false`, зөвхөн `x-request-id` expose.
- SQL: Prisma query builder; raw SQL зөвхөн tagged template `$queryRaw` (parameterized), жишээ нь XP wallet-ийн `SELECT … FOR UPDATE`.
- DB түвшний хамгаалалт: 19 CHECK constraint, unique key-үүд, `XPTransaction`/`AuditLog` append-only trigger (`docs/ERD.md` §5).

## 6. Secrets ба тохиргоо (`src/config/env.ts`)

- Env-ийг **Zod**-оор boot үед шалгана — дутуу/буруу бол сервер асахгүй.
- Нууц утгууд: `DATABASE_URL`, `JWT_ACCESS_SECRET` (≥32), `INVITE_TOKEN_SECRET` (≥32; урилга ба нууц үг сэргээх кодын pepper), `OPENAI_API_KEY`, `RESEND_API_KEY`, `EXPO_ACCESS_TOKEN`. Хоосон string-ийг "тохируулаагүй" гэж үзнэ.
- `OPENAI_API_KEY` зөвхөн backend-д; mobile-д хэзээ ч очихгүй.
- Swagger production-д default унтраалттай (`SWAGGER_ENABLED`).
- Дүрэм (AGENTS.md): `.env` утга, API key, DB URL-ийг хэзээ ч хэвлэхгүй, commit хийхгүй.
- Production Docker image: non-root, read-only FS, зөвхөн prod dependency (ARCHITECTURE §3, `docs/DEPLOYMENT.md`).

## 7. Logging ба PII

- Production-д JSON log (`ConsoleLogger({ json: true })`, `src/main.ts`). Request body-г log хийдэггүй; зөвхөн **5xx** алдааг `METHOD URL → status [requestId]` + stack-тай бичнэ.
- `x-request-id` нь алдааны хариу ба log-ийг холбоно.
- Log-д орж болох PII:
  - **Non-production** + `RESEND_API_KEY` байхгүй үед `MailService` имэйл хаяг ба **нууц үг сэргээх код**-ыг warn log-д бичнэ (локал тестэд зориулсан). Production-д агуулгагүй алдаа л бичнэ.
  - Хүргэгдээгүй reset код, prompt injection сэжиг — зөвхөн `userId`.
  - Resend-ийн алдааны response body-г log-д бичнэ.
- `AIUsageLog` — token, latency, model, алдааны код; **prompt, хувийн мэдээлэл хадгалахгүй**.
- `AuditLog` (append-only): гэр бүл, гишүүн, урилга, role, ownership, habit, quest claim, reward, redemption, AI санал, бүртгэл, session reuse, нууц үг сэргээлт. `ip`-г одоогоор зөвхөн `USER_REGISTERED`, `USER_DELETED`-д бичнэ. Login/logout audit хийгддэггүй.

## 8. Хүүхдийн өгөгдөл

- Профайл хамгийн бага: `displayName` (≤50) + preset `avatarKey`; нас, төрсөн өдөр, хүйс, утас хадгалахгүй (`UserProfile` comment).
- Профайл зураг (сонголттой) — зөвхөн өөрөө болон гэр бүлийн гишүүд харна, `Cache-Control: private`.
- CHILD role-д удирдах эрх байхгүй; хүүхэд өөрөө урилгаар л нэгдэнэ.
- Leaderboard зөвхөн гэр бүлийн дотор, OWNER/PARENT унтрааж болно (`Family.leaderboardEnabled`).
- Pet нь шийтгэлгүй: аз жаргал доод хязгаартай, XP/level/чимэглэл хэзээ ч хасагдахгүй.
- AI: coach context-д нэр, имэйл, гэр бүлийн нэр дамжихгүй; CHILD бол `audience: 'child'` → энгийн, насанд тохирсон өнгө аяс, аюулгүй дадал (`src/ai/context/coach-context.service.ts`, `src/ai/coach/coach.prompts.ts`). Хэрэглэгчийн текстийг `<<<USER_…>>>` хүрээнд өгөгдөл гэж дамжуулж, гаралтад URL/имэйл/утасны дугаарыг хориглоно (`src/ai/safety/guards.ts`). Хэрэглэгч AI-г унтрааж болно.
- AI яриа `AI_CONVERSATION_RETENTION_DAYS` (default 30)-оос удаан идэвхгүй бол устгагдана.

## 9. Өгөгдлийн бүрэн бүтэн байдал (race/давхардал)

| Асуудал | Хамгаалалт |
|---|---|
| Давхар completion | `completionKey` UNIQUE + `(completedById, idempotencyKey)` UNIQUE; replay → анхны хариу |
| Давхар XP | Серверийн `idempotencyKey` UNIQUE + `ON CONFLICT DO NOTHING` |
| XP-г хоёр удаа зарцуулах | Wallet мөрийг `SELECT … FOR UPDATE` → баланс шалгах → бичих (нэг transaction) |
| Зэрэг refresh / reset код / invite join / quest claim / redemption approve | Compare-and-swap (`updateMany where <өмнөх төлөв>`) |
| Нэг хэрэглэгч хоёр гэр бүлд | `FamilyMember.userId` UNIQUE → P2002 → 409 `ALREADY_IN_FAMILY` |
| Offline replay | `SyncOperation (userId, operationId)` UNIQUE, хадгалсан үр дүнг буцаана |

## 10. Тест

`backend/test/security.e2e-spec.ts`: хуурамч/өөр issuer/`alg:none`/хугацаа дууссан JWT, logout-ын дараах token, security header, том body → 413, буруу JSON → 400, нууц талбар (passwordHash г.м.) хариунд гарахгүй, injection текстийг өгөгдөл гэж хадгалах. Бусад e2e: гэр бүлийн тусгаарлалт, зэрэг join/claim/approve/care, AI квот/opt-out. `test/account-deletion.e2e-spec.ts`: бүртгэл устгах (буруу нууц үг, OWNER 409/ганцаараа, token revoke, ledger хадгалагдах, PERSONAL дадал устгах/хоослох, note цэвэрлэх, `decisionNote` үлдэх, pet нэр reset, ижил имэйлээр дахин бүртгүүлэх) + `GET /privacy`. 2026-12-17: e2e 13 suite / 154 тест ✓.

## 11. Мэдэгдэж буй сул тал (нээлттэй)

1. **AI квотын TOCTOU** (`src/ai/ai-orchestrator.service.ts` `run()`): `usedToday()` нь `AIUsageLog`-ийг тоолоод, provider дуудлага **дууссаны дараа** л log бичнэ. Нэг хэрэглэгчийн зэрэг N хүсэлт бүгд шалгалтыг давж `AI_DAILY_USER_LIMIT`-ээс хэтэрнэ (зардал). Санал: provider дуудахаас өмнө "PENDING" usage мөр/advisory lock (`pg_advisory_xact_lock(hash(userId))`) эсвэл counter мөрийг `FOR UPDATE`-ээр нөөцлөх.
2. **AI-д хэрэглэгч тус бүрийн throttling байхгүй:** `@SensitiveRateLimit()` нь IP + route-аар (10/мин). Нэг хэрэглэгч олон IP-ээс, эсвэл NAT-ийн ард олон хэрэглэгч нэг IP-г хуваалцана (гэр бүл нэг Wi-Fi-д). Санал: AI route-уудад `getTracker = req.user.userId` бүхий тусдаа throttler (JWT guard-ын дараа ажиллах ёстой — одоо ThrottlerGuard auth-аас өмнө ажилладаг).
3. **Invite `memberLimit` race** (`src/invites/invites.service.ts` `join()`): `familyMember.count` → `create`-ийн хооронд түгжээгүй (READ COMMITTED), зэрэг join `memberLimit`-ээс хэтэрнэ. v1-д `memberLimit = null` тул идэвхгүй, PREMIUM/хязгаар нэмэгдэхэд идэвхжинэ. Санал: `Family` мөрийг `SELECT … FOR UPDATE` эсвэл serializable transaction.
4. **Throttler storage in-memory** — олон instance-д хязгаар instance тус бүрт тусдаа, restart-д тэглэгдэнэ. Render нэг instance дээр хор багатай; scale хийхэд Redis storage хэрэгтэй.
5. **Нууц үг сэргээх:** (a) `forgot` нь бүртгэлгүй имэйлд DB бичилт, имэйл илгээлтгүйгээр шууд буцдаг → хариуны хугацаагаар enumeration боломжтой; (b) шинэ код бүр 5 оролдлого шинээр өгдөг, зөвхөн IP-ийн 10/мин хязгаартай; (c) pepper нь `INVITE_TOKEN_SECRET`-тэй ижил (нэг secret алдагдвал хоёуланд нөлөөлнө).
6. **Register-ийн `EMAIL_TAKEN`** имэйл бүртгэлтэй эсэхийг ил гаргана (UX-ийн сонголт; sensitive limiter-ээр хязгаарлагдсан).
7. **Өгөгдөл экспортлох** endpoint байхгүй. (Бүртгэл устгах `DELETE /users/me` 2026-12-17 нэмэгдсэн — §2.5.)
8. **Notification тохиргоо мөрдөгдөхгүй:** `UserProfile.notificationSettings` хэзээ ч уншигддаггүй — push/inbox хэрэглэгчийн тохиргоог харгалзахгүй (spec §12.8).
9. **Login/logout audit, IP** бүртгэгддэггүй (зөвхөн register-т IP).
10. **Хүүхдийн бүртгэлд имэйл + нууц үг шаардлагатай**, эцэг эхийн зөвшөөрлийн урсгал байхгүй.
11. **Dev mail log** reset код ба имэйлийг plaintext бичдэг — staging орчинг `NODE_ENV=production`-оор биш ажиллуулбал log-д код үлдэнэ.

## 12. Зөрчил / нээлттэй асуулт

1. **ARCHITECTURE §3 "Хуучин refresh token дахин ирвэл бүх session хүчингүй"** — код зөвхөн **тухайн session**-ийг цуцална (`TokenService.rotate` → `revokeSession(session.id, 'REUSE_DETECTED')`). Аль нь зөв бодлого вэ — FH-Manager шийдэх.
2. **ARCHITECTURE §5 "rate limit (RATE_LIMIT_AUTH/мин)"** нь зөвхөн register/login/refresh гэсэн; код дээр sensitive limiter 10 route-д (§4).
3. **ARCHITECTURE §9 "Per-user өдрийн quota + throttler"** — квот хэрэглэгч тус бүрээр хэрэгжсэн ч throttler нь IP-аар (§11.2).
4. **`src/common/constants.ts` "no photo uploads in v1 (minimal personal data, child-safe)"** гэсэн comment байгаа ч зураг upload хэрэгжсэн (ARCHITECTURE §11). Spec §12 "Хүүхдийн хувийн мэдээллийг хамгийн бага" — зураг нь хүүхдийн хувьд хамгийн бага өгөгдөл мөн эсэх, CHILD-д зураг зөвшөөрөх эсэх нээлттэй.
5. **Spec §12.1 "HTTPS бүх орчинд"** — TLS-ийг reverse proxy (Render) хангана; app өөрөө HTTP-г татгалздаггүй, HSTS-ийг helmet default-аар илгээнэ. Mobile release build https API URL шаарддаг (`app.config.ts`, ARCHITECTURE §3).
6. **Spec §12.9 "Database backup ба restore туршилт"** — `docs/DEPLOYMENT.md`-д runbook бий, кодоор баталгаажуулах зүйл биш.
