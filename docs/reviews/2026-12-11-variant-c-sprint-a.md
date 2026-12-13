# FH-QA-Reviewer — Variant C Sprint A (feat/variant-c, uncommitted mobile/ + docs/)

Хүрээ: `mobile/` ба `docs/` working tree (`src/features/pets/*`-г алгассан). Зөвхөн уншсан, засвар хийгээгүй.

## Шалгалтууд (mobile/)
- `npm run typecheck` — ✅
- `npm run lint` — ✅
- `npm test` — ✅ 8 suite, 95 тест
- `npx expo-doctor` — ⚠️ 19/20: `react-native` 0.88.1, хүлээгдэж буй нь 0.88.2 (patch). HEAD-д ч 0.88.1 байсан → энэ өөрчлөлтөөс үүдээгүй.

## Critical
Байхгүй.

## Important
1. **Dark горимд мэдэгдлийн badge-ийн текст AA-д хүрэхгүй** — `mobile/src/features/notifications/components/BellButton.tsx:24,51`.
   11px цагаан текст `c.error` дээр: light #DC2626 → 4.83:1 ✅, dark #FF453A → **3.41:1** ❌ (жижиг текстэд 4.5 хэрэгтэй).
   Тохиолдол: dark горим, уншаагүй мэдэгдэл байна → «3», «9+» тоо бүдэг харагдана.
   Засвар: badge-д хоёр горимд #DC2626 (эсвэл шинэ `errorFill`/`onError` токен) хэрэглэх; a11y тестэд `onError`/`errorFill` хос нэмэх.
2. **Light горимд «sync хүлээгдэж буй» icon харагдахгүй** — `mobile/src/features/habits/components/HabitCard.tsx:78`.
   `CloudUpload` 14px `colors.warning` #FF9F0A цагаан `surface` дээр **2.06:1** (icon-д ≥ 3:1). Dark-д 8.28:1 ✅.
   Тохиолдол: офлайн үед дадал биелүүлэхэд гарах цорын ганц тэмдэг light-д бараг харагдахгүй.
   Засвар: icon-д `warningText` (#8A5A00, light) хэрэглэх эсвэл `warningIcon` токен нэмэх. (`SyncCard.tsx:44` цэг ч мөн 2.06:1, гэхдээ хажууд нь «Офлайн» текст байгаа тул minor.)
3. **a11y тест токенуудыг хоёр горимд шалгадаг ч бодит хэрэглээний хосыг шалгадаггүй** — `mobile/src/__tests__/a11y.test.ts`.
   Дээрх 1, 2 нь яг үүнээс болж үлдсэн (`onPrimary/primaryAction` шалгагдсан ч `white/error`, `warning/surface` шалгагдаагүй).
   Мөн `ThemeProvider` / `appearance.store`-д тест алга: `system`+dark → dark, `light` override, `getMeta` алдаа → `system` хэвээр, хадгалагдсан утга буруу бол үл тоох.
   Засвар: хэрэглэгддэг хосыг (badge, warning icon, reward bar track) тестэд нэмэх; `loadAppearancePreference`, scheme resolution-д unit тест бичих.

## Minor
4. **Light `reward` progress bar `surfaceMuted` track дээр 2.55:1** — `mobile/app/progress.tsx:180`, `mobile/src/features/quests/components/DailyQuestCard.tsx:60`. Тоо хажууд нь байгаа тул WCAG зөрчил биш ч бүдэг. Санал: `rewardIcon` (#5B54D6) эсвэл `xpBar`.
5. **`@expo-google-fonts/nunito` package.json-д үлдсэн** — `mobile/package.json:6`. Код дотор `Nunito`/`fontFamily` хэрэглээ **алга** (шалгасан). Хасахад owner-ийн зөвшөөрөл хэрэгтэй (dependency дүрэм).
6. **docs/DESIGN_SYSTEM.md §0 хуучирсан** — `docs/DESIGN_SYSTEM.md:19` «Бусад дэлгэц `colors` (статик цайвар) ашигласаар» гэсэн ч `app/` ба `src/`-д (pets-ийг оролцуулаад) статик `colors` import **нэг ч үлдээгүй**, hard-coded hex зөвхөн habit өнгөний түлхүүр (`constants.ts`, `schemas.ts`, `pet.tsx:52-55`, `AIRecommendationCard.tsx:12`) ба shadow #000. Тиймээс `mobile/src/theme/index.ts:25` `@deprecated colors`-ыг хасаж болно; §0-ийн текстийг шинэчлэх.
7. **Override-оос «Систем» рүү буцахад нэг frame буруу scheme** — `mobile/src/theme/ThemeProvider.tsx:48-53`. `Appearance.setColorScheme('light')` хийсний дараа `useColorScheme()` override утгыг буцаадаг; «Систем» сонгоход эхний render хуучин (`light`) утгаар, дараа нь effect `auto` болгоход солигдоно → богино анивчилт (system=dark үед). Засвар: `setAppearancePreference` дотор `Appearance.setColorScheme`-ийг `setState`-ээс өмнө синхрон дуудах.
8. **Splash нь хадгалсан сонголтыг биш системийн горимыг дагана** — `mobile/app.json` splash `dark`. Систем dark + апп «Цайвар» үед хар splash → цайвар апп. Native хязгаарлалт; doc-д тэмдэглэхэд хангалттай.
9. **`home.tsx:90` `router.push('/profile')`** — tab руу шилжихэд бусад газар `router.navigate` хэрэглэсэн (`home.tsx:193`, `DailyQuestCard.tsx:35`). Тууштай байдлын үүднээс `navigate`.
10. **Мэдэгдэл дарахад `router.push(route)`** — `mobile/src/features/notifications/hooks.ts:13` (өмнөх код). Stack дэлгэц (`/rewards`) нээлттэй үед `/family` push хийвэл (tabs) давхар push болох магадлалтай. `navigate` илүү аюулгүй. Pre-existing.

## Сэжиг шалгасан, асуудал олдоогүй
- **Эхний paint-д system scheme анивчих уу?** Үгүй. `SplashScreen.preventAutoHideAsync()` module түвшинд (`_layout.tsx:46`); `RootNavigator` зөвхөн `appearanceReady && status !== 'loading'` үед render болж, `hideAsync` түүний дотор дуудагдана. Тиймээс хадгалсан сонголт ачаалагдахаас өмнөх render splash-ийн ард үлдэнэ. `getMeta` алдаа гарвал `finally` → `system`-ээр үргэлжилнэ.
- `Appearance.setColorScheme('auto'|'light'|'dark')` — RN 0.88.1 `ColorSchemeOverride` `'auto'`-г дэмжинэ. `expo-system-ui` plugin + `userInterfaceStyle: automatic` зөв; `setBackgroundColorAsync` алдааг залгина.
- `makeStyles` cache — scheme тус бүрд module түвшинд нэг удаа; context утга (`THEMES[scheme]`) тогтвортой → нэмэлт re-render зардал алга.
- Навигаци: `/home`, `/pet`, `/profile` → `(tabs)`; `/quests`, `/rewards` → `signedIn && hasFamily` guard доторх stack дэлгэц. Backend-ийн мэдэгдлийн route-ууд (`/rewards`, `/family`, `/habit/:id`) бүгд шийдэгдэнэ. `anchor: 'index'` тул deep link-ийн доор түүх байна; `BackHeader` түүхгүй үед `router.replace('/')` → index redirect.
- Хуучин `profile` modal (`signedIn` guard) хасагдсан — одоо `hasFamily` шаарддаг tab болсон; onboarding-д профайл руу орох холбоос байхгүй (шалгасан).
- a11y label: diff-д хасагдсан label байхгүй, бүгд reformat.

## Verdict
**Must fix first (жижиг):** #1 ба #2 (AA зөрчил, тус бүр нэг мөрийн засвар) + тэдгээрийн тест (#3). Бусад нь commit-ын дараа хийж болно.
