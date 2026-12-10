# DESIGN_SYSTEM.md — Family Habit (mobile)

Эзэмшигч: **FH-Mobile**. Энэ баримт `mobile/`-ийн **одоогийн кодыг** тайлбарлана (2026-12-10).
Эх сурвалж: `mobile/src/theme/index.ts`, `mobile/src/components/ui/*`, `mobile/src/hooks/useReduceMotion.ts`,
`mobile/src/store/motion.store.ts`, `mobile/app/_layout.tsx`. Брэнд палитрын шийдвэр: `docs/ARCHITECTURE.md` §12.

Хэв маяг: "Modern Playful Minimalism" — зөөлөн дэвсгэр, том булан, тод primary товч, бага сүүдэр, Монгол хэлний
кирилл үсэгт зориулсан өргөн мөр хоорондын зай.

---

## 1. Үндсэн дүрэм

- Өнгө, зай, булан, фонтыг **зөвхөн `@/theme`-ийн токеноор** ашиглана. Шууд hex бичихгүй (үл хамаарах зүйл §9-д).
- UI текст **Монгол хэлээр**. Код, identifier англиар.
- Дэлгэц бүр loading / empty / error / offline төлөвтэй байна (`StateViews`, `Skeleton`, `SyncBanner`).
- Дарагдах элемент бүр ≥ 44pt, `accessibilityRole` + Монгол `accessibilityLabel`-тэй.
- Хөдөлгөөн Reduce Motion-г (систем + апп доторх тохиргоо) хүндэтгэнэ.
- Expo Go дээр ажиллах ёстой: шинэ native module нэмэхгүй (зөвшөөрөлгүйгээр).
- App зөвхөн цайвар горимтой: `app.json` → `"userInterfaceStyle": "light"`. Dark mode токен одоогоор байхгүй.

---

## 2. Өнгө (`colors`)

### 2.1 Брэнд палитр (ARCHITECTURE §12, 2026-11-25 эзэмшигчийн шийдвэр)

| Брэнд нэр | Hex | Токен | Хэрэглээ |
|---|---|---|---|
| Primary | `#6C63FF` | `colors.primary` | Гол үйлдлийн товч, XP, progress, focus border, идэвхтэй tab |
| Secondary | `#8B85FF` | `colors.purple` | AI / coach дүүргэлт, icon |
| Accent | `#FFB84D` | `colors.accent` (= `colors.warning`) | Quest, онцгой шагналын товч (бараан тексттэй), онцлох |
| Background | `#F7F7FC` | `colors.background` | Дэлгэцийн дэвсгэр, BottomSheet |
| Text | `#25243A` | `colors.text` | Үндсэн текст, icon |

> Анхаар: брэндийн "Secondary" (#8B85FF) нь кодод `colors.purple` нэртэй. Кодын `colors.secondary` (#66657C) бол
> **бүдэг текстийн** өнгө (caption, hint), брэндийн Secondary биш.

### 2.2 Бусад токен

| Токен | Hex | Хэрэглээ |
|---|---|---|
| `primarySoft` | `#EEEDFF` | Primary-ийн зөөлөн дэвсгэр (EmptyState icon, сонгосон avatar, info banner) |
| `primaryPressed` | `#5A52E0` | Primary дарагдсан төлөв |
| `surface` | `#FFFFFF` | Card, TextField, товчны secondary дэвсгэр |
| `surfaceMuted` | `#EFEFF8` | ProgressBar track, Segmented track |
| `secondary` | `#66657C` | Бүдэг текст (caption, hint, placeholder биш) |
| `border` | `#E6E5F2` | Хүрээ, Skeleton, BottomSheet handle |
| `success` / `successSoft` | `#22C55E` / `#DCFCE7` | Амжилт, completion, онлайн цэг |
| `warning` / `warningSoft` | `#FFB84D` / `#FFF3DC` | Анхааруулга, офлайн banner |
| `error` / `errorSoft` | `#EF4444` / `#FEE2E2` | Алдааны icon, border / дэвсгэр |
| `purpleSoft` | `#F0EFFF` | AI-ийн зөөлөн дэвсгэр |
| `white` | `#FFFFFF` | Primary товч дээрх текст |
| `overlay` | `rgba(37, 36, 58, 0.45)` | Modal / BottomSheet-ийн backdrop |

### 2.3 Contrast хувилбарууд (жижиг текстэд, WCAG AA ≥ 4.5:1)

Палитрын өнгө (fill, icon, progress)-ийг жижиг **текстэд** шууд хэрэглэхгүй, оронд нь:

| Текстийн токен | Hex | Аль өнгийг орлох вэ |
|---|---|---|
| `primaryText` | `#5249D8` | `primary` (ghost товч, сонгосон Segmented, info banner) |
| `purpleText` | `#5B54D6` | `purple` (AI текст) |
| `warningText` | `#8A5A00` | `warning`/`accent` (офлайн banner, CONFLICT шошго) |
| `successText` | `#15803D` | `success` |
| `errorText` | `#B91C1C` | `error` (талбарын алдаа, FormError, danger товч) |

ARCHITECTURE §12-ийн тэмдэглэл: Primary дээрх цагаан текст 4.3:1 (том/тод товчны 3:1 шаардлагыг хангана);
Accent дээрх бараан текст 8.8:1; #8B85FF жижиг текстэд зөвхөн ~3:1 тул текстэд `purpleText` хэрэглэнэ.

---

## 3. Typography (`typography`, `fonts`)

Фонт: **Nunito** (`@expo-google-fonts/nunito`) — `Nunito_400Regular`, `_600SemiBold`, `_700Bold`, `_800ExtraBold`.
Line height нь Ө, Ү, Ё зэрэг кирилл үсгийн тэмдэгтэд зориулж өргөн.

| Variant | Фонт | Size / lineHeight | Хэрэглээ | Header role |
|---|---|---|---|---|
| `display` | ExtraBold | 32 / 40 | Том тоо, hero | ✅ |
| `title` | ExtraBold | 24 / 32 | Дэлгэцийн гарчиг | ✅ |
| `heading` | Bold | 18 / 26 | Хэсгийн гарчиг, sheet title | ✅ |
| `body` | Regular | 16 / 24 | Үндсэн текст (default) | |
| `bodyStrong` | SemiBold | 16 / 24 | Онцолсон текст | |
| `caption` | SemiBold | 13 / 18 | Тайлбар, hint, алдаа | |
| `label` | Bold | 14 / 20 | Талбарын шошго, товч (товчонд 16 болгон томруулна) | |

Текстийг **үргэлж `AppText`**-ээр харуулна (§6.1): font scaling асаалттай, дээд хязгаар 1.6×.

---

## 4. Зай, булан, сүүдэр, хөдөлгөөний хугацаа

| `spacing` | xxs | xs | sm | md | lg | xl | xxl | xxxl |
|---|---|---|---|---|---|---|---|---|
| px | 4 | 8 | 12 | 16 | 20 | 24 | 32 | 48 |

| `radius` | sm | md | lg | xl | pill |
|---|---|---|---|---|---|
| px | 10 | 14 | 20 | 28 | 999 |

Түгээмэл хэрэглээ: дэлгэцийн хажуугийн padding `lg`; Card `radius.lg` + `padding lg`; товч/талбар `radius.md`;
BottomSheet дээд булан `radius.xl`.

`shadow.card`: `#25243A`, opacity 0.06, radius 16, offset (0, 6), Android `elevation: 2`.

`motion` (ms, UX spec-ээс): `tab` 220 · `modal` 200 · `press` 120 · `stateChange` 250.

---

## 5. Хүртээмж (a11y) дүрэм

Кодод хэрэгжсэн байдлаар:

1. **Дарах талбай ≥ 44pt.** `Button` minHeight 52 (ghost 44); `BackHeader` товч 44×44; `Segmented` item 44;
   `InlineError` "Дахин" 44; жижиг icon товчинд `hitSlop` (8–12) нэмнэ.
2. **Role + Монгол label.** `Button` → `accessibilityRole="button"`, `accessibilityLabel={title}`,
   `accessibilityState={{ disabled, busy }}`. Icon-оос бүтсэн товч заавал label-тэй ("Буцах", "Хаах",
   "Нууц үгийг харуулах", "… арилгах").
3. **Гарчиг.** `AppText`-ийн `display`/`title`/`heading` автоматаар `accessibilityRole="header"`.
4. **Font scaling** унтраахгүй; `maxFontSizeMultiplier = 1.6` (`AppText`, `TextField`). Emoji avatar-д л
   `allowFontScaling={false}`.
5. **Live region.** Талбарын алдаа `polite`, `FormError` `assertive` + `role="alert"`, `SyncBanner` `polite`.
6. **Progress.** `ProgressBar` → `role="progressbar"` + `accessibilityValue {min:0,max:100,now}`;
   `LoadingState`/`ListSkeleton` → `progressbar` + "Ачаалж байна…".
7. **Radio бүлэг.** `Segmented`, `AvatarPicker` → `radiogroup` / `radio` + `accessibilityState.selected`.
8. **Modal.** `BottomSheet` → sheet дээр `accessibilityViewIsModal`; backdrop нь "Хаах" товч; Android back →
   `onRequestClose`.
9. **Чимэглэл нуух.** `Avatar`, `Skeleton` → screen reader-ээс нуусан.
10. **Тоо.** `AnimatedNumber` screen reader-т үргэлж эцсийн утгыг (`accessibilityLabel`) хэлнэ.
11. **Contrast.** Жижиг текстэд §2.3-ын `*Text` хувилбар.

---

## 6. Компонентууд (`mobile/src/components/ui`)

Import: `@/components/ui/<Name>` (barrel файл байхгүй).

### 6.1 `AppText`
Props: `TextProps` + `variant?: TypographyVariant` (default `body`), `color?: string` (default `colors.text`),
`align?: 'left'|'center'|'right'`, `maxFontSizeMultiplier` (default 1.6). Гарчгийн variant → header role.
```tsx
<AppText variant="caption" color={colors.secondary}>Өнөөдөр 3 дадал</AppText>
```

### 6.2 `Button`
Props: `title`, `onPress`, `variant?: 'primary'|'secondary'|'ghost'|'danger'|'quest'` (default `primary`),
`loading?`, `disabled?`, `icon?: ReactNode`, `accessibilityHint?`, `testID?`.

| variant | Дэвсгэр / текст | Хэрэглээ |
|---|---|---|
| `primary` | primary / white | Гол үйлдэл |
| `secondary` | surface + border / text | Хоёрдогч ("Дахин оролдох") |
| `ghost` | transparent / primaryText, minHeight 44 | Текст холбоос маягийн |
| `danger` | errorSoft / errorText | Устгах, гарах |
| `quest` | accent / text | Quest, онцгой шагнал |

`loading` эсвэл `disabled` үед opacity 0.55, дарагдахгүй; loading үед `ActivityIndicator`. `PressableScale` дээр суурилсан.

### 6.3 `PressableScale`
`PressableProps` + `pressedScale?` (default 0.97). Дарахад `motion.press` (120ms)-аар жижгэрнэ,
`ReduceMotion.System`. Card/товчны micro-interaction-д ашиглана.

### 6.4 `Card`
Props: `children`, `style?`. `surface`, `radius.lg`, `padding lg`, `gap sm`, `shadow.card`.

### 6.5 `TextField`
Props: `TextInputProps` + `label` (заавал), `error?`, `hint?`, `secure?` (нүдний icon-оор харуулах/нуух), `ref?`.
Border: алдаа → `error`, focus → `primary`, бусад → `border`; minHeight 52. `accessibilityLabel` default нь `label`.
Алдаа нь hint-ийг орлоно.

### 6.6 `DateField` / `TimeField`
- `DateField`: `label`, `value: string|null` ("YYYY-MM-DD"), `onChange`, `minimumDate?`, `placeholder?`
  (default "Сонгоогүй"), `clearable?`, `error?`. Харуулах формат `YYYY.MM.DD`. iOS — compact picker
  (`locale="mn-MN"`), Android — `DateTimePickerAndroid` dialog. Өдрийг 12:00-д тогтоож DST-ээс сэргийлнэ.
- `TimeField`: `label`, `value: string|null` ("HH:mm"), `onChange`, `placeholder?` (default "Сануулахгүй"),
  `defaultTime?` (default "19:00"), `hint?`. 24 цагийн формат. Дадлын сануулгад.

### 6.7 `Segmented<T>`
Props: `options: { value, label, disabled? }[]`, `value`, `onChange`, `accessibilityLabel?`.
Сонголтын "pill" `motion.stateChange`-аар гулсана, сонгоход `Haptics.selectionAsync()`.

### 6.8 `ProgressBar`
Props: `progress` (0–1; NaN/Infinity → 0), `color?` (default primary), `height?` (default 10),
`accessibilityLabel?`. 600ms анимац, `ReduceMotion.System`.

### 6.9 `AnimatedNumber`
`AppTextProps` + `value`, `duration?` (default 700), `suffix?`. Өмнөх утгаас ease-out cubic-ээр тоолно (XP counter).

### 6.10 `Skeleton`, `SkeletonRow`, `ListSkeleton`
- `Skeleton`: `width?`, `height?` (14), `rounded?` (`radius.sm`). Pulse (opacity 1↔0.45, 750ms), Reduce Motion үед статик 0.7.
- `SkeletonRow`: `trailing?` — habit/quest/reward мөрийн хэлбэр.
- `ListSkeleton`: `rows?` (3), `trailing?`. **Офлайн** үед pulse хийхгүй, `LoadingState`-ийн офлайн мессежийг харуулна.

### 6.11 `StateViews`
- `LoadingState({ label? })` — онлайн: spinner + "Ачаалж байна…"; офлайн: "Офлайн байна. Холбогдмогц энд ачаална."
- `ErrorState({ message, onRetry?, retrying? })` — "Уучлаарай, асуудал гарлаа" + "Дахин оролдох".
- `InlineError({ message, onRetry? })` — дэлгэцийн нэг хэсгийн алдаа, бусад хэсэг ажилласаар.
- `EmptyState({ icon, title, message, action? })`.

### 6.12 `FormError`
`message?: string|null` — хүсэлтийн түвшний алдааны banner (буруу нууц үг, сүлжээ). Хоосон үед юу ч гаргахгүй.

### 6.13 `Screen`
Props: `children`, `scroll?` (default true), `edges?` (default `['top','left','right']`), `footer?`,
`refreshing?`, `onRefresh?`. SafeArea + `SyncBanner` + `KeyboardAvoidingView` (iOS `padding`, Android `height`)
+ ScrollView (`keyboardShouldPersistTaps="handled"`) + pull-to-refresh (primary өнгөтэй). `footer` нь доор тогтмол.

### 6.14 `BottomSheet`
Props: `visible`, `onClose`, `title?`, `children`. Transparent `Modal` (fade backdrop) + `SlideInDown` (260ms)
sheet, `maxHeight 90%`, доод safe-area padding. Гар нээгдэхэд `KeyboardAvoidingView` sheet-ийг өргөнө:
iOS `padding`, Android `height` (Android edge-to-edge тул `adjustResize` цонхыг багасгахгүй).

### 6.15 `BackHeader`
Props: `title?`, `variant?: 'back'|'close'`, `right?`. 44×44 дугуй товч (`router.back()`), label "Буцах"/"Хаах".

### 6.16 `Avatar`, `AvatarPicker`
- `Avatar`: `avatarKey`, `photoUrl?`, `size?` (48), `kind?: 'user'|'family'`, `background?`. Зураг байвал
  session token-оор (`Authorization` header) ачаална, алдаа гарвал emoji руу буцна.
  Preset: `USER_AVATARS` (12 амьтан), `FAMILY_AVATARS` (8) — key нь backend allow-list-тэй ижил.
- `AvatarPicker`: `kind`, `value`, `onChange` — 56×56 emoji grid, radio бүлэг.

---

## 7. Хөдөлгөөн, haptics, Reduce Motion

**Reduce Motion хоёр эх сурвалжтай** (`useReduceMotion()` = систем `||` апп):
- Систем: Reanimated `useReducedMotion()` / `ReduceMotion.System`.
- Апп доторх тохиргоо: `useMotionStore` (`'system' | 'reduce'`), SQLite `meta`-д `pref:motion` түлхүүрээр
  хадгална (`loadMotionPreference`, `setMotionPreference`).
- `'reduce'` үед `app/_layout.tsx`-ийн `MotionConfig` → `<ReducedMotionConfig mode={ReduceMotion.Always} />`,
  тэгснээр бүх Reanimated анимац (layout анимац ч) багасна.
- Reduce Motion-ийг тусгайлан шалгадаг газрууд: `Skeleton`, `CompleteButton`, `CelebrationHost`, `AnimatedPet`,
  `AIThinkingIndicator`, `(tabs)`/`(auth)`/`(onboarding)` layout-ууд, `AnimatedNumber`.

**Хугацаа:** `motion` токен (§4). Бусад: BottomSheet 260ms, ProgressBar 600ms, AnimatedNumber 700ms,
SyncBanner FadeIn 200 / FadeOut 160.

**Haptics (`expo-haptics`)** — зөвхөн утга учиртай мөчид:

| Үйлдэл | Haptic | Файл |
|---|---|---|
| Segmented сонголт | `selectionAsync` | `components/ui/Segmented.tsx` |
| Дадал биелүүлэх | `impactAsync(...)` | `features/habits/components/CompleteButton.tsx` |
| Quest дуусгах / шагнал | `notificationAsync(...)` | `features/quests/components/QuestCard.tsx` |
| Level-up, баяр | `notificationAsync(...)` | `features/gamification/components/CelebrationHost.tsx` |
| Planner, профайл амжилт | `notificationAsync(...)` | `features/ai/components/PlannerTab.tsx`, `app/profile.tsx` |

Мөн `app/invite.tsx`, `app/habit/*`, `app/pet.tsx`, `app/ai/coach.tsx`, onboarding/auth дэлгэцүүд haptics ашигладаг.

---

## 8. Монгол хэлний бичвэрийн дүрэм

Кодын одоогийн хэрэглээнээс:
- Найрсаг, товч өгүүлбэр: "Уучлаарай, асуудал гарлаа", "Дахин оролдох".
- Товчны текст үйл үгээр: "Хадгалах", "Буцах", "Хаах", "… арилгах".
- Төлөв: "Ачаалж байна…" (… тэмдэгт), "Офлайн горим · N үйлдэл синк хүлээж байна" (дунд цэг `·` тусгаарлагч).
- Огноо `YYYY.MM.DD`, цаг 24 цагийн `HH:mm`, locale `mn-MN`.
- Технологийн зарим үг латинаар/зээлдсэн хэвээр: "XP", "pet", "синк", "офлайн", "онлайн".
- Алдааны мессежийг сервер Монголоор буцаавал түүнийг шууд харуулна (`SyncIssue.message` г.м.).
- Кирилл диакритик (Ө, Ү, Ё) таслагдахгүйн тулд typography-ийн lineHeight-ийг багасгахгүй.

---

## 9. Үл хамаарах зүйлс (шууд hex)

- `features/pets/animation/art.tsx` — pet-ийн дүрслэлийн өнгө (палитр хэвээр гэж §12-т заасан). FH-AI-Game.
- `app/pet.tsx` — арчилгааны товчны өнгө, rarity өнгө (FH-AI-Game).
- `components/ui/TextField.tsx` — `placeholderTextColor="#A3AEC0"` (доорх асуултыг үз).

---

## 10. Зөрчил / нээлттэй асуулт

1. **Spec-ийн палитр хуучирсан.** `family_habit_spec.tex` (~355–363 мөр) Primary #F97316, Background #FFF9F3,
   Text #1E293B, Purple #8B5CF6 "Quest, special reward" гэж бичсэн хэвээр. Код ба ARCHITECTURE §12
   (эзэмшигчийн шийдвэр) #6C63FF палитр, quest-д **Accent #FFB84D**, purple-ыг **AI**-д ашиглана. Spec-ийг шинэчлэх эсэх — FH-Manager.
2. **ARCHITECTURE §7.12** нь #F97316 / `primaryText #C2410C` гэсэн хуучин шийдвэрийг "ШИЙДСЭН" гэж харуулсаар;
   §12 үүнийг орлосон гэж бичсэн ч §7.12-д тэмдэглэгээ алга.
3. **`TextField` placeholder** шууд hex `#A3AEC0` (токен биш). Цагаан дэвсгэр дээр contrast ойролцоогоор 2.2:1 —
   placeholder-т WCAG заавал биш ч уншихад бүдэг. `colors.placeholder` токен нэмэх эсэх.
4. **`AnimatedNumber`** Reduce Motion-ийг зөвхөн системээс (`AccessibilityInfo.isReduceMotionEnabled`) шалгадаг —
   апп доторх `'reduce'` тохиргоог тооцохгүй (JS анимац тул `ReducedMotionConfig` нөлөөлөхгүй). `useReduceMotion()`
   руу шилжүүлэх нь зүйтэй.
5. **`AvatarPicker`** `accessibilityLabel={key}` нь англи түлхүүр ("fox", "bear") — screen reader англиар уншина.
   Монгол нэр хэрэгтэй.
6. **`app/ai/coach.tsx:234`** `KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}` —
   Android дээр гар оруулгыг дээш өргөхгүй. Файл FH-AI-Game-ийнх тул `'height'` болгох саналыг FH-Manager-т дамжуулсан.
7. Dark mode байхгүй (`userInterfaceStyle: "light"`). Spec-д шаардлага бий эсэх тодорхойгүй.
