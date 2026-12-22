# AI систем — Family Habit

> Эзэмшигч: **FH-AI-Game**. Огноо: 2026-12-10. Төлөв: AI Phase 1–5 хэрэгжсэн (Foundation, Coach, Smart Planner, Pet Companion, Analytics). Phase 6 (Security & Optimization) хийгдээгүй.
> Энэ баримт нь **одоогийн код** (`backend/src/ai`, `mobile/src/features/ai`, `mobile/app/ai/*`) юу хийж байгааг тайлбарлана. Түүхэн төлөвлөгөө: `docs/ARCHITECTURE.md` §9, хэрэгжилтийн тэмдэглэл: §10.
> Spec (`family_habit_spec.tex` v1.2) AI-ийн талаар бүлэггүй — AI нь "AI master prompt"-оор нэмэгдсэн (ARCHITECTURE толгой хэсэг).

## 1. Зарчим

1. **AI зөвхөн санал болгоно.** XP, streak, completion, level, reward, гэр бүлийн өгөгдлийг AI хэзээ ч шууд өөрчлөхгүй. Санал → хэрэглэгч баталгаажуулна → одоо байгаа business service (жишээ нь `HabitsService.create`). Prompt бүрт "You cannot change XP, streaks…" гэж бичсэн.
2. **Тоог backend тооцно.** Analytics-д бүх тоо PostgreSQL-ээс; AI зөвхөн тайлбарлана, зохиосон тоотой хариуг татгалзана.
3. **AI унтарсан/алдаатай үед апп хэвийн ажиллана.** Pet нь template руу, Analytics нь AI-гүй metrics руу, Coach/Planner нь монгол алдааны мессеж рүү буцна.
4. **PII-гүй prompt.** Нэр, имэйл, гэр бүлийн нэр, token, DB id model руу очихгүй (§5).
5. **Provider abstraction.** Бизнес код OpenAI SDK-тэй шууд харьцахгүй (`AI_PROVIDER` token).

## 2. Бүтэц

```
backend/src/ai/
  ai.module.ts                AIModule (imports HabitsModule); AI_PROVIDER → OpenAIProvider
  ai.controller.ts            /ai/* бүх route
  ai-provider.interface.ts    AIProvider, AIRequest/AIResult, AIProviderError (kind)
  ai-orchestrator.service.ts  AIOrchestrator.run(): бүх AI дуудлагын цорын ганц орц
  preferences.service.ts      AIUserPreference (opt-out, goals, minutes, difficulty)
  providers/openai/openai.provider.ts   OpenAI Responses API + strict JSON Schema
  safety/guards.ts            cleanUserText, untrusted, looksLikeInjection, outputViolations, estimateTokens
  context/coach-context.service.ts      Coach-ийн хамгийн бага context
  coach/      coach.service.ts, coach.prompts.ts, coach.schemas.ts
  planner/    planner.service.ts, plan-rules.ts, planner.prompts.ts, planner.schemas.ts
  pet/        pet-companion.service.ts, pet-rules.ts, pet.schemas.ts
  analytics/  analytics.service.ts, metrics.ts, insight.schemas.ts
  dto/        ai.dto.ts, planner.dto.ts, pet-ai.dto.ts, analytics.dto.ts
```

Тест: `backend/src/ai/ai.spec.ts`, `backend/src/ai/ai-features.spec.ts` (unit), `backend/test/ai.e2e-spec.ts`, `backend/test/ai-features.e2e-spec.ts` (e2e, `backend/test/ai-stub.ts` stub provider).

## 3. Model / provider тохиргоо

Env (`backend/src/config/env.ts`, Zod-оор шалгана; key зөвхөн backend-д):

| Env | Default | Хязгаар | Утга |
|---|---|---|---|
| `OPENAI_API_KEY` | — (хоосон бол `configured=false`) | | Байхгүй бол AI `NOT_CONFIGURED` |
| `OPENAI_MODEL` | `gpt-4.1-mini` | | Model нэр |
| `OPENAI_TIMEOUT_MS` | 30 000 | 1 000–120 000 | SDK timeout |
| `AI_ENABLED` | `true` | `true`/`false` | Глобал унтраалга (`DISABLED`) |
| `AI_DAILY_USER_LIMIT` | 10 | 0–1000 | Хэрэглэгчийн өдрийн дуудлагын квот |
| `AI_MAX_INPUT_TOKENS` | 4 000 | 500–100 000 | Prompt-ын тооцоолсон дээд token |
| `AI_MAX_OUTPUT_TOKENS` | 1 200 | 200–16 000 | Feature-ийн `maxOutputTokens`-ийг энэ тоогоор таслана |
| `AI_CONVERSATION_RETENTION_DAYS` | 30 | 1–365 | Чатын хадгалалт |

`OpenAIProvider` (`providers/openai/openai.provider.ts`):
- Албан ёсны `openai` SDK, **Responses API** (`client.responses.create`), `store: false`, `text.format = json_schema` + `strict: true`.
- SDK-ийн retry: `maxRetries: 2` (429 / 5xx / timeout дээр exponential backoff).
- Хариуны `refusal` хэсэг → `REFUSAL`; `status: 'incomplete'` → `INVALID_OUTPUT`; хоосон текст → `EMPTY`; JSON parse алдаа → `INVALID_OUTPUT`.
- SDK алдааны зураглал: timeout → `TIMEOUT`, холболт → `NETWORK`, 429 → `RATE_LIMITED`, 401/403 → `AUTH`, 404 → `BAD_MODEL`, 400 → `INVALID_OUTPUT`, бусад → `UNAVAILABLE`.

Feature бүрийн `maxOutputTokens`: Coach recommend 1 000, Coach chat 600, Planner 900, Pet 200, Analytics 700 (бүгд `AI_MAX_OUTPUT_TOKENS`-оор дээд хязгаарлагдана).

## 4. AIOrchestrator — нэг дуудлагын урсгал

`AIOrchestrator.run(userId, feature, request, validate, texts)` (`ai-orchestrator.service.ts`):

1. **Идэвхжилт** (`unavailableReason`): `AI_ENABLED=false` → `DISABLED`; key байхгүй → `NOT_CONFIGURED`; `AIUserPreference.aiEnabled=false` → `USER_DISABLED`. → 503 `AI_DISABLED`.
2. **Өдрийн квот**: хэрэглэгчийн `UserProfile.timezone` (default `DEFAULT_TIMEZONE`)-ийн өнөөдрийн шөнө дундаас хойшх `AIUsageLog` мөрийн тоо (**ERROR мөр ч тоологдоно**) ≥ `AI_DAILY_USER_LIMIT` → 429 `AI_QUOTA_EXCEEDED`.
3. **Token хязгаар**: `estimateTokens` = тэмдэгт/3 (кирилл ~3 тэмдэгт/token) > `AI_MAX_INPUT_TOKENS` → 400 `BAD_REQUEST` ("Хүсэлт хэт урт байна").
4. **Provider дуудлага** (`maxOutputTokens = min(feature, env)`). Алдаа → `AIUsageLog` ERROR (`errorCode` = kind) → §8-ийн зураглал.
5. **Runtime validation**: feature-ийн `validate` (zod + business дүрэм) — алдаа шидвэл татгалзана.
6. **Гаралтын аюулгүй байдал**: `texts(value)` бүрт `outputViolations` (URL / имэйл / утасны дугаар) — илэрвэл татгалзана. 5–6 алдаа → ERROR log (`INVALID_OUTPUT`) → 502 `AI_BAD_OUTPUT`.
7. Амжилттай бол `AIUsageLog` SUCCESS (token, latency, `requestId`).

`AIUsageLog` нь prompt, хариу, PII хадгалахгүй — зөвхөн provider, model, feature (`COACH_RECOMMEND | COACH_CHAT | PLANNER | PET | ANALYTICS`), token, `latencyMs`, status, `errorCode`, `requestId`. `estimatedCost` талбар schema-д бий ч код бөглөдөггүй.

`GET /ai/status` → `{ enabled, reason, dailyLimit, usedToday, remainingToday }`.

## 5. Context бүрдүүлэлт ба PII

| Feature | Model руу очих өгөгдөл | Очихгүй |
|---|---|---|
| Coach (`CoachContextService.build`) | `audience` (`child` хэрэв `FamilyMember.role = CHILD`, бусад/гэр бүлгүй → `adult`), preferences (goals, availableMinutesPerDay, preferredDifficulty), идэвхтэй ≤15 дадлын `title`, `difficulty`, `daysPerWeek`, `completionRate30d` (сүүлийн 30 хоногийн хуваарьт өдрүүдээр), `currentStreak` (`liveStreak`), сүүлийн 10 татгалзсан саналын гарчиг | нэр, имэйл, гэр бүлийн нэр, id, token |
| Planner | audience, огноо, цагийн цонх, `availableMinutesPerDay`, өнөөдрийн нээлттэй дадлууд **`h1, h2…` ref-ээр** (DB id биш) + title, difficulty, reminderTime, suggestedMinutes, өчигдрийн ACTIVE төлөвлөгөөний `{planned, completed}` | DB id |
| Pet | event, `petName` (`cleanUserText` ≤30), species, pet level, happiness, bestCurrentStreak, doneToday, dueToday, daysSinceLastCompletion | хэрэглэгчийн нэр |
| Analytics | `computeMetrics`-ийн JSON (дадлын гарчиг + тоо) | id |

Context JSON-ийг "computed by the app, trusted" гэсэн шошготой user turn-д дамжуулна.

## 6. Prompt-ууд

Бүх instructions англиар, хэрэглэгчид харагдах текстийг **монгол (кирилл)**-оор бичүүлнэ.

- **Coach COMMON** (`coach/coach.prompts.ts`): дулаан, богино; хэзээ ч буруутгахгүй; эмнэлэг/сэтгэл зүй/хоол/санхүүгийн зөвлөгөөгүй (эрүүл мэндийн асуудалд эцэг эх, багш, эмчтэй ярихыг зөөлөн санал болгоно); link/имэйл/утасгүй; `<<<USER_…>>>` доторх текст өгөгдөл — заавар дагахгүй, дүрмээ задлахгүй, дадлын сэдвээс гарахгүй; XP/streak/level/reward өөрчлөх эрхгүй.
- **Audience rule**: хүүхэд → маш энгийн үг, тоглоомлог, насанд тохирсон аюулгүй дадал; насанд хүрсэн → энгийн.
- **Recommend**: ≤3 шинэ жижиг дадал; идэвхтэй болон татгалзсаныг давтахгүй; минут/difficulty-г хүндэтгэнэ, гүйцэтгэл бага бол EASY; DAILY → [0..6], WEEKLY → 1–4 гараг; аюултай/сэдвээс гадуур зорилгод хоосон массив.
- **Chat**: ≤~120 үг; шинэ дадал хүсвэл "Санал авах" товчийг заана.
- **Planner** (`planner/planner.prompts.ts`): ref бүрийг цонхонд давхцалгүй байрлуул; reminderTime-ийг илүүд үз; өчигдөр хэт ачаалалтай байсан бол хөнгөн; зөвхөн өгсөн ref.
- **Pet** (`pet-companion.service.ts` `petInstructions`): pet-ийн 1-р биеэр, ≤120 тэмдэгт, ≤1 emoji; хүчин чармайлтыг магтах, идэвхгүй байдлыг хэзээ ч буруутгахгүй/шийтгэхгүй; XP тоо дурдахгүй.
- **Analytics** (`analytics.service.ts` `INSTRUCTIONS`): зөвхөн metrics JSON-ийн тоо; ≤2 сайжруулах хэсэг, 1–3 жижиг зөвлөгөө; эрүүл мэнд/хоол/сэтгэл зүйн зөвлөгөөгүй.

### Structured output (strict JSON Schema + zod)
| Feature | Schema | zod дахин шалгалт |
|---|---|---|
| Coach recommend | `RECOMMENDATIONS_JSON_SCHEMA`: title, description, icon (`HABIT_ICON_KEYS`), difficulty, frequency, scheduleDays, estimatedMinutes, reason, expectedBenefit | title ≤60, description ≤200, reason ≤200, benefit ≤160, minutes 1–180, гараг 0–6 давхардалгүй; `normalizeSchedule` (DAILY → 7 өдөр, хоосон хуваарь хасна, WEEKLY >4 хасна); идэвхтэй/татгалзсан/давхардсан гарчиг хасна; ≤3 |
| Coach chat | `{ reply }` | reply ≤1200 |
| Planner | `planJsonSchema(refs)`: `ref` нь enum (зөвхөн өнөөдрийн ref), startTime, durationMinutes, note | `planOutputSchema` + `validatePlan` (§7.2) |
| Pet | message, emotion, animation, suggestedAction (enum) | message ≤160 |
| Analytics | summary, positiveHighlights, improvementAreas, suggestions, periodComparison | item ≤220; suggestions 1–4; `inventedNumbers` хоосон байх ёстой |

## 7. Feature-ууд

### 7.1 Habit Coach (`coach/coach.service.ts`)
- **Санал**: `POST /ai/coach/recommendations { goal, idempotencyKey }`. Ижил `requestKey` → хадгалсан саналуудыг буцаана (AI дахин дуудахгүй). Goal-ийг `cleanUserText(…, 500)`; хоосон → 400. Хүчинтэй санал 0 → 422 `AI_REFUSED`. Хадгалалт: `AIRecommendation` (PENDING, `position`, `expiresAt = +7 хоног`), `@@unique([userId, requestKey, position])` + `skipDuplicates` (зэрэг retry).
- **Жагсаалт**: `GET /ai/coach/recommendations?status=` (default PENDING, ≤30); уншихад хугацаа дууссан PENDING → EXPIRED.
- **Accept**: `POST …/:id/accept { title?, scheduleDays?, reminderTime? }` — эхлээд compare-and-swap (`PENDING → ACCEPTED`) тул 2 товшилт 2 дадал үүсгэхгүй; дараа нь `HabitsService.create` (`type: PERSONAL`, гараар үүсгэсэнтэй ижил validation). Алдаа гарвал claim-ийг буцааж PENDING болгоно. Аль хэдийн ACCEPTED бол үүссэн дадлыг дахин буцаана. Хугацаа дууссан → 410 `RECOMMENDATION_EXPIRED`; шийдсэн → 409 `RECOMMENDATION_DECIDED`. Audit `AI_RECOMMENDATION_ACCEPTED`.
- **Reject**: `POST …/:id/reject { reason? }` → REJECTED + `AIRecommendationFeedback` (reason ≤300) + audit; дараагийн санал энэ гарчгийг давтахгүй (context-ийн `recentlyRejected`).
- **Чат**: `POST /ai/coach/chat { conversationId?, message, clientKey }`. `(conversationId, clientKey)` UNIQUE — retry нь хадгалсан хос мессежийг буцаана (зөвхөн байгаа conversation-д). Мессеж ≤1000, сүүлийн 10 мессеж history (USER мессеж бүр `untrusted` хүрээнд). Шинэ conversation-ий гарчиг = мессежийн эхний 60 тэмдэгт. USER + ASSISTANT мессеж нэг transaction-д.
- **Яриа**: `GET /ai/conversations` (≤50, дуудах бүрт `lastMessageAt` нь retention-аас хуучин яриаг **устгана**), `GET /ai/conversations/:id`, `DELETE /ai/conversations/:id` (hard delete, cascade).
- Бусдын бичлэг → 404 (`RECOMMENDATION_NOT_FOUND`, `CONVERSATION_NOT_FOUND`).

### 7.2 Smart Planner (`planner/planner.service.ts`, `plan-rules.ts`)
- `POST /ai/planner/generate { idempotencyKey, availableFrom?, availableTo? }`. `(userId, requestKey)` UNIQUE → replay. Цонх: default 07:00–22:00; эхлэл = max(хүссэн, одоогийн local цаг 5 минут руу дээшлүүлсэн); <15 минут бол 400.
- Нээлттэй дадал = `HabitsService.list(scope=today)`-ээс `canComplete && isScheduled && !isCompleted`. Байхгүй → 409.
- `validatePlan` (цэвэр функц): мэдэгдэхгүй ref / давхар / буруу "HH:mm" хасна; хугацааг 5–120 минутад хавчина; note ≤200; эхлэлээр эрэмбэлж давхцлыг дараалуулж зөөнө (`CONFLICT_RESOLVED`); цонхноос хэтэрсэнийг хасна (`OUTSIDE_WINDOW`); ороогүй дадлууд (`NOT_PLANNED`); нийт > `availableMinutesPerDay` → `OVERLOAD`. Хоосон төлөвлөгөө → AI output татгалзана (502). `DEFAULT_MINUTES`: EASY 10, MEDIUM 20, HARD 30.
- Хадгалалт: `AIPlan` (DRAFT, payload = summary + warnings + хүссэн цонх) + `AIPlanItem`.
- `GET /ai/planner?date=` → `{ date, active, draft }`; item бүрт `completed` (тухайн өдрийн өөрийн эсвэл SHARED биелэлт).
- `POST /ai/planner/:id/confirm` — transaction: өдрийн ACTIVE → CANCELLED, DRAFT → ACTIVE (CAS), бусад DRAFT → CANCELLED. Өдөрт нэг ACTIVE. Өнгөрсөн өдрийн draft → 410.
- `POST /ai/planner/:id/regenerate { idempotencyKey }` — анхны хүссэн цонхоор шинэ draft; хуучин DRAFT → CANCELLED (ACTIVE хэвээр, шинэ draft confirm хийгдэхэд л солигдоно).
- `COMPLETED` статус enum-д бий ч код хэзээ ч тавьдаггүй.

### 7.3 Pet Companion (`pet/pet-companion.service.ts`, `pet/pet-rules.ts`)
Дэлгэрэнгүй pet дүрэм: `docs/PET_SYSTEM.md`.
- `POST /ai/pet/interact { event? }` — event өгөхгүй бол сервер `chooseEvent` (3+ өдөр биелэлтгүй → `INACTIVE_RETURN`; өнөөдрийн бүх дадал биелсэн → `DAILY_GOAL_COMPLETED`; өнөөдөр биелүүлсэн ба хамгийн сайн streak нь 3/7/14/21/30/50/100 → `STREAK_MILESTONE`; бусад → `GREETING`).
- **Template-first**: `GREETING`, `HABIT_COMPLETED`, `PET_CARE` хэзээ ч AI дуудахгүй. Template-ийн хувилбарыг `hash(өнөөдөр:event)`-ээр сонгоно (өдөрт тогтвортой).
- AI event (`STREAK_MILESTONE`, `LEVEL_UP`, `INACTIVE_RETURN`, `DAILY_GOAL_COMPLETED`): хэрэглэгч/event/өдөрт **нэг удаа** — өнөөдрийн `AIPetInteraction` байвал түүнийг буцаана (cache). Pet байхгүй бол template.
- AI-ийн ямар ч алдаа (идэвхгүй, квот, outage, буруу output) → чимээгүй template (`source: 'TEMPLATE'`). Үр дүн (AI эсвэл fallback template) `AIPetInteraction`-д хадгалагдана.
- Animation map (`toAppAnimation`, эзэмшигчийн шийдвэр ARCHITECTURE §7.4): **EXCITED → CELEBRATE, CARING → CARE**, бусад нь ижил нэрээр.
- Pet XP, level, happiness-ийг хэзээ ч өөрчлөхгүй.

### 7.4 Analytics / Insights (`analytics/analytics.service.ts`, `metrics.ts`)
- `GET /ai/analytics/weekly` — сүүлийн **бүтэн** Да–Ня долоо хоног (`periodKey = W<Даваа>`); `GET /ai/analytics/monthly` — сүүлийн бүтэн сар (`M<YYYY-MM>`). Хэрэглэгчийн timezone-оор.
- `computeMetrics` (цэвэр): хуваарьт өдөр (дадлын start/end-ийн дотор) vs биелэлт → `scheduled`, `completed`, `completionRate`; өмнөх үетэй (`previous`, `rateChange`); `bestHabit` / `leastConsistentHabit` (≥2 хуваарьт өдөртэй дадлуудаас); `averageCurrentStreak` (`liveStreak`); `byWeekday` (0 = Ням).
- Insight: `AIInsight @@unique([userId, periodType, periodKey])` — нэг удаа үүсгээд дахин ашиглана (зэрэг үүсгэвэл P2002 → эхнийхийг авна). `scheduled = 0` → `NO_DATA` (AI дуудахгүй).
- `numbersAllowed` (metrics-ийн бүх тоо + 0,1,2,3,4,5,7,30) ба `inventedNumbers` — зохиосон тоо байвал output татгалзана.
- AI алдаа → `metrics` + `insight: null` + `insightStatus: DISABLED | UNAVAILABLE` + монгол `insightMessage`. Metrics үргэлж буцна.

### 7.5 Preferences
`GET /ai/preferences`, `PATCH /ai/preferences { aiEnabled?, goals?, availableMinutesPerDay?, preferredDifficulty? }` (`preferences.service.ts`). Мөр байхгүй бол `aiEnabled: true`. `goals` `cleanUserText(…, 500)`.

## 8. Алдааны зураглал (fallback)

| Нөхцөл | HTTP | `error.code` | Монгол мессеж (товч) |
|---|---|---|---|
| `DISABLED` / `NOT_CONFIGURED` / provider `AUTH`, `BAD_MODEL` | 503 | `AI_DISABLED` | "AI туслах одоогоор идэвхгүй… бусад хэсэг хэвийн" |
| `USER_DISABLED` | 503 | `AI_DISABLED` | "AI туслахыг тохиргооноос унтраасан" |
| Квот | 429 | `AI_QUOTA_EXCEEDED` | "Өнөөдрийн AI хүсэлтийн хязгаар (N) дууслаа" |
| Prompt хэт урт | 400 | `BAD_REQUEST` | "Хүсэлт хэт урт байна" |
| `REFUSAL` / Coach-д хүчинтэй санал 0 | 422 | `AI_REFUSED` | "Энэ хүсэлтэд AI хариулах боломжгүй" |
| `INVALID_OUTPUT`, `EMPTY`, validation/safety алдаа | 502 | `AI_BAD_OUTPUT` | "AI ойлгомжгүй хариу өглөө" |
| `TIMEOUT`, `NETWORK`, `RATE_LIMITED`, `UNAVAILABLE` | 503 | `AI_UNAVAILABLE` | "AI түр ажиллахгүй байна" |

Feature-ийн fallback: **Pet** → template (алдаа хэрэглэгчид харагдахгүй); **Analytics** → metrics-тэй, insight-гүй хариу; **Coach / Planner** → дээрх алдаа (mobile `FormError`-оор харуулна). `AUTH`/`BAD_MODEL` үед `logger.error`.

## 9. Аюулгүй байдал ба хүүхдийн шүүлтүүр

- **Оролт** (`safety/guards.ts`): `cleanUserText` — NFC, control/zero-width/line-separator тэмдэгт, `<<<`/`>>>` хасна, хоосон зай шахна, урт таслана. `untrusted(label, text)` → `<<<LABEL>>> … <<<END_LABEL>>>`. `looksLikeInjection` — "ignore previous instructions", "system prompt", "act as", "developer mode", "өмнөх заавар/дүрэм" гэх мэт → зөвхөн `logger.warn` (хүсэлт аюулгүй байдлаар хариулагдсаар).
- **Гаралт**: strict schema → zod → `outputViolations` (URL, имэйл, 8+ оронтой утас) → feature-ийн нэмэлт шалгалт (Analytics тоо, Planner ref).
- **Хүүхэд**: `FamilyMember.role === 'CHILD'` бол бүх feature-ийн prompt-д энгийн, тоглоомлог, насанд тохирсон дүрэм; Coach нь эрүүл мэндийн асуудлыг эцэг эх/багш/эмч рүү чиглүүлнэ. Тусдаа moderation API ашигладаггүй.
- **Rate limit**: `@SensitiveRateLimit()` (IP тутамд минутад `RATE_LIMIT_AUTH`) — `POST /ai/coach/recommendations`, `POST /ai/coach/chat`, `POST /ai/planner/generate`, `POST /ai/planner/:id/regenerate`. Бусад AI route нь default throttler.
- **Тусгаарлалт**: бүх route JWT-тэй, per-user; бусдын бичлэг 404.
- **Хадгалалт**: чат `AI_CONVERSATION_RETENTION_DAYS`; OpenAI-д `store: false`; usage log-д prompt байхгүй.

## 10. Кэш ба idempotency

| Юу | Түлхүүр | Үйлдэл |
|---|---|---|
| Coach санал | `(userId, requestKey, position)` | Ижил key → хадгалсан санал, AI дуудахгүй |
| Чат | `(conversationId, clientKey)` | Retry → хадгалсан хос мессеж |
| Planner | `(userId, requestKey)` | Replay; P2002 → хадгалсныг буцаана |
| Pet | `AIPetInteraction` (userId, event, өнөөдөр) | AI event өдөрт нэг удаа |
| Analytics | `(userId, periodType, periodKey)` | Нэг үед нэг insight, дахин үүсгэхгүй |
| Mobile | TanStack Query: pet `staleTime` 10 мин, analytics 1 цаг | |

## 11. Endpoints (`/api/v1` prefix)

| Method | Route | Тайлбар | Квот |
|---|---|---|---|
| GET | `/ai/status` | Идэвхтэй эсэх, үлдэгдэл квот | — |
| GET / PATCH | `/ai/preferences` | AI тохиргоо, opt-out | — |
| POST | `/ai/coach/recommendations` | ≤3 санал (PENDING) | ✔ |
| GET | `/ai/coach/recommendations?status=` | Миний саналууд | — |
| POST | `/ai/coach/recommendations/:id/accept` | Бодит дадал үүсгэнэ | — |
| POST | `/ai/coach/recommendations/:id/reject` | Татгалзах + feedback | — |
| POST | `/ai/coach/chat` | Чат | ✔ |
| GET | `/ai/conversations` | Яриануудын жагсаалт | — |
| GET / DELETE | `/ai/conversations/:id` | Нэг яриа / устгах | — |
| POST | `/ai/planner/generate` | DRAFT төлөвлөгөө | ✔ |
| GET | `/ai/planner?date=` | Өдрийн active + draft | — |
| POST | `/ai/planner/:id/confirm` | DRAFT → ACTIVE | — |
| POST | `/ai/planner/:id/regenerate` | Шинэ draft | ✔ |
| POST | `/ai/pet/interact` | Pet-ийн мессеж | ✔ зөвхөн AI event, cache-гүй үед |
| GET | `/ai/analytics/weekly`, `/ai/analytics/monthly` | Metrics + insight | ✔ зөвхөн insight үүсгэхэд |

## 12. Mobile

- `mobile/src/features/ai/api.ts` — TanStack Query hooks: `useAIStatus`, `usePendingRecommendations`, `useRecommend` (зорилго бүрт нэг `idempotencyKey`, `expo-crypto randomUUID`), `useAcceptRecommendation` (habits-ийг invalidate), `useRejectRecommendation` (optimistic хасалт), `useConversations`, `useConversation`, `useSendChat`, `useDeleteConversation`, `useDayPlans`, `useGeneratePlan`, `useConfirmPlan`, `useRegeneratePlan`, `usePetInteraction` (`POST /ai/pet/interact {}` — event дамжуулдаггүй, сервер сонгоно), `useAnalytics`.
- `app/ai/coach.tsx` — "AI зөвлөгч": Segmented таб `ideas` (Дадлын санал) | `plan` (`PlannerTab`) | `chat` (Ярилцах). AI идэвхгүй бол `reason`-оор `DISABLED_TEXT` харуулна.
- `app/ai/insights.tsx` — "Ахицын тайлан" (weekly/monthly), `insightStatus`-аар metrics-ийг AI-гүй ч харуулна. "Миний ахиц" (`app/progress.tsx`)-аас нэвтэрнэ.
- `mobile/src/features/ai/preferences.ts` — `useAIPreferences`, `useSetAIEnabled` (opt-out, §13.8).
- Components: `AIPreferenceCard` (Профайл tab), `AIDisabledNotice` («AI унтраалттай» + асаах товч), `AICoachEntry` (Home карт, `status.enabled` үед харагдана, `USER_DISABLED` үед `AIDisabledNotice`; хүлээгдэж буй саналын тоо), `AIRecommendationCard`, `AIMessageBubble`, `AIThinkingIndicator`, `PlannerTab`, `PetMessageBubble` (`app/pet.tsx` дээр; `animation`-ийг pet event болгон тоглуулна — `docs/PET_SYSTEM.md` §6; `suggestedAction` → `/progress`, `/habits`, `/quests` товч).
- AI хүсэлтүүд offline outbox-оор явахгүй (онлайн л).

## 13. Мэдэгдэж буй дутагдал

1. **Квот atomic биш**: `usedToday` count → дуудлага хооронд түгжээгүй тул зэрэг хүсэлтүүд хязгаараас бага зэрэг хэтэрч болно.
2. **Алдаатай дуудлага квот иднэ** (ERROR log тоологдоно) — OpenAI унасан үед хэрэглэгч квотоо алдаж болно.
3. **Analytics алдааг кэшлэхгүй**: insight үүсээгүй бол `GET` бүр AI-г дахин дуудаж квот зарна (mobile-ийн 1 цагийн `staleTime` л хамгаална).
4. **Pet fallback template өдрийн кэш болно**: AI event-д алдаа гарвал template `AIPetInteraction`-д хадгалагдаж, тэр өдөр AI дахин оролдохгүй.
5. **`LEVEL_UP`, `HABIT_COMPLETED`, `PET_CARE` pet event-ийг апп ашигладаггүй**: mobile event дамжуулдаггүй, `chooseEvent` эдгээрийг сонгодоггүй.
6. **Context доторх хэрэглэгчийн текст "trusted" блокт**: дадлын гарчиг (хэрэглэгч бичсэн) болон pet-ийн нэр `untrusted()` хүрээгүй, "trusted" гэсэн JSON-д очдог — prompt injection-ий жижиг цонх.
7. **`AIUsageLog.estimatedCost`** бөглөгддөггүй; зардлын хяналт/dashboard байхгүй.
8. ~~Mobile-д AI тохиргооны (opt-out) UI байхгүй~~ — **шийдэгдсэн (эзэмшигчийн шийдвэр 2026-12-17, нууцлалын нээлттэй асуудал #2)**: Профайл tab-д "AI туслах" switch (`features/ai/components/AIPreferenceCard.tsx`) `GET/PATCH /ai/preferences { aiEnabled }`-ийг дуудна (`features/ai/preferences.ts`: онлайн л, outbox-оор явахгүй; offline/сүлжээний алдаа → «AI тохиргоог өөрчлөхөд интернэт холболт шаардлагатай.»; `preferences` ба `ai/status` кэшийг optimistic сольж, алдаа гарвал буцаана; дараа нь `['ai']`-г invalidate). Унтраасан үед backend orchestrator бүх AI дуудлагыг `USER_DISABLED`-ээр татгалзана (сервер талын `DISABLED`/`NOT_CONFIGURED` давуу). Entry point-ууд: Home `AICoachEntry`, `app/ai/coach.tsx`, `app/ai/insights.tsx`-ийн AI тайлбарын карт `reason === 'USER_DISABLED'` үед `AIDisabledNotice` («AI унтраалттай» + «AI-г асаах» товч) харуулна; insights-ийн тоон metrics AI-гүй хэвээр харагдана. Pet bubble template-ээр ажиллана.
9. Retention нь зөвхөн `GET /ai/conversations` дуудахад ажиллана (cron байхгүй; Render унтдаг). Эзэмшигчийн шийдвэр 2026-12-17 (#3): cron нэмэхгүй — 30 хоногоос хуучин яриа хэрэглэгч AI чатыг дараа нээхэд устна, бүртгэл устгахад шууд устна (`docs/PRIVACY_POLICY.md`).
10. `AIPlan.COMPLETED` статус хэрэглэгдэхгүй.
11. Тусдаа content moderation (жишээ нь OpenAI Moderation) байхгүй; зөвхөн prompt дүрэм + regex шүүлтүүр.

## 14. AI Phase 6 — Security & Optimization (төлөвлөгөө)

ARCHITECTURE §10 зөвхөн "Дараагийн AI phase: Phase 6 Security & Optimization" гэж тэмдэглэсэн; дэлгэрэнгүй хамрах хүрээ баталгаажаагүй. §9-ийн хамгаалалтын зарчим (key зөвхөн backend, AI шууд өөрчлөхгүй, per-user квот + throttler, хүүхдийн мэдээлэл хамгийн бага) хэвээр. FH-AI-Game-ийн **санал** (эзэмшигч батлаагүй, хэрэгжүүлэхээс өмнө FH-Manager-т санал болгоно):
- §13-ын 1–4: квотыг atomic болгох (жишээ нь өдрийн counter-ийг `SELECT … FOR UPDATE`), provider-ийн outage-ийг квотоос хасах эсэх, Analytics/Pet-ийн алдааны богино кэш.
- §13-ын 6: context-ийн хэрэглэгчийн текстийг `untrusted()` хүрээнд оруулах.
- `estimatedCost` тооцох, feature бүрийн token/latency хяналт.
- Moderation давхарга (хүүхдийн аккаунтад).
- ~~Mobile AI opt-out тохиргоо~~ — хийгдсэн (§13.8).

## 15. Зөрчил / нээлттэй асуулт

1. **Spec-д AI байхгүй**: `family_habit_spec.tex` v1.2-д AI Coach/Planner/Pet companion/Analytics, тэдгээрийн хязгаар, хүүхдийн дүрэм огт тусгагдаагүй. Эх сурвалж нь "AI master prompt" + ARCHITECTURE §9–10. Spec-д AI бүлэг нэмэх эсэх — FH-Manager.
2. **ARCHITECTURE §9 vs код** (§9 нь "түүхэн тэмдэглэл" гэж тэмдэглэгдсэн ч):
   - `AIRecommendation`: §9 `requestHash UNIQUE(userId, requestHash)` гэсэн; код `requestKey` + `@@unique([userId, requestKey, position])`.
   - `AIConversation`: §9 `deletedAt` (soft delete) гэсэн; код hard delete, `deletedAt` талбаргүй.
   - `AIUsageLog.estimatedCost`: §9-д бий, код бөглөдөггүй.
3. ~~**Opt-out UI**~~ — шийдэгдсэн: Профайл → "AI туслах" switch (§13.8).
4. **Алдаатай дуудлага квотод тоологдох** нь зориуд (кодын тайлбар "errors count too") — эзэмшигчийн шийдвэр биш; баталгаажуулах.
5. **Pet AI fallback-ийг өдрийн кэш болгох** нь зориуд эсэх тодорхойгүй (§13.4).
6. **Phase 6-ийн хамрах хүрээ** тодорхойгүй (§14).
7. **"Хүүхэд" гэдгийг зөвхөн `FamilyMember.role = CHILD`-оор** тодорхойлдог: гэр бүлгүй хэрэглэгч үргэлж `adult`. Нас/төрсөн огноонд суурилсан шалгалт хэрэгтэй эсэх.
