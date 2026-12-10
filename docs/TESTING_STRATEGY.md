# Family Habit — Тестийн стратеги

> Төлөв: 2026-12-10-нд эх код, `.github/workflows/ci.yml` болон локал шалгалтаас шинэчилсэн. Энэ баримт нь одоо байгаа тестийг л тайлбарлана; төлөвлөсөн дүрмийг хэрэгжсэн мэт үзүүлэхгүй.

## 1. Зорилго ба одоогийн давхаргууд

Family Habit-ийн үнэний эх үүсвэр нь backend тул unit тест нь дүрэм, DTO болон тусгаарлагдсан тооцооллыг, e2e нь NestJS HTTP API + жинхэнэ PostgreSQL transaction/constraint-ийг, mobile Jest нь UI-д дамжих цэвэр логик, schema болон state machine-ийг шалгадаг. Browser/E2E UI automation, төхөөрөмжийн integration болон coverage threshold одоогоор байхгүй.

| Давхарга | Хэрэгсэл, байршил | 2026-12-10-ны бодит тоо | Зорилго |
|---|---|---:|---|
| Backend unit | Jest, `backend/src/**/*.spec.ts` | 15 suite / 87 test | Цэвэр business rule, validation, утасны түрийвчийн түгжээний нэгж логик |
| Backend e2e | Jest + Supertest + PostgreSQL, `backend/test/*.e2e-spec.ts` | 12 suite / 135 test | HTTP contract, auth/authz, Prisma migration, transaction, concurrency |
| Mobile unit | Jest (Expo төсөл), `mobile/src/__tests__/*.test.ts` | 8 suite / 52 test | Form/schema, offline helper, session, reminder, animation, a11y логик |

Дээрх тоог `npm test -- --runInBand` (backend, mobile) болон `npm run test:e2e` (backend)-ээр шалгасан. Snapshot тест байхгүй.

## 2. Локалд ажиллуулах

Node.js 22+ болон `npm` шаардлагатай. Dependencies суусан байх ёстой; dependency нэмэх/шинэчлэхийг энэ баримт зөвшөөрөхгүй.

### Backend: lint, typecheck, unit

```bash
cd backend
npm run typecheck
npm run lint
npm test
```

`npm test` нь `backend/jest.config.ts`-ийн Jest тохиргоогоор `src/**/*.spec.ts`-ийг ажиллуулна. `typecheck` нь `tsc --noEmit -p tsconfig.json`, `lint` нь `eslint "{src,test,prisma}/**/*.ts"` юм (`backend/package.json`).

### Backend: PostgreSQL e2e

```bash
docker compose up -d
cd backend
cp .env.test.example .env.test   # байхгүй үед л үүсгэнэ; жишээ secret-ийг production-д бүү ашигла
npm run test:e2e
```

`docker-compose.yml` нь PostgreSQL-ийг host-ийн `5433` портод, `family_habit_test` database-тэй гаргана. `backend/.env.test.example`-ийн `DATABASE_URL` мөн энэ database-г заана. `test:e2e` нь эхлээд `.env.test` орчноор `prisma migrate deploy`, дараа нь `test/jest-e2e.config.ts`-оор Jest-ийг `--runInBand` горимоор ажиллуулдаг. E2E нь test database-д өгөгдөл үүсгэж/цэвэрлэдэг тул зөвхөн `_test` database ашиглана; development эсвэл production `DATABASE_URL` бүү заа.

DB/SQL, Prisma schema эсвэл migration өөрчлөгдвөл заавал e2e-г нэмнэ. Энгийн backend өөрчлөлтийн бүрэн шалгалт:

```bash
cd backend
npm run typecheck && npm run lint && npm test && npm run test:e2e
```

### Mobile: статик ба Jest шалгалт

```bash
cd mobile
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

`mobile/package.json`-д `typecheck` нь `tsc --noEmit`, `lint` нь `expo lint`, `test` нь Jest байна. `expo-doctor` нь Expo SDK болон dependency нийцлийг тусад нь шалгана.

## 3. Одоогоор юу хамрагдсан бэ

### Backend unit — 15 suite / 87 test

- AI: input/output safety guard, coach proposal schema/prompt, planner time-window ба overlap rule, pet companion template/animation mapping, analytics metric (`src/ai/ai.spec.ts`, `src/ai/ai-features.spec.ts`).
- Core: pagination DTO limit, env validation, invite-code crypto, IANA timezone/local date (`src/common/dto/paginated.spec.ts`, `src/config/env.spec.ts`, `src/common/utils/utils.spec.ts`).
- Family/habit: role permission ба family habit assignment policy (`src/families/family-policy.spec.ts`, `src/habits/habit-policy.spec.ts`).
- Gamification: achievement rule, level curve, `XpLedgerService`-ийн `SELECT … FOR UPDATE` түгжээний дараах balance/reversal behavior (`src/gamification/achievement-rules.spec.ts`, `src/gamification/level.spec.ts`, `src/gamification/xp-ledger.service.spec.ts`).
- Pet, quest, reward, streak: care XP/happiness/cooldown, timezone period, redemption replay, stored/live streak болон schedule boundary (`src/pets/pet-rules.spec.ts`, `src/quests/quest-period.spec.ts`, `src/rewards/rewards-replay.spec.ts`, `src/streaks/stored-streak.spec.ts`, `src/streaks/streak-calculator.spec.ts`).

### Backend e2e — 12 suite / 135 test

- Identity, profile, JWT/session rotation, password reset, notification and photo upload/access: `test/auth.e2e-spec.ts`, `test/notifications.e2e-spec.ts`, `test/photos.e2e-spec.ts`.
- Family lifecycle, invite, role enforcement, concurrent join/create, family isolation болон append-only XP DB trigger: `test/families.e2e-spec.ts`.
- Habit CRUD/assignment, PERSONAL/PER_MEMBER/SHARED completion, idempotency, undo, calendar, schedule болон streak history: `test/habits.e2e-spec.ts`.
- XP/achievement/level/leaderboard/undo ба wallet-ийн append-only хамгаалалт: `test/gamification.e2e-spec.ts`.
- Pet creation/care/concurrency/accessory, quest progress/claim/concurrency, reward approval/spend: `test/pets.e2e-spec.ts`, `test/quests-rewards.e2e-spec.ts`.
- Offline completion/undo/care, replay, 3-day window, conflict, pull/status: `test/sync.e2e-spec.ts`.
- AI coach, planner, companion, analytics-ийн disabled/provider failure, privacy, quota, idempotency, fallback: `test/ai.e2e-spec.ts`, `test/ai-features.e2e-spec.ts`.
- Security headers, malformed/oversized JSON, JWT forgery/expiry/revocation, secret redaction ба injection-looking text: `test/security.e2e-spec.ts`.

### Mobile Jest — 8 suite / 52 test

- Accessibility contrast, completion/quest celebration queue: `src/__tests__/a11y.test.ts`, `src/__tests__/celebration.test.ts`.
- Habit form schema, device-local date, level/date helper, auth/invite/family UI permission, API error copy: `src/__tests__/habits.test.ts`, `src/__tests__/logic.test.ts`.
- Offline backoff/result classification/overlay/cache rollover/JWT extraction, pet animation state/copy, local reminder planning, SecureStore session bootstrap: `src/__tests__/offline.test.ts`, `src/__tests__/pet.test.ts`, `src/__tests__/reminders.test.ts`, `src/__tests__/session.test.ts`.

## 4. CI pipeline

`.github/workflows/ci.yml` нь `main` руу push болон бүх pull request дээр ажиллана. Нэг ref-ийн хуучин job-г `concurrency` цуцална.

- `backend`: Ubuntu + PostgreSQL 16 service (CI-д host `5432`), `npm ci`, `lint`, `typecheck`, unit Jest, `.env.test`-гүйгээр CI env-оор e2e, дараа нь production dependency-д `npm audit --omit=dev --audit-level=high`.
- `backend-image`: backend job амжилттай болсны дараа `backend/Dockerfile`-ийн `runtime` target-оор production image build хийнэ.
- `mobile`: `npm ci`, `npx tsc --noEmit`, `npx eslint .`, `npx jest --ci`, `npx expo install --check` ажиллуулна.

CI нь `npx expo install --check` хэрэглэдэг; локал release шалгалтын `npx expo-doctor`-ийг одоогоор CI job ажиллуулахгүй. Mobile native build, Expo Go device test, EAS build болон coverage gate CI-д байхгүй.

## 5. Өндөр эрсдэлтэй тестийн цоорхой

Эдгээр нь одоогийн тест огт байхгүй гэсэн үг биш; харин release-ийн өмнө нэмэлт автомат эсвэл гар шалгалт шаарддаг хослол/орчин юм.

1. **XP ledger-ийн raw SQL ба өрсөлдөөн.** `src/gamification/xp-ledger.service.ts:42`, `:79`, `:99` нь Prisma schema-аас гаднах parameterized `SELECT … FOR UPDATE` ашигладаг. Unit нь mock transaction-оор lock дарааллыг, e2e нь олон API урсгалыг шалгадаг ч personal/family/pet wallet-ийн олон process, deadlock/retry, мөн migration-ийн дараах lock/index performance-д тусгай stress тест алга.
2. **Streak-ийн шинэ хамгаалалт.** `src/streaks/*` нь schedule, timezone, history, end date-ийг тестлэдэг боловч батлагдсан pause ≤14 days, долоо хоногийн автомат freeze, SHARED family-level freeze-д `StreakExemption` эсвэл хэрэгжилт хараахан байхгүй. Энэ нь төлөвлөсөн feature бөгөөд түүний тест ч байхгүй.
3. **Offline sync-ийн жинхэнэ төхөөрөмжийн lifecycle.** Backend `test/sync.e2e-spec.ts`, mobile `src/__tests__/offline.test.ts` цэвэр логик, replay, conflict-ийг хамардаг. SQLite persistence, NetInfo/`/health` reconnect, background/terminate, хоёр төхөөрөмжийн зэрэг sync, migration/кэш эвдрэл болон server push/pull-тай UI refresh-ийг emulator/device integration-оор шалгах тест байхгүй.
4. **AI provider-ийн бодит интеграц.** E2E нь `test/ai-stub.ts`-тай failure/disabled/unsafe output/fallback-ийг шалгана. OpenAI network timeout, schema drift, rate-limit, streaming байхгүй нөхцөл, log/redaction болон production config-тэй contract test байхгүй; бодит API key-г automated test-д хэрэглэхгүй.
5. **Family authorization-ийн бүрэн матриц.** Гол family isolation ба role урсгалууд e2e-д бий. Гэхдээ бүх family-scoped route × OWNER/PARENT/MEMBER/CHILD × өөр family/гэр бүлгүй гэсэн systematic contract matrix байхгүй; шинэ endpoint нэмэхэд `FamilyAccessService`-ийг алгасах регресс илрэхгүй өнгөрөх эрсдэлтэй.
6. **Mobile UI урсгал ба accessibility.** Component/screen render, navigation, network error/retry, Dynamic Type, screen reader, Android/iOS permission, push scheduling delivery-ийн automation байхгүй. `a11y.test.ts` нь өнгөний contrast-ийн тооцоолол бөгөөд бүх дэлгэцийн accessibility audit биш.

## 6. Expo Go ба simulator гар шалгах хуудас

Local Xcode 16.4 нь Expo SDK 58 native code-ийг build хийхгүй (Swift 6.2 шаардлагатай). Иймээс локалд `npx expo start` + Expo Go (утас эсвэл тохирох runtime) ашиглаж шалгана; native production/preview build нь EAS-ээр явна.

1. Backend, PostgreSQL-оо асааж, `mobile`-оос `npx expo start` ажиллуулаад Expo Go-оор QR нээх; API host зөв холбогдож буйг батлах.
2. Register/login/logout, password reset, onboarding, family create/join invite, role-тэй гишүүний харагдацыг тус тус шалгах.
3. PERSONAL, FAMILY/PER_MEMBER, FAMILY/SHARED habit үүсгэж, schedule-тэй/гүй өдөр completion, undo, streak, calendar, XP/level/achievement-ийн серверийн үр дүнг шалгах.
4. Pet care/cooldown/accessory, quest claim, reward request/approve/reject, notification preference/reminder болон photo upload/delete урсгалыг шалгах.
5. Сүлжээг унтрааж cached дэлгэц, queued completion/undo/care, аппыг бүрэн хааж нээх, дараа нь сүлжээ асаан replay, conflict, XP давхардахгүйг шалгах.
6. AI provider унтраалттай болон алдаатай үед coach/planner/pet/insight fallback message, retry болон бусад дэлгэц хэвийн байхыг шалгах.
7. Reduce Motion, том font, dark/light system setting (хэрэв төхөөрөмжийн тохиргоо нөлөөлөх хэсэг байвал), iOS/Android дээр back/navigation, permission denial-ийг шалгах.

## 7. Release-ийн өмнөх регрессийн checklist

- [ ] `backend`: `npm run typecheck && npm run lint && npm test`; DB/SQL/migration өөрчлөгдвөл Docker PostgreSQL дээр `npm run test:e2e`.
- [ ] `mobile`: `npm run typecheck && npm run lint && npm test && npx expo-doctor`.
- [ ] CI-ийн backend, image, mobile гурван job ногоон; dependency audit-ийн high асуудалгүй.
- [ ] Migration additive/non-destructive, live table index бол тусдаа `CREATE INDEX CONCURRENTLY` migration эсэхийг шалгах.
- [ ] Auth refresh/logout/password reset, family role/isolation, idempotency/concurrency, XP reversal/spend, streak, offline replay/conflict-ийн зохих e2e-г дахин ажиллуулах.
- [ ] Expo Go гар шалгалтаар critical flows, offline lifecycle, AI fallback, permission/notification, accessibility/reduced motion-ыг батлах.
- [ ] EAS build-аар native release candidate үүсгэж бодит iOS/Android дээр smoke test хийх; локал Xcode 16.4 build-ийг release баталгаа гэж бүү тооц.
- [ ] Нууц, JWT, DB URL, production user data log/fixture/document-д ороогүйг шалгах.

## 8. FH-QA-Reviewer review checklist

1. `git diff` болон холбогдох source/schema/migration/test-ийг хамтад нь уншиж, баримт, код, тестийн зөрчлийг тусад нь тэмдэглэнэ.
2. Critical / important / minor эрэмбээр `file:line`, эвдрэх тодорхой нөхцөл, засах саналтай finding бичнэ; finding байхгүй бол мөн тодорхой хэлнэ.
3. Authn/authz, family isolation, DTO validation, rate limit, secret/PII redaction, injection, idempotency ба concurrency-г endpoint болон role тус бүрээр шалгана.
4. Prisma schema, raw SQL, DB constraint/trigger, transaction boundary, migration additive/concurrent-index дүрэм хоорондоо нийцэхийг шалгана.
5. Owner-ийн шийдвэр болох зөвхөн scheduled-day streak, pause/freeze-ийн төлөвлөгөө, immutable XP ledger, 9 pet state, palette зэрэг нь regression болоогүй эсэхийг шалгана.
6. Өөрчлөлтөд тохирох unit/e2e/mobile тест байна уу, тест нь зөв failure-г барих уу, coverage gap үлдсэн үү гэдгийг шалгана; шаардлагатай командыг ажиллуулна.
7. Эцэст нь `safe to commit` эсвэл `must fix first` verdict, ажиллуулсан command, үлдсэн эрсдэлийг Монголоор тайлагнана. QA reviewer нь FH-Manager/owner тусгайлан зөвшөөрөөгүй бол feature, code, test засвар хийхгүй.

## 9. Зөрчил / нээлттэй асуулт

- `docs/ARCHITECTURE.md:256-261` болон `family_habit_spec.tex:246` дээр pause ≤14 days + долоо хоногийн нэг automatic freeze шийдсэн. Харин `backend/src`-ээс `StreakExemption`, freeze зарцуулалт, pause API/storage олдсонгүй; `HabitStatus` mobile type-д `PAUSED` байгаа ч owner-ийн шийдвэрийг end-to-end хэрэгжсэн гэж үзэх боломжгүй. Төлөвлөсөн feature гэж баримтжуулав.
- `docs/ARCHITECTURE.md:141-163` нь түүхэн test snapshot гэдгээ тодорхойлсон ч 103/94 гэх хуучин e2e болон 41 гэх хуучин mobile тоо агуулна. Энэ баримтын 15/87, 12/135, 8/52 нь 2026-12-10-нд ажиллуулсан одоогийн бодит тоо.
- `docs/INDEX.md`-д `PRD.md`, `API.md`, `SECURITY.md` нь ⏳ бөгөөд энэ репод байхгүй. AGENTS.md нь QA-д эдгээрийг reference гэж заасан ч одоогоор `family_habit_spec.tex`, `docs/ARCHITECTURE.md`, source/test болон CI-ээр орлуулан шалгав. Тэдгээр approved docs үүсэхэд энэ стратегийн route/security contract холбоосыг шинэчлэх шаардлагатай.
- Owner-ийн palette нь AGENTS.md/ARCHITECTURE §12-д `#6C63FF / #8B85FF / #FFB84D / #F7F7FC / #25243A`; харин `family_habit_spec.tex:353-360` нь хуучин `#F97316 / #FFF9F3` palette жагсаасан. Энэхүү тестийн баримт шийдвэр гаргахгүй; UI/design баримт шинэчлэх эсэхийг FH-Manager шийднэ.
