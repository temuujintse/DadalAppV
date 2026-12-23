# Family Habit — Roadmap

> Огноо: 2026-12-10, шинэчилсэн 2026-12-17 (§3a, D14 ✅, D15–D18, D19–D21 нууцлал; 2026-12-22 D22 хувь хүн/гэр бүл горим) · Эх сурвалж: `docs/ARCHITECTURE.md` §8, git log, UX хэрэгжүүлэлтийн төлөвлөгөө (§4–5) — нийтэлсэн хувилбар: https://claude.ai/artifact/W7RM4bVnYRJNvVqt7Y1d1p
> Бүтээгдэхүүний шаардлага: `docs/PRD.md`. Ачаалал = нэг хөгжүүлэгчийн хүн-өдөр (төлөвлөгөөний тооцоо). Нийт UX ажил ≈ 105–135 өдөр, release blocker-ийг оруулаагүй.

## 1. Хийгдсэн phase-ууд

| Phase | Агуулга | Commit / огноо | Төлөв |
|---|---|---|---|
| 1 Foundation | Docker, NestJS, Prisma, migration, seed, Swagger, validation, error envelope, rate limit, logging, Expo app, design system | `08d13b0` 2026-11-22 | ✅ |
| 2 Authentication | register/login/refresh/logout/me, SecureStore, session guard | `08d13b0` | ✅ |
| 3 Family | create/join/invite/roles/transfer/leave, isolation | `08d13b0` | ✅ |
| 4 Habit engine | CRUD, PER_MEMBER/SHARED, хуваарь, оноолт, completion (transaction + idempotency), streak, календарь | `08d13b0` | ✅ |
| 5 Gamification | XP ledger, level, undo → REVERSAL, achievement, leaderboard | `08d13b0` | ✅ |
| 6 Pet | Pet XP, care, happiness, accessory, SVG + Reanimated state machine | `08d13b0` | ✅ (Rive → dev build) |
| 7 Quest & reward | quest progress/claim, reward + redemption approval | `08d13b0` | ✅ (гэр бүлийн custom quest → дараа) |
| 8 Offline | SQLite cache + outbox, `/sync/push|pull|status` | `08d13b0` | ✅ |
| 9 UI polish | particles, skeleton, haptic, Reduce Motion, contrast, 44pt | `08d13b0` | ✅ |
| 10 Release prep | security e2e, ачааллын хэмжилт, prod Docker, CI, EAS тохиргоо, runbook | `08d13b0`, `e8ca7e1` Render blueprint, `eba2183` EAS link, `5633a02` | ✅ (store release хийгдээгүй) |
| Notifications | Нууц үг сэргээх, inbox, push, дадлын сануулга | `5ad85ea` 2026-11-22 | ✅ (`RESEND_API_KEY`, APNs хүлээгдэж буй) |
| AI 1–2 | AI foundation + Habit Coach | `e606b54` 2026-11-22 | ✅ (`OPENAI_API_KEY` алга) |
| AI 3–5 | Smart Planner, Pet Companion, Analytics | `3687ed6` 2026-11-22 | ✅ |
| Профайлын зураг | `PUT/DELETE /users/me/photo` | `814e2e7` 2026-11-23 | ✅ |
| Брэнд палитр | #6C63FF палитр (ARCHITECTURE §12) | `6e0c32e` 2026-11-25 | ✅ |
| Засвар | Mobile dependency шинэчлэл, Codex review-ийн засвар | `77f45ca`, `56efa92` 2026-12-09 | ✅ |
| AI 6 | Security & Optimization | — | ❌ → Sprint 0 |

## 2. Sprint 0 — Release blocker-ууд (≈ 1–1.5 долоо хоног, Sprint 1-тэй зэрэгцэж болно)

| Ажил | Эзэн | Тайлбар |
|---|---|---|
| Бүртгэл устгах | FH-Backend → FH-Mobile | `DELETE /users/me`: OWNER бол эзэмшил шилжүүлэх/гэр бүл устгахыг шаардах, PII anonymize (`User.deletedAt` бий, `onDelete: Restrict` холбоос анхаарах), push token, зураг, AI яриа устгах. `mobile/app/profile.tsx`-д баталгаажуулалттай товч. App Store 5.1.1(v). |
| Privacy policy | Owner + FH-Manager | Hosted URL, апп доторх холбоос, App Store / Play privacy label. Хүүхдийн өгөгдлийг (cheer/feed, зураг, managed child) одооноос тусгах. |
| AI Phase 6 | FH-AI-Game | Security & Optimization (ARCHITECTURE §8). |
| Android build | FH-Mobile / Owner | EAS Android production build + Google Play submit (`docs/DEPLOYMENT.md`). |
| `RESEND_API_KEY` + `MAIL_FROM` | Owner | Render env; үгүй бол нууц үг сэргээх имэйл явахгүй. |
| APNs key | Owner | EAS iOS push credential. |
| ~~(D14) `expo-updates`~~ ✅ | FH-Mobile | 2026-12-14 хийгдсэн (`d8f31c3`): channel `development`/`preview`/`production`, `npm run ota` (preview), `npm run ota:prod`. |
| App Store бэлтгэл | Owner | Demo бүртгэл (reviewer-т), App Privacy label, 6.9" screenshot, support URL, насны ангилал. `supportsTablet: true` бол iPad screenshot + layout шалгалт. Render free instance унтдаг тул review-ийн үеэр сэрүүн байлгах. |

Sprint 0-ийн бүртгэл устгах дүрэм: OWNER өөр гишүүнтэй бол эхлээд эзэмшил шилжүүлэх ёстой (одоо байгаа "Owner гарах" дүрэм, ARCHITECTURE §3); ганцаараа бол гэр бүл soft-delete. D17-оор өөрчлөгдөж болно.

## 3a. Дараалал (2026-12-17)

Owner-ийн хүлээн авсан сайжруулалтын саналыг (Pet Evolution, Family Challenge, Insights, Pet Customization, Parent Dashboard) кодтой тулгаж эрэмбэлэв. Саналын "Core stability" хэсгийн ихэнх нь аль хэдийн хэрэгжсэн: XP ledger append-only + REVERSAL, idempotency key + unique `completionKey`, outbox CONFLICT/REJECTED, quest-ийн ахицыг эх өгөгдлөөс дахин тоолох, achievement нэг удаа, reward XP зөвхөн approve үед, pet care cooldown. Үлдсэн нь streak pause/freeze (#11) ба серверээс илгээх мэдэгдэл (#12).

1. **Sprint 0** — release blocker (§2).
2. **Variant C Sprint B** — Today дахин загвар (өдрийн цагираг, pet карт, HabitPill, WeekStrip, гишүүн сонгогч, template empty state) + backend (`timeOfDay`, 7 хоногийн хураангуй, гишүүдийн өнөөдөр). Энэ API-г #14(1) эцэг эхийн самбар / Parent Dashboard дахин ашиглана.
3. **Streak хамгаалалт** — #11.
4. **Engagement** — #21 Pet Evolution, #22 Family Challenge bonus, #23 XP floating / completion animation, #24 AI-гүй статистик (Insights) дэлгэц, #25 Parent Dashboard (#14(1)-ийг өргөтгөнө).
5. **Дараа** — Pet өрөө/тавилга, улирлын event, widget (#17), Apple Health, олон амьтан.

| # | Ажил | Эзэн | Өдөр | Эрсдэл | Шийдвэр |
|---|---|---|---|---|---|
| 21 | Pet Evolution: Baby → Teen → Adult → Legendary, үе шат бүрт SVG хэлбэр (9 төлөв хэвээр) | FH-AI-Game | 5–7 | Дунд | D16 |
| 22 | Family Challenge: долоо хоногийн гэр бүлийн quest-д "бүх гишүүн оролцвол bonus" + тусгай reward | FH-AI-Game | 3–4 | Бага-дунд | D18 |
| 23 | XP floating animation, completion feedback, pet emotion transition | FH-AI-Game + FH-Mobile | 2–3 | Бага | – |
| 24 | Habit Insights (AI-гүй): өдөр/долоо хоног/сар, хамгийн тогтвортой дадал, өмнөх сартай харьцуулалт — backend metrics бий | FH-AI-Game | 3–4 | Бага | – |
| 25 | Parent Dashboard: хүүхэд бүрийн ахиц, алгассан дадал, шагналын хүсэлт | FH-Mobile + FH-Backend | 4–5 | Дунд | D7/D8 хэсэгчлэн |

## 3. UX sprint-үүд

Зарчим: (1) blocker эхэнд; (2) шийдвэр шаардахгүй client-only ажлыг шийдвэр хүлээх хооронд; (3) native module-ийг нэг binary-д нэгтгэх; (4) backend-ийг mobile-аас өмнө deploy (additive migration).

### Sprint 1 — Quick wins, client-only (≈ 8–9 өдөр)
| # | Ажил | Өдөр | Эрсдэл |
|---|---|---|---|
| 3 | Home: өнөөдрийн дадлыг дээш, дуусаагүйг эхэнд | 1 | Бага |
| 1 | Undo-г Alert биш snackbar | 1.5 | Бага |
| 4 + 5 | "Бүгд дууслаа" + streak milestone, celebration modal нэгтгэх (хамт) | 2 + 1.5 | Бага |
| 7 | Habit form progressive disclosure | 1.5 | Бага |
| 2 | Notification permission priming | 1.5 | Бага |

Backend өөрчлөлтгүй, бүгд Expo Go-д шалгагдана.

### Sprint 2 — Activation (≈ 12–13 өдөр)
| # | Ажил | Өдөр | Эрсдэл |
|---|---|---|---|
| 8 | "Хэзээ / хаана" cue талбар (backend эхэлж deploy) | 2 | Бага |
| 6 | Дадлын template-ууд | 2.5 | Бага |
| 16(a) | Deep link + QR урилга (`expo-camera`, `react-native-qrcode-svg` — шинэ сан, зөвшөөрөл шаардана) | 3 | Бага |
| 20 | Onboarding шинэчлэх (pet нэрлэх, анхны дадал, анхны check-in) | 5 | Дунд |

Native build #1 (`expo-camera`; #13-ийн `expo-audio`-г хамт оруулж болно).

### Sprint 3 — Гэр бүлийн давталт (≈ 13–15 өдөр)
| # | Ажил | Өдөр | Эрсдэл | Шийдвэр |
|---|---|---|---|---|
| 9 | Cheer + өнөөдрийн feed | 6 | Дунд | D7 |
| 14(1) | Эцэг эхийн "Өнөөдөр" самбар | 2 | Дунд | – |
| 10 | Cooperative leaderboard | 4 | Бага-дунд | D3 |
| 15 | Шагналын зорилго (wishlist) | 3–5 | Бага | D9 |

Privacy policy-д cheer/feed тусгагдсан байх (Sprint 0).

### Sprint 4 — Retention (≈ 12–16 өдөр)
| # | Ажил | Өдөр | Эрсдэл | Шийдвэр |
|---|---|---|---|---|
| 11 | Streak pause (≤ 14 хоног) + долоо хоногийн автомат freeze — **шийдсэн** (ARCHITECTURE §13) | ≈ 6 | **Өндөр** | D1/D2 ✅ |
| 12 | Ухаалаг мэдэгдэл (нуджийн цаг, текстийн ротаци, comeback; (d) эцэг эхийн тойм D8-аас хамаарна) | 3–5 | Дунд | D8 |

### Sprint 5 — Хүүхэд ба эцэг эх (≈ 13–20 өдөр)
| # | Ажил | Өдөр | Эрсдэл | Шийдвэр |
|---|---|---|---|---|
| 13 | Kid mode (CHILD-д хялбаршуулсан UI) | 8–10 | Дунд-өндөр | D4 |
| 14(2,3) | Эцэг эхийн шалгалт + зургаар нотлох | 8 | **Өндөр** | D6 |
| 16(b) | Хүүхдийг нууц үггүй нэмэх (managed child) — зөвхөн D5 ба хуулийн хяналтын дараа | 5–6 | **Өндөр** | D5 |

### Big bets (Sprint 6+)
| # | Ажил | Өдөр | Эрсдэл | Шийдвэр |
|---|---|---|---|---|
| 19 | Pet adventure / бэлэг (cron-гүй, read-time) | 6–8 | Дунд | D11 |
| 18 | Тоо хэмжээтэй дадал, хэсэгчилсэн ахиц (`HABIT_PROGRESS` sync op) | 8–10 | **Өндөр** | D10 |
| 17 | Home / Lock screen widget (`expo-widgets`, EAS dev build) | 10–15 (iOS), Android +3–5 | **Өндөр** | D12 |

#18-ийг #17-оос өмнө хийвэл widget-ийн өгөгдлийн загвар нэг удаа тогтоно.

### Хамаарал (товч)
```
#5 ─┬─ #4 ─┬─ #20 ─ (#2, #6, #16a)
#1 ─┘      └─ #19
#7 ─ #6 ─ #8
#9 ─ #14(1) ─ #14(2,3)
#3, #6, #10, #15 ─ #13
D1 ─ #11 ─ #12(comeback)
D10 ─ #18 ─ #17
Privacy policy ─ #9, #14(3), #16b
```

## 4. Owner-ийн шийдвэрүүд

**Шийдсэн:** D1 (A + B: pause + долоо хоногийн автомат freeze, XP-ээр худалдахгүй, SHARED-д гэр бүлийн түвшинд) ба D2 (pause ≤ 14 хоног, FAMILY/SHARED-г OWNER/PARENT, quest/achievement-д тоологдохгүй) — ARCHITECTURE §13, 2026-12-09.

Нууцлалын шийдвэрүүд (owner 2026-12-17, "санал ёсоор" — `docs/PRIVACY_POLICY.md` нээлттэй асуудал #2–#4):

| ID | Шийдвэр | Эзэн |
|---|---|---|
| D19 | **AI opt-out:** Профайл табд "AI туслах" асаах/унтраах унтраалга (одоо байгаа `GET`/`PATCH /ai/preferences`, `aiEnabled`). Унтраалттай = тухайн хэрэглэгчид AI дуудлага огт хийхгүй; AI-ийн орох цэгүүд богино "AI унтраалттай" төлөв + дахин асаах зам харуулна. Хуучин AI өгөгдлийг устгахгүй. | FH-AI-Game |
| D20 | **AI чатын retention:** cron нэмэхгүй. Сүүлийн мессежээс 30+ хоног болсон яриа хэрэглэгч AI чатыг дараа нээхэд (`GET /ai/conversations`) устгагдана (одоогийн үйлдэл); аккаунт устгахад шууд. Policy-д ийм утгаар бичсэн. | — (policy) |
| D21 | **Бүртгэл устгахад чөлөөт текст:** хэрэглэгчийн үүсгэсэн PERSONAL дадал устгана (FK/ledger саад болвол архивлаж `title` → "Устгагдсан дадал", `description`/`reminderTime` → null); хэрэглэгчийн бичсэн биелэлтийн `note`, шагналын хүсэлтийн `note` хоосолно (эцэг эхийн `decisionNote` үлдэнэ); pet нэр төрлийн анхны нэр рүү. Гэр бүлийн дадал, биелэлтийн мөр, XP ledger үлдэж, User мөрийн нэргүйжүүлэлтээр холбогдоно. | FH-Backend (+ pet FH-AI-Game) |

Хэрэглээний горим (owner хүсэлт 2026-12-22; FH-Manager-ийн default, owner дараа өөрчилж болно):

| ID | Шийдвэр | Эзэн |
|---|---|---|
| D22 | **Хувь хүн / Гэр бүл горим:** family-setup дэлгэцийн эхний алхамд "Ганцаараа эхлэх" (хувь хүн) ба "Гэр бүлээрээ" (→ үүсгэх / нэгдэх). Backend schema өөрчлөхгүй: хувь хүний сонголтыг одоо байгаа талбараар серверт хадгална — `PATCH /users/me {"onboardingCompleted": true}` → `profile.onboardingCompletedAt` (нэг чиглэлтэй). `/auth/me`-тэй хамт ирдэг тул бүх төхөөрөмж дээр ажиллана, onboarding анивчихгүй, бүртгэл устгахад нэмэлт цэвэрлэгээ хэрэггүй. Guard (`mobile/src/utils/route-access.ts`): гэр бүлтэй → табууд; гэр бүлгүй + `onboardingCompletedAt` тавигдсан → табууд (хувь хүн, үүсгэх/нэгдэх дэлгэц нээлттэй); гэр бүлгүй + null → сонголтын дэлгэц. Гэр бүлтэй байх нь үргэлж давуу; гэр бүлээс гарсан хэрэглэгч `onboardingCompletedAt`-гүй бол сонголтын дэлгэц рүү буцна. Хувь хүний горимд табууд хэвээр; Гэр бүл таб хоосон төлөв + "Гэр бүл үүсгэх" / "Урилгын кодоор нэгдэх"; гэр бүлийн UI нуугдана (podium, гэр бүлийн quest, шагналын каталог, дадлын формын FAMILY төрөл, гэр бүлийн XP); Профайлын дэд гарчиг "Хувь хүн". Дараа нь гэр бүл үүсгэх/нэгдэхэд автоматаар гэр бүлийн горимд шилжинэ. Backend аудит (2026-12-22): гэр бүлгүй хэрэглэгчид FH-Backend endpoint-ууд зөв ажилладаг; зөвхөн гэр бүлийн endpoint-ууд баримтжуулсан 404 `NOT_IN_FAMILY` буцаана, mobile тэдгээрийг хувь хүний горимд дуудахгүй байх ёстой (`backend/test/personal-mode.e2e-spec.ts`). | FH-Mobile (+ FH-AI-Game UI) |

**Нээлттэй:**

| ID | Асуулт | Нөлөөлөх ажил |
|---|---|---|
| D3 | Leaderboard-ийн default: CHILD-тай гэр бүлд COOPERATIVE уу? Медаль зөвхөн COMPETITIVE-д үү? | #10 |
| D4 | Kid mode CHILD role-д автомат уу, эцэг эхийн toggle уу? Насаар ялгах бол төрсөн он нэмэх (нууцлалын нөлөөтэй). | #13 |
| D5 | Хүүхдийн email-гүй бүртгэл: зөвшөөрөх эсэх, насны босго, эцэг эхийн зөвшөөрлийн хэлбэр, App Store Kids category. | #16(b) |
| D6 | Эцэг эхийн шалгалт: default off уу? XP батлахад олгох уу, эсвэл шууд олгоод reject-д REVERSAL уу? Reject-ийн streak-д нөлөө, зургийн хадгалах хугацаа (санал 30 хоног), хэн харах. | #14 |
| D7 | Cheer: emoji жагсаалт, өдрийн хязгаар, хүүхэд → насанд хүрэгч / хүүхэд → хүүхэд, push бүрт эсвэл нэгтгэх. | #9 |
| D8 | Сервер талын товлосон ажил: Render Cron Job ($1+/сар) / paid instance уу, эсвэл v1-д бүгд local notification уу? | #12(d), #19 |
| D9 | Хүүхэд шагнал санал болгох эсэх. | #15 |
| D10 | Тоо хэмжээтэй дадал: XP зөвхөн target-д хүрэхэд үү, хэсэгчилсэн үү? Хэсэгчилсэн өдөр streak хадгалах уу (санал: үгүй)? | #18 |
| D11 | Pet adventure: аялалд байх дүрслэл (9 төлөвөөс гадуурх статик зураг уу, `SLEEPING` уу?), бэлгийн каталог, дизайнерын asset. | #19 |
| D12 | Widget: зөвхөн iOS-оор эхлэх үү? Interactive check-in апп нээгдэх хүртэл синк хийгдэхгүйг хүлээн зөвшөөрөх үү, эсвэл зөвхөн харуулах widget уу? | #17 |
| D13 | Хэмжилт: activation/D1/D7-д analytics хэрэгсэл (PostHog, Amplitude эсвэл өөрийн event хүснэгт) + feature flag; privacy policy-д тусгах. | Бүх A/B |
| ~~D14~~ | ~~`expo-updates` (OTA)~~ — ✅ 2026-12-14 нэмсэн. | — |
| D15 | Shared habit-ийн хувийн XP: одоогоор гэр бүлийн XP өдөрт 1 удаа, хувийн XP зөвхөн тэмдэглэсэн хүнд. Хэвээр үү, оролцсон бүх гишүүнд үү? | #22 |
| D16 | Pet Evolution-ий босго (санал: Pet level 1–4 Baby, 5–9 Teen, 10–19 Adult, 20+ Legendary), буцаж доошлохгүй эсэх. | #21 |
| D17 | Бүртгэл устгах: OWNER-ийн хувьд эзэмшил шилжүүлэхийг шаардах (default) уу, эсвэл дараагийн PARENT-д автоматаар шилжүүлэх үү? | Sprint 0 |
| D18 | Family Challenge-ийн bonus хэмжээ, "оролцсон" гэсэн тодорхойлолт (долоо хоногт ≥ 1 биелэлт?). | #22 |

## 5. Дэд бүтцийн тэмдэглэл

- `expo-updates` ✅ (runtime policy `appVersion`): JS-only өөрчлөлт OTA-аар; native сан нэмэх эсвэл `version` өөрчлөхөд шинэ EAS build.
- Backend-д scheduler байхгүй (`@nestjs/schedule` алга), Render free instance 15 мин идэвхгүй бол унтдаг → товлосон ажлыг read-time тооцоолол эсвэл client local notification-оор (D8).
- Шинэ сан нэмэх бүр owner-ийн зөвшөөрөл шаардана (AGENTS.md).

## 6. Зөрчил / нээлттэй асуулт

| # | Зөрчил |
|---|---|
| 1 | ARCHITECTURE §8 нь бүх phase 1–10-ийг ✅ гэсэн ч Phase 10 "store release" (spec §14) хийгдээгүй — Android build, privacy policy, бүртгэл устгах, APNs үлдсэн. |
| 2 | Spec §14-ийн roadmap-д streak нь Phase 5 (Gamification)-д байгаа, код ба ARCHITECTURE §8-д Phase 4 (Habit engine)-д хэрэгжсэн. Агуулгын зөрүүгүй, зөвхөн дарааллын ялгаа. |
| 3 | Phase 1–10 бүгд нэг commit `08d13b0`-д орсон тул phase тус бүрийн огноог git-ээс тогтоох боломжгүй (ARCHITECTURE §6-ийн тестийн тэмдэглэлээс л харагдана). |
| 4 | UX төлөвлөгөөний ажлын хэмжээ (≈ 105–135 өдөр) нь нэг хөгжүүлэгчийн тооцоо; agent-уудын зэрэгцээ ажлаар хуанлийн хугацаа өөр байж болно. Sprint-ийн огноог owner тогтоогоогүй. |
