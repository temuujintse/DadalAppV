# OFFLINE_SYNC.md — Family Habit

Эзэмшигч: **FH-Mobile** (mobile тал), backend `src/sync` нь FH-Backend-ийнх. Энэ баримт **одоогийн кодыг**
тайлбарлана (2026-12-10).
Эх сурвалж: `mobile/src/services/offline/*`, `mobile/src/features/{habits,pets,sync}/*`,
`mobile/src/store/session.store.ts`, `mobile/src/services/query-client.ts`, `backend/src/sync/*`,
`backend/src/completions/completions.service.ts`, `backend/src/config/env.ts`. Spec: `family_habit_spec.tex` бүлэг
"Offline ба synchronization". Нээлттэй шийдвэр: `docs/ARCHITECTURE.md` §7.2.

Зарчим: **сервер л эрх мэдэлтэй.** Mobile офлайн үед үйлдлийг дараалалд хийж, UI-д optimistic харуулна; XP,
streak, quest-ийг зөвхөн сервер синкийн үед тооцож олгоно. Онлайн болон офлайн үйлдэл backend дээр **ижил
service**-ээр (`CompletionsService`, `PetsService`) явдаг тул дүрэм нь ижил.

---

## 1. Бүрэлдэхүүн

| Файл | Үүрэг |
|---|---|
| `services/offline/db.ts` | SQLite (`family-habit.db`, WAL), `PRAGMA user_version`-оор migration. Хүснэгт: `outbox`, `sync_issues`, `query_cache`, `meta`. Мөр бүр `user_id`-тэй. |
| `services/offline/connectivity.ts` | "Онлайн" = `deviceOnline` (NetInfo) **ба** `serverReachable` (API хариулсан). TanStack `onlineManager`-ийг үүнээр удирдана. |
| `services/offline/outbox.ts` | Outbox-ийн SQLite CRUD + zustand mirror (`useOutboxStore`: `pending`, `issues`, `syncing`, `lastSyncAt`). |
| `services/offline/sync-engine.ts` | `queueOperation`, `cancelQueued`, `requestSync` (single-flight), `/sync/push` batch, reconcile, retry timer, trigger-ууд. |
| `services/offline/logic.ts` | Цэвэр функцууд (unit test-тэй): `backoffMs`, `classifyResult`, `summarizeRewards`, `overlayHabit`, `localDateKey`, `decodeJwtSub`. |
| `services/offline/query-persist.ts` | Амжилттай query-ийн хариуг хэрэглэгч тус бүрээр SQLite-д хадгалж, апп эхлэхэд сэргээнэ. |
| `services/offline/lifecycle.ts` | `prepareOfflineUser` (hydrate + outbox ачаалах), `forgetOfflineUser` (sign-out). |
| `services/offline/index.ts` | `startOfflineEngine()` = connectivity + query persistence + sync engine. |
| `features/sync/*` | `SyncBanner` (дэлгэц бүрийн дээд мөр), `SyncIssuesSheet`, `SyncCard`, `GET /sync/status` query. |
| `backend/src/sync/*` | `POST /sync/push`, `GET /sync/pull`, `GET /sync/status`; `SyncOperation` хүснэгт. |

### SQLite хүснэгтүүд (`db.ts`)
- `outbox(operation_id PK, user_id, type, payload JSON, label, created_at, attempts, next_attempt_at, last_error)`
- `sync_issues(operation_id PK, user_id, type, status REJECTED|CONFLICT, error_code, message, label, created_at, resolved_at, seen)` — хэрэглэгч бүрт сүүлийн 50.
- `query_cache(user_id, query_hash PK-ийн хэсэг, query_key, data, updated_at)`
- `meta(key, value)` — `lastSyncAt:<userId>`, `pref:motion` г.м.

Token SQLite-д хадгалагдахгүй — SecureStore-д (spec-ийн шаардлагатай нийцнэ).

---

## 2. Офлайн үед юу ажилладаг вэ

**Унших:** хэрэглэгчийн өмнө нь үзсэн бүх дэлгэц (`query_cache`-аас, ≤ 14 хоногийн настай). Офлайн үед query-үүд
fail болохгүй, **pause** болно (cache хэвээр). Кэшгүй өгөгдөлд `LoadingState`/`ListSkeleton` нь
"Офлайн байна. Холбогдмогц энд ачаална." гэж харуулна. Кэшийн habit өмнөх өдрийнх бол `overlayHabit` "өнөөдөр"-ийг
төхөөрөмжийн өнөөдөр рүү шилжүүлж (`isCompleted: false`, хуваарийг `scheduleDays`-аас) харуулна.

**Бичих — зөвхөн 3 төрлийн үйлдэл дараалалд ордог** (`SyncOperationType`):

| Төрөл | Payload (mobile → server) | Mobile-ийн дүрэм |
|---|---|---|
| `HABIT_COMPLETION` | `{ habitId, localDate, idempotencyKey }` | Зөвхөн төхөөрөмжийн **өнөөдөр** (`localDateKey()`). Нэг habit × өдөрт нэг л queued мөр. (`features/habits/api.ts`) |
| `COMPLETION_UNDO` | `{ completionId, habitId }` (`habitId` зөвхөн client-д; server үл тооно) | Сервер дээр байгаа completion-д. Синк хийгдээгүй queued completion-ийг харин **локалаар цуцална** (`cancelQueued`), сервер рүү юу ч явахгүй. |
| `PET_CARE` | `{ type: PET|FEED|PLAY|BATH, idempotencyKey }` | Нэг төрөлд нэг л queued мөр; давхардвал "Энэ арчилгаа синк хүлээж байна." (`features/pets/api.ts`) |

Бусад бүх бичих үйлдэл (habit үүсгэх/засах, гэр бүл, урилга, шагнал авах, AI coach г.м.) **сүлжээ шаарддаг**;
дараалалд орохгүй.

**Шийдвэрлэх логик (mutation):** `isOnline()` false бол шууд дараалалд; онлайн бол API руу шууд илгээж, хүсэлт
**network error**-оор унавал (хариу ирээгүй) мөн дараалалд — **ижил `idempotencyKey`**-тэй, тиймээс сервер дээр
очсон байсан ч давхар тоологдохгүй. HTTP алдаа (4xx/5xx) дараалалд орохгүй, хэрэглэгчид харагдана.

**UI:** queued completion-д XP харуулахгүй; "Офлайн хадгаллаа. Холбогдмогц синк хийж, XP нэмэгдэнэ." мэдэгдэл;
habit дээр `pendingSync: true` overlay. `SyncBanner`: офлайн (`warning`), синк хүлээж буй (`info`), харагдаагүй
асуудал (`error`, дарахад `SyncIssuesSheet`).

---

## 3. Синкийн урсгал

```
queueOperation → insertOp (SQLite + store) → requestSync()
requestSync (single-flight; гүйж байхад дахин дуудвал нэг нэмэлт тойрог)
 └─ syncOnce: signedIn && isOnline && outbox энэ хэрэглэгчийнх
     ├─ round ≤ 10: readyOps(now, 50) → POST /sync/push { operations[] }
     │    ├─ network / 401 / status 0 → зогсоно, дараалал хөндөгдөхгүй
     │    ├─ бусад HTTP алдаа (5xx, 429…) → batch бүхэлдээ backoff (deferAll)
     │    └─ үр дүн бүрийг classifyResult:
     │         done  → removeOps            (PROCESSED; эсвэл UNDO + COMPLETION_NOT_FOUND)
     │         issue → resolveAsIssues      (REJECTED / CONFLICT → sync_issues)
     │         retry → deferOps (backoff)   (FAILED / үр дүн алга); 12 дахь оролдлогоор SYNC_GAVE_UP issue
     ├─ өөрчлөлт гарсан эсвэл reconcile хүссэн бол reconcile()
     ├─ recordSyncTime(lastSyncAt)
     └─ scheduleRetry: хамгийн ойрын nextAttemptAt (≥ 1с)
```

**Trigger-ууд** (`startSyncEngine`): апп эхлэх (reconcile), офлайн→онлайн (reconcile), шинэ хэрэглэгч нэвтрэх
(reconcile), outbox шинэ хэрэглэгчид ачаалагдах (reconcile), апп foreground, retry timer, `SyncBanner` дээр дарах.

**Connectivity:** API-аас ямар ч HTTP хариу ирвэл `serverReachable = true`. Хүсэлт хариугүй унавал false болж
`/health` probe 2с → 4с → 8с → 15с → 30с (timeout 4с) давтана. NetInfo сэргэх, апп идэвхжих үед шууд probe.

**Backoff** (`backoffMs`): `2с × 2^(attempts−1)`, дээд тал 5 мин, ±20% jitter. `MAX_ATTEMPTS = 12`.

**Reconcile:** `GET /sync/pull` → `habits` (`habitList('all:ACTIVE')`), `gamification`, `family`, `members`-ийг
cache-д шууд тавина; дараа нь habits / gamification / pet / quests / family query-үүдийг invalidate (дөнгөж тавьсныг
алгасна). Хувийн level өссөн бол level-up celebration; push-ийн PROCESSED үр дүнгээс нийлүүлсэн XP-г
(`summarizeRewards`) toast-оор харуулна. Pull унавал refetch-ээр үргэлжилнэ.

### Backend (`backend/src/sync/sync.service.ts`)
- `POST /sync/push`: 1–100 operation (`SyncPushDto`). Operation бүрийг **тусад нь**, client `createdAt`-ийн
  дарааллаар, дараалан боловсруулна (completion → undo дараалал хадгалагдана). Нэг алдаа бусдыг зогсоохгүй.
  Үр дүн илгээсэн дарааллаар буцна: `{ operationId, type, status, errorCode, message, replayed, data }`.
- Payload-ийг zod-оор шалгана: completion `{ habitId, localDate (YYYY-MM-DD), idempotencyKey, note? ≤280 }`,
  undo `{ completionId }`, care `{ type, idempotencyKey }`.
- `GET /sync/pull`: server-truth snapshot + `pendingOperations` (PENDING/FAILED тоо).
- `GET /sync/status`: статус тус бүрийн тоо, сүүлийн 20 operation, `offlineWindowDays` (mobile `SyncCard` харуулна).

---

## 4. Idempotency ба conflict дүрэм

**Хоёр түвшний idempotency:**
1. `operationId` (client UUID) — `SyncOperation @@unique([userId, operationId])`. FINAL (PROCESSED / REJECTED /
   CONFLICT) мөр дахин ирвэл хадгалсан үр дүнг `replayed: true`-тэй буцаана. Ижил id өөр `type`-тэй ирвэл
   `REJECTED OPERATION_ID_REUSED`. FAILED/PENDING мөрийг дахин гүйцэтгэнэ.
2. `idempotencyKey` — completion (`completedById + idempotencyKey` unique) болон pet care-д. Онлайн оролдлого ба
   түүний офлайн дахин илгээлт ижил key-тэй тул нэг л удаа тоологдоно. XP ledger-ийн өөрийн key
   (`completion:<id>:PERSONAL|FAMILY`) давхар олголтоос хамгаална.

**Статусын ангилал** (backend → mobile):

| Backend | Нөхцөл | Mobile |
|---|---|---|
| `PROCESSED` | Амжилттай | Дарааллаас хасна, XP toast |
| `CONFLICT` | `ALREADY_COMPLETED`, `CARE_COOLDOWN`, `XP_ALREADY_SPENT`, `UNDO_WINDOW_PASSED` | `sync_issues`-д "Зөрчил" |
| `REJECTED` | Бусад `AppException` (жишээ нь `DATE_OUT_OF_RANGE`, `NOT_SCHEDULED_TODAY`, `NOT_ASSIGNED`, `HABIT_NOT_ACTIVE`, `VALIDATION_ERROR`), < 500 HttpException | `sync_issues`-д "Татгалзсан" |
| `FAILED` | Гэнэтийн алдаа (DB г.м.) — "Түр алдаа гарлаа. Дахин оролдоно." | Backoff-оор дахин |
| — | `COMPLETION_UNDO` + `COMPLETION_NOT_FOUND` | Амжилт гэж үзнэ (онлайн undo аль хэдийн очсон) |

**Онцлох дүрмүүд:**
- SHARED дадлыг тухайн өдөр өөр гишүүн аль хэдийн биелүүлсэн бол → `CONFLICT ALREADY_COMPLETED`.
- Undo зөвхөн тухайн habit-ийн timezone дахь **өнөөдрийн** completion-д (`UNDO_WINDOW_PASSED`). Өчигдөр офлайн
  хийсэн undo маргааш синк хийгдвэл зөрчил болно.
- Client-ийн цагийг итгэхгүй: "өнөөдөр"-ийг **серверийн цаг + habit-ийн timezone** шийднэ; `createdAt` нь зөвхөн
  эрэмбэ ба audit (`clientCreatedAt`).
- Хувийн level-up л синкийн дараа celebration гаргана; pet/гэр бүлийн level-up синкээр гарахгүй (ARCHITECTURE §7.2).

---

## 5. Офлайн completion-ийн цонх (3 хоног)

> **Баталгаажаагүй default** (ARCHITECTURE §7.2). Spec: "бүтээгдэхүүний бодлогоор тогтооно".

- `OFFLINE_SYNC_WINDOW_DAYS` (`backend/src/config/env.ts`): int 0–14, default **3** (`.env.example` = 3).
- `CompletionsService.complete`: `source === 'OFFLINE_SYNC'` үед `localDate ≥ today − window`; онлайн (`ONLINE`)
  үед window = 0, зөвхөн өнөөдөр. Ирээдүйн огноо үргэлж хориотой.
- Цонхноос хуучин → `REJECTED DATE_OUT_OF_RANGE` "Офлайн биелэлтийг N хоногийн дотор л илгээх боломжтой."
- Мөн шалгана: habit-ийн `startDate`/`endDate` хүрээ, хуваарьт орсон өдөр (`NOT_SCHEDULED_TODAY`), `ACTIVE` төлөв,
  оноогдсон эсэх.
- Mobile цонхыг өөрөө шалгадаггүй; зөвхөн `SyncCard`-д `offlineWindowDays`-ийг харуулна.

---

## 6. Query persistence

- `startQueryPersistence`: query cache-ийн `success` event бүрийг 1с batch-аар `query_cache`-д бичнэ.
  `['family','invites']` (богино хугацаат урилгын код) хадгалахгүй.
- `hydrateQueries(userId)`: 14 хоногоос хуучин мөрийг устгаж, тухайн хэрэглэгчийн мөрийг cache-д тавина — санах ойд
  байгаа нь шинэ бол дарж бичихгүй.
- Query client: `staleTime` 30с, `gcTime` 24 цаг; mutation `retry: false`, `networkMode: 'always'` (офлайн үед
  mutationFn өөрөө дараалал руу чиглүүлнэ).

---

## 7. Нэвтрэх / гарах ба cache цэвэрлэгээ

- **Нэвтрэх / bootstrap:** access token-оос `decodeJwtSub` (HS256, iss/aud, UUID sub+sid, хугацаа дуусаагүй) →
  `prepareOfflineUser(userId)`: `hydrateQueries` → `loadOutbox`. Алдаа гарвал зөвхөн warn — апп онлайнаар ажилласаар.
  Token refresh (ижил хэрэглэгч) дахин ачаалахгүй.
- **Гарах** (`session.store.signOut`): `clearTokens()` → `queryClient.clear()` (санах ой) →
  `forgetOfflineUser(userId)`:
  - `resetOutbox()` — зөвхөн **санах ойн** mirror-ийг цэвэрлэнэ;
  - `forgetQueries(userId)` — бичилтийг зогсоож, эхэлсэн бичилтийг хүлээгээд `query_cache`-ийн тухайн хэрэглэгчийн
    мөрийг **устгана**.
- Устгагдахгүй үлддэг: тухайн хэрэглэгчийн `outbox` мөрүүд (дахин нэвтрэхэд синк үргэлжилнэ), `sync_issues`,
  `meta` (`lastSyncAt:<userId>`). Бүх мөр `user_id`-тэй тул өөр хэрэглэгчид харагдахгүй.
- 401 + refresh амжилтгүй (network биш) үед `api/client.ts` автоматаар `signOut` хийнэ.

---

## 8. Тест

`mobile/src/services/offline/logic.ts`-ийн цэвэр функцууд Jest-ээр тестлэгдсэн (`mobile/src/__tests__/offline.test.ts`, `session.test.ts`; `npm test`). Backend sync —
`npm test` / `npm run test:e2e`. Гар шалгалт: Expo Go дээр онгоцны горим → дадал тэмдэглэх → banner → сүлжээ
сэргээх → XP toast.

---

## 9. Зөрчил / нээлттэй асуулт

1. **3 хоногийн цонх баталгаажаагүй** (ARCHITECTURE §7.2) — эзэмшигч шийдэх. Spec цонхны утгыг заагаагүй.
2. **Timezone зөрүү.** Mobile `localDate`-ийг **төхөөрөмжийн** timezone-оор (`localDateKey()`), backend "өнөөдөр"-ийг
   **habit-ийн** timezone-оор тооцно. Хоёр нь өөр бол (аялал, буруу тохиргоо) офлайн completion-ийн өдөр
   зөрж `NOT_SCHEDULED_TODAY`/`DATE_OUT_OF_RANGE` эсвэл өөр өдөрт бүртгэгдэж болно. Мөн `overlayHabit`-ийн
   "өнөөдөр" төхөөрөмжийнх.
3. **Spec: "PROCESSED, REJECTED, CONFLICT үр дүнг local storage-д хадгална".** Mobile зөвхөн REJECTED/CONFLICT-ийг
   (`sync_issues`, ≤ 50) хадгалж, PROCESSED-ийг дарааллаас устгадаг. Сервер (`SyncOperation`) бүгдийг хадгална.
4. **Sign-out дараа outbox, `sync_issues` төхөөрөмж дээр үлддэг** (label-д дадлын нэр, pet үйлдэл орно). Хуваалцсан
   төхөөрөмжид нууцлалын хувьд зөвшөөрөгдөх эсэх — FH-Manager / SECURITY.md-д шийдэх. Нэг хэрэглэгч дахин
   нэвтрэхгүй бол эдгээр мөр хэзээ ч синк хийгдэхгүй, устахгүй.
5. **`/sync/push`-ийн 429 (rate limit)** mobile дээр 5xx-тэй адил batch-ийн оролдлогыг нэмдэг — олон удаа давтагдвал
   үйлдэл `SYNC_GAVE_UP` болох боломжтой.
6. **Streak хамгаалалт (ARCHITECTURE §13)** — pause ≤ 14 хоног + долоо хоногийн 1 автомат freeze — **шийдсэн ч
   хэрэгжээгүй** (төлөвлөгөөнд). Хэрэгжихэд офлайн completion / sync-ийн streak тооцоо `excusedDates`-ийг ижил
   авах ёстой; одоогоор sync-д нөлөөгүй.
7. Spec-ийн `GET /sync/pull` "Өөрчлөлт татах" — код нь delta биш **бүтэн snapshot** буцаана; `since` параметр
   зөвхөн мэдээллийн (ашиглагдахгүй).
