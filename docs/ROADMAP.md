# Family Habit — Roadmap

> Огноо: 2026-12-10 · Эх сурвалж: `docs/ARCHITECTURE.md` §8, git log, UX хэрэгжүүлэлтийн төлөвлөгөө (§4–5) — нийтэлсэн хувилбар: https://claude.ai/artifact/W7RM4bVnYRJNvVqt7Y1d1p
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
| (D14) `expo-updates` | FH-Mobile | Шийдвэр гарвал нэмж, `eas update` channel тохируулах — дараагийн JS ажлыг OTA-аар. |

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
| D14 | `expo-updates` (OTA) нэмэх эсэх. | Sprint 0–1 |

## 5. Дэд бүтцийн тэмдэглэл

- `expo-updates` суулгаагүй → JS-only өөрчлөлт ч store review-ээр дамжина (D14).
- Backend-д scheduler байхгүй (`@nestjs/schedule` алга), Render free instance 15 мин идэвхгүй бол унтдаг → товлосон ажлыг read-time тооцоолол эсвэл client local notification-оор (D8).
- Шинэ сан нэмэх бүр owner-ийн зөвшөөрөл шаардана (AGENTS.md).

## 6. Зөрчил / нээлттэй асуулт

| # | Зөрчил |
|---|---|
| 1 | ARCHITECTURE §8 нь бүх phase 1–10-ийг ✅ гэсэн ч Phase 10 "store release" (spec §14) хийгдээгүй — Android build, privacy policy, бүртгэл устгах, APNs үлдсэн. |
| 2 | Spec §14-ийн roadmap-д streak нь Phase 5 (Gamification)-д байгаа, код ба ARCHITECTURE §8-д Phase 4 (Habit engine)-д хэрэгжсэн. Агуулгын зөрүүгүй, зөвхөн дарааллын ялгаа. |
| 3 | Phase 1–10 бүгд нэг commit `08d13b0`-д орсон тул phase тус бүрийн огноог git-ээс тогтоох боломжгүй (ARCHITECTURE §6-ийн тестийн тэмдэглэлээс л харагдана). |
| 4 | UX төлөвлөгөөний ажлын хэмжээ (≈ 105–135 өдөр) нь нэг хөгжүүлэгчийн тооцоо; agent-уудын зэрэгцээ ажлаар хуанлийн хугацаа өөр байж болно. Sprint-ийн огноог owner тогтоогоогүй. |
