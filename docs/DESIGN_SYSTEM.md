# DESIGN_SYSTEM.md — Family Habit (mobile)

Эзэмшигч: **FH-Mobile**. Энэ баримт `mobile/`-ийн **одоогийн кодыг** тайлбарлана (2026-12-10, Variant C).
Эх сурвалж: `mobile/src/theme/` (`colors.ts`, `ThemeProvider.tsx`, `appearance.ts`, `index.ts`),
`mobile/src/components/ui/*`, `mobile/src/store/{motion,appearance}.store.ts`, `mobile/app/_layout.tsx`.
Шийдвэр: `docs/ARCHITECTURE.md` §14 (§12-ыг орлосон), `docs/UI_UX_RULES.md` §0 C1/C2, §11.
Дизайны эх: claude.ai Design System https://claude.ai/artifact/PZayELdYjAMtozJbRCAuXg (`project/tokens.json`,
theme `neutral` = light, `neutral-dark` = dark), canvas https://claude.ai/artifact/8J835hUGqeSbCBJRzgraTn.

Хэв маяг: **Variant C** — саармаг суурь (цайвар #F5F5F5 / жинхэнэ хар), өнгө нь дадлуудаас, брэнд violet
**#5A52E0** зөвхөн сонгосон өдөр, streak гинж, гол товч, XP-д. Систем фонт (SF Pro / Roboto). Light + dark.

---

## 0. Theme-д шилжүүлэх заавар (дараагийн агентуудад)

Одоогийн байдал (Sprint A, 2026-12-11): `app/` ба `src/` бүхэлдээ (pets-ийг оролцуулаад) theme-д орсон —
статик `colors` import **нэг ч үлдээгүй**. Hard-coded hex зөвхөн habit өнгөний түлхүүр (`constants.ts`, `schemas.ts`,
`pet.tsx`, `AIRecommendationCard.tsx`) ба shadow `#000`. `@/theme`-ийн `@deprecated colors` export одоохондоо
үлдсэн (хэрэглээгүй, хасаж болно). Шинэ код доорх загварыг дагана.

### 0.1 Загвар

```tsx
import { StyleSheet, View } from 'react-native';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

export function HabitRow({ habit }: { habit: Habit }) {
  const { colors, habit: habitColor } = useTheme(); // JSX дотор (icon color, prop)
  const styles = useStyles();                       // StyleSheet — scheme тус бүрд нэг удаа үүснэ
  const h = habitColor(habit.color);                // backend-ийн hex → дэлгэцийн өнгө
  return (
    <View style={[styles.row, { backgroundColor: h.tint }]}>
      <AppText color={h.ink}>{habit.title}</AppText>
      <Check color={colors.secondary} />
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    row: { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.md },
  }),
);
```

Механик алхам (файл бүрт):
1. `import { colors, … } from '@/theme'` → `import { makeStyles, useTheme, … } from '@/theme'`.
2. `const styles = StyleSheet.create({…})` → `const useStyles = makeStyles((c) => StyleSheet.create({…}))`,
   дотор нь `colors.x` → `c.x`.
3. Style эсвэл өнгө ашигладаг компонент бүрийн эхэнд `const { colors } = useTheme(); const styles = useStyles();`
   (early `return`-ээс **өмнө**, hook-ийн дүрэм).
4. Module түвшний өнгөтэй const (`const TONES = { a: colors.x }`) → функц болгоно: `const tones = (c: ColorTokens) => ({…})`.
5. Default prop-д өнгө бичихгүй (`color = colors.text` ✗) → `color?: string`, биед нь `color ?? colors.text`.
6. `shadow.card` → `makeStyles((c, theme) => … ...theme.shadow.card)` (dark-д сүүдэргүй).
7. Reanimated `useAnimatedStyle` доторх өнгө → `useTheme()`-ээс авсан утгыг closure-оор дамжуулна.
8. Шалгах: `npm run typecheck && npm run lint && npm test`; Профайл → «Харагдах байдал» → Бараан болгож дэлгэцийг харах.

### 0.2 API

| Нэр | Тайлбар |
|---|---|
| `useTheme()` | `{ scheme: 'light'\|'dark', isDark, colors, shadow: { card }, habit(storedHex) }` |
| `makeStyles((c, theme) => StyleSheet.create(…))` | `useStyles` hook буцаана; scheme тус бүрд **нэг удаа** үүсгээд cache-лэнэ |
| `ThemeProvider` | `app/_layout.tsx`-д. Систем scheme + апп доторх сонголт; `Appearance.setColorScheme` (Alert, Switch, picker, гар) ба `expo-system-ui` root дэвсгэрийг тааруулна |
| `useAppearanceStore` (`@/theme/appearance`) | `preference: 'system'\|'light'\|'dark'` |
| `setAppearancePreference` / `loadAppearancePreference` (`@/store/appearance.store`) | SQLite `meta`-д `pref:appearance` түлхүүрээр хадгална (motion-тэй ижил). Root layout эхний дэлгэцээс өмнө ачаална |
| `lightColors`, `darkColors`, `palettes` | Ижил түлхүүртэй хоёр палитр (тест шалгана) |
| `habitColor(stored, scheme)`, `habitPalette` | Дадлын өнгөний map (§2.4) |
| `colors` | **@deprecated** — статик `lightColors`. Зөвхөн шилжээгүй файлууд compile болохын тулд үлдсэн. Шинэ кодонд хэрэглэхгүй |
| `fontWeights`, `typography`, `spacing`, `radius`, `motion` | Scheme-ээс хамаарахгүй |

Navigation: `(tabs)/_layout.tsx` tab bar, `sceneStyle`, root `Stack` `contentStyle`, React Navigation theme
(`DarkTheme`/`DefaultTheme` + манай өнгө), `StatusBar` (`light`/`dark`) бүгд theme-ийг дагана.
`app.json`: `userInterfaceStyle: "automatic"`, splash `dark.backgroundColor #000000`, `expo-system-ui` plugin.

### 0.3 Хийх / хийхгүй

- ✅ Текст: `text`, `secondary` (бүдэг), `*Text` токен. Fill/icon: `primary`, `success`, `purple`, `reward`…
- ✅ Гол товчны дэвсгэр `primaryAction` + `onPrimary` (dark-д `primary` нь #7A73FF — цагаан текст 4.5:1 хүрэхгүй).
- ✅ Control-ийн хүрээ (TextField, secondary Button) `borderStrong`; `border` зөвхөн чимэглэлийн зураас.
- ✅ Дадлын өнгийг **үргэлж** `habit(habit.color)`-оор: `fill` (pill, ring, ✓), `tint` (дэвсгэр), `ink` (tint дээрх текст), `onFill`.
- ✅ Streak flame `streak` (0 өдөр бол `secondary`, хэзээ ч улаан биш), chip дэвсгэр `streakSoft`.
- ✅ XP progress `xpBar`, XP badge `xp` + `onXp`; quest/reward icon `rewardIcon`, дэвсгэр `rewardSoft`.
- ❌ `#RRGGBB` шууд бичихгүй (§9-ийн үл хамаарах зүйлээс бусад). `colors.white`-ийг "цайвар дэвсгэр" гэж хэрэглэхгүй — dark-д буруу.
- ❌ `habit.color`-ийг (backend hex) шууд `backgroundColor` болгохгүй — цагаан текст 2.2–4.2:1 болно.
- ❌ Module түвшинд `StyleSheet.create` дотор өнгө — scheme солигдоход шинэчлэгдэхгүй.
- ❌ `fontFamily` бичихгүй (Nunito хасагдсан) — зөвхөн `typography` / `fontWeights`.
- ❌ Dark-д сүүдрээр гүн гаргахгүй: `surface` (#1C1C1E) / `surfaceMuted` (#2C2C2E) өнгөөр ялгана.

---

## 1. Үндсэн дүрэм

- Өнгө, зай, булан, фонтыг **зөвхөн `@/theme`-ийн токеноор** ашиглана. Шууд hex бичихгүй (үл хамаарах зүйл §9-д).
- Өнгийг `useTheme()` / `makeStyles()`-ээр (§0); статик `colors` deprecated.
- UI текст **Монгол хэлээр**. Код, identifier англиар.
- Дэлгэц бүр loading / empty / error / offline төлөвтэй байна (`StateViews`, `Skeleton`, `SyncBanner`).
- Дарагдах элемент бүр ≥ 44pt, `accessibilityRole` + Монгол `accessibilityLabel`-тэй.
- Хөдөлгөөн Reduce Motion-г (систем + апп доторх тохиргоо) хүндэтгэнэ.
- Expo Go дээр ажиллах ёстой: шинэ native module нэмэхгүй (зөвшөөрөлгүйгээр).
- Цайвар + бараан горим (`userInterfaceStyle: "automatic"`); Профайл → «Харагдах байдал»: Систем / Цайвар / Бараан.

---

## 2. Өнгө (Variant C, `lightColors` / `darkColors`)

Утга нь DS `tokens.json`-ийн `neutral` / `neutral-dark`. Код дахь нэр (DS нэр хаалтанд).

### 2.1 Суурь ба брэнд

| Токен | Light | Dark | Хэрэглээ |
|---|---|---|---|
| `background` | `#F5F5F5` | `#000000` | Дэлгэц, BottomSheet |
| `surface` | `#FFFFFF` | `#1C1C1E` | Card, мөр, input, tab bar |
| `surfaceMuted` | `#EBEBEB` | `#2C2C2E` | ProgressBar / Segmented track, chip |
| `border` | `#E3E3E3` | `#2C2C2E` | Чимэглэлийн зураас (< 3:1) |
| `borderStrong` | `#8A8A8E` | `#7C7C82` | Control-ийн хүрээ (≥ 3:1) |
| `text` | `#2D2D2D` | `#F2F2F7` | Үндсэн текст, icon |
| `secondary` (text-muted) | `#666666` | `#A1A1A6` | Бүдэг текст, идэвхгүй tab |
| `placeholder` | `#666666` | `#A1A1A6` | TextField placeholder |
| `primary` | `#5A52E0` | `#7A73FF` | Fill/тэмдэг: сонгосон өдөр, ring, focus. Текст биш |
| `primaryAction` / `primaryPressed` | `#5A52E0` / `#4A43C4` | ижил | Гол товч (+ `onPrimary` #FFF, 5.65:1) |
| `primarySoft` / `primaryText` | `#EEEDFF` / `#5249D8` | `#26244A` / `#A5A0FF` | Зөөлөн дэвсгэр / violet текст |
| `purple` / `purpleSoft` / `purpleText` (secondary) | `#8B85FF` / `#F0EFFF` / `#5B54D6` | `#8B85FF` / `#26244A` / `#B7B3FF` | AI, quest, reward |
| `accent` / `accentSoft` / `accentText` / `onAccent` | `#FFB84D` / `#FFF3DC` / `#8A5A00` / `#2D2D2D` | `#FFB84D` / `#3A2C10` / `#FFC970` / `#1C1C1E` | Дулаан accent, quest товч |

### 2.2 XP, reward, streak, төлөв

| Токен | Light | Dark | Хэрэглээ |
|---|---|---|---|
| `xp` / `xpSoft` / `xpText` / `onXp` | `#5A52E0` / `#EEEDFF` / `#5249D8` / `#FFF` | `#5A52E0` / `#26244A` / `#A5A0FF` / `#FFF` | XP badge, toast, `+20 XP` |
| `xpBar` | `#5A52E0` | `#7A73FF` | XP / reward progress fill |
| `reward` / `rewardSoft` / `rewardText` / `rewardIcon` / `onReward` | `#8B85FF` / `#F0EFFF` / `#5B54D6` / `#5B54D6` / `#FFF` | `#8B85FF` / `#26244A` / `#B7B3FF` / `#B7B3FF` / `#FFF` | Quest, reward, achievement (`onReward` зөвхөн icon / ≥ 20px bold) |
| `streak` / `streakSoft` | `#B45309` / `#FFF3DC` | `#FF9F0A` / `#3A2C10` | Streak flame / chip |
| `success` / `successSoft` / `successText` / `onSuccess` | `#178741` / `#E3F1E8` / `#147639` / `#FFF` | `#178741` / `#12301E` / `#4ADE80` / `#FFF` | Биелэлт |
| `warning` / `warningSoft` / `warningText` | `#FF9F0A` / `#FFF3DC` / `#8A5A00` | `#FF9F0A` / `#3A2C10` / `#FFC970` | Офлайн banner. `warning` fill нь текст/icon **биш** (цагаан дээр 2.06:1); icon, цэг, текст → `warningText` |
| `error` / `errorSoft` / `errorText` | `#DC2626` / `#FDE7E7` / `#B91C1C` | `#FF453A` / `#3B1414` / `#FF7A72` | Алдаа |
| `errorFill` / `onError` | `#DC2626` / `#FFF` | `#DC2626` / `#FFF` | Дүүргэлттэй алдааны badge (уншаагүй тоо), 4.83:1 хоёр горимд |
| `info` / `infoSoft` / `infoText` / `focusRing` | primary-ийн alias | primary-ийн alias | Sync banner, focus |
| `group` / `groupBorder` | `#EBEBEB` / `#DFDFDF` | `#1C1C1E` / `#2C2C2E` | Habit pill-ийн бүлэг container |
| `chrome` / `pillButton` | `rgba(255,255,255,.92)` / `#FFF` | `rgba(44,44,46,.92)` / `rgba(0,0,0,.45)` | Хөвөгч товч, pill-ийн товч |
| `overlay` | `rgba(0,0,0,.40)` | `rgba(0,0,0,.60)` | Backdrop |
| `white`, `shadow` | `#FFFFFF`, `#000000` | ижил | Цагаан icon (өнгөт fill дээр), сүүдэр |

### 2.3 Contrast

`src/__tests__/a11y.test.ts` хоёр scheme-д шалгана: бүх `*Text` + `text`/`secondary`/`placeholder` нь `background`,
`surface` дээр ≥ 4.5:1; товч (`onPrimary`/`primaryAction`, `onAccent`/`accent`, `onXp`, `onSuccess`) ≥ 4.5:1;
soft banner-ууд ≥ 4.5:1; `borderStrong`, `primary`, `xpBar` (track дээр), `focusRing` ≥ 3:1; `streak` ≥ 4.5:1;
light/dark түлхүүр ижил; 8 дадлын өнгө бүгд.
Мөн `USAGE_PAIRS` — компонентуудын **бодит** fg/bg хосууд (badge `onError`/`errorFill`, pending-sync icon
`warningText`/`surface`, SyncCard, SyncBanner, FormError, InlineError, Button variant, Segmented, ProgressBar г.м.):
текст ≥ 4.5:1, icon/цэг/хүрээ ≥ 3:1. Компонент шинэ хос хэрэглэвэл энд мөр нэмнэ.

### 2.4 Дадлын өнгө (`habitColor`)

Backend `HABIT_COLORS` / DB `Habit.color` нь **өнгөний түлхүүр** хэвээр (migration, API өөрчлөлтгүй). App
дэлгэцэнд бараан болгосон өнгө рүү map хийнэ (жижиг/том үсэг хамаарахгүй, мэдэгдэхгүй утга → slate).

| Хадгалсан (key) | `fill` (2 scheme) | Light `tint` / `ink` | Dark `tint` / `ink` |
|---|---|---|---|
| `#F97316` orange | `#C45305` | `#F6E3D7` / `#AB4804` | `#4E2C16` / `#FFF` |
| `#22C55E` green | `#178741` | `#DAECE1` / `#147639` | `#1A3C28` / `#FFF` |
| `#3B82F6` blue | `#1C6EF5` | `#DBE8FD` / `#0A5CE3` | `#1C355E` / `#FFF` |
| `#8B5CF6` violet | `#8554F6` | `#EBE4FE` / `#743CF5` | `#3C2D5F` / `#FFF` |
| `#EC4899` pink | `#E1177B` | `#FADAEA` / `#BF1368` | `#571A3A` / `#FFF` |
| `#F59E0B` amber | `#A46907` | `#F0E7D7` / `#905C06` | `#453317` / `#FFF` |
| `#14B8A6` teal | `#0E8478` | `#D8EBE9` / `#0C7369` | `#183B39` / `#FFF` |
| `#64748B` slate | `#64748B` | `#E6E9EC` / `#5A687D` | `#32363F` / `#FFF` |

`onFill` үргэлж `#FFFFFF` (≥ 4.5:1). HabitForm-ийн өнгө сонгогч backend утгыг илгээсээр байна; swatch-ийг шилжилтийн үеэр `fill`-ээр зурна (одоо хуучин hex-ээр).

---

## 3. Typography (`typography`, `fontWeights`)

Фонт: **system stack** (iOS SF Pro, Android Roboto) — font файл ачаалахгүй, Ө/Ү/Ё бүрэн дэмжинэ.
`fontFamily` бичихгүй; зөвхөн `fontWeight` (`fontWeights.regular|semibold|bold|extrabold` = 400/600/700/800).
Line height нь кирилл диакритикт зориулж өргөн.

| Variant | Weight | Size / lineHeight | Хэрэглээ | Header role |
|---|---|---|---|---|
| `display` | 800 | 32 / 40 | Том тоо, hero | ✅ |
| `title` | 800 | 24 / 32 | Дэлгэцийн гарчиг | ✅ |
| `heading` | 700 | 18 / 26 | Хэсгийн гарчиг, sheet title | ✅ |
| `body` | 400 | 16 / 24 | Үндсэн текст (default) | |
| `bodyStrong` | 600 | 16 / 24 | Мөрийн гарчиг | |
| `caption` | 600 | 13 / 18 | Тайлбар, hint, алдаа | |
| `label` | 700 | 14 / 20 | Талбарын шошго, товч (товчонд 16) | |

Tab label: 12 / 700. Текстийг **үргэлж `AppText`**-ээр харуулна (§6.1): font scaling асаалттай, дээд хязгаар 1.6×.
`@expo-google-fonts/nunito` package.json-д үлдсэн (хасах = dependency өөрчлөлт, зөвшөөрөл хэрэгтэй), код ашиглахгүй.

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

Сүүдэр: `useTheme().shadow.card` — light: `#000`, opacity 0.06, radius 14, offset (0, 4), Android `elevation: 2`;
dark: сүүдэргүй. (Статик `shadow.card` deprecated.)

### 4.1 `motion` — Direction B "Crisp & Warm" (FH-Manager 2026-12-22, `docs/research/MOTION_RESEARCH.md` §4)

Эх файл: `mobile/src/theme/motion.ts` (`@/theme`-ээс re-export). FH-Mobile, FH-AI-Game хоёул импортлоно — хуулбар үүсгэхгүй.
Reanimated helper-ууд (`bezier`, `listItemEntering`, `listLayout`): `mobile/src/components/ui/motionPresets.ts`.

| Токен | Утга | Хэрэглээ |
|---|---|---|
| `spring.effects` | damping 80 · stiffness 1600 · mass 1 (~145ms, overshoot-гүй) | Segmented pill, мөрийн `layout`, өнгө/opacity |
| `spring.snappy` | damping 67 · stiffness 1400 · mass 1 (~150ms) | Toggle, sheet доторх элемент, toast |
| `spring.check` | damping 45 · stiffness 900 · mass 1 (~200ms, ~3% overshoot) | **Зөвхөн** check-off товч |
| `spring.pet` | damping 27 · stiffness 500 · mass 1 (~300ms, ~10% overshoot) | **Зөвхөн** pet |
| `duration.press` | 100 | `PressableScale`, CompleteButton press-in |
| `duration.fade` | 120 | Opacity шилжилт; Reduce Motion үеийн дээд хязгаар |
| `duration.listItemNew` | 180 | Шинээр нэмэгдсэн мөр: opacity + translateY 8px |
| `duration.progress` | 350 | ProgressBar / XP bar (EmphasizedDecelerate) |
| `duration.counter` | 400 | `AnimatedNumber` (ease-out) |
| `duration.toastOut` | 150 | Toast гарах |
| `easing.emphasizedDecelerate` | cubic-bezier(0.05, 0.7, 0.1, 1) | Орж ирэх, progress |
| `easing.standard` | cubic-bezier(0.2, 0, 0, 1) | Press, гарах |

Дүрэм:
- Spring бүр `mass: 1`-ийг **заавал** тодорхой заана (Reanimated 4-ийн default mass удаан дэвхцэлт үүсгэдэг).
- Дэлгэцийн entering / stagger анимац **байхгүй**. Жагсаалтад зөвхөн *шинээр нэмэгдсэн* мөр `listItemEntering`
  (`<LayoutAnimationConfig skipEntering>` дотор), эрэмбэ солигдоход `listLayout`.
- Мөнхийн loop хориотой — ганц үл хамаарах нь pet-ийн idle амьсгал.
- Навигаци: stack `animation: 'default'` (платформын native push), Android modal route-ууд (`invite`, `habit/new`,
  `habit/[id]/edit`) `slide_from_bottom`; tabs `animation: 'none'`, haptic-гүй.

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
Props: `TextProps` + `variant?: TypographyVariant` (default `body`), `color?: string` (default `useTheme().colors.text`),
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
`PressableProps` + `pressedScale?` (default 0.97). Дарах/суллахад `motion.duration.press` (100ms),
`easing.standard`, `ReduceMotion.System`. Card/товчны micro-interaction-д ашиглана.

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
Сонголтын "pill" `spring.effects`-ээр (~145ms) гулсана, сонгоход `Haptics.selectionAsync()`.

### 6.8 `ProgressBar`
Props: `progress` (0–1; NaN/Infinity → 0), `color?` (default primary), `height?` (default 10),
`accessibilityLabel?`. Mount үед анимацгүй (утгаараа шууд гарна); зөвхөн утга өөрчлөгдөхөд 350ms
`easing.emphasizedDecelerate`. Reduce Motion (систем эсвэл апп) үед шууд.

### 6.9 `AnimatedNumber`
`AppTextProps` + `value`, `duration?` (default `motion.duration.counter` = 400), `suffix?`. Өмнөх утгаас ease-out
cubic-ээр тоолно (XP counter), цифр roll хийхгүй. Δ ≤ 3 эсвэл `useReduceMotion()` (систем + апп) үед шууд солигдоно.

### 6.10 `Skeleton`, `SkeletonRow`, `ListSkeleton`
- `Skeleton`: `width?`, `height?` (14), `rounded?` (`radius.sm`). **Статик** `surfaceMuted` блок (pulse loop-гүй).
- `SkeletonRow`: `trailing?` — habit/quest/reward мөрийн хэлбэр.
- `ListSkeleton`: `rows?` (3), `trailing?`. **Офлайн** үед skeleton биш, `LoadingState`-ийн офлайн мессежийг харуулна.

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
Props: `visible`, `onClose`, `title?`, `children`. Transparent `Modal` (`animationType="none"`); нээхэд backdrop
fade + sheet доороос 220ms (`emphasizedDecelerate`), хаахад sheet доош 180ms + backdrop fade (`standard`), дууссаны
дараа Modal unmount. Reduce Motion үед зөвхөн 120ms opacity. Sheet `maxHeight 90%`, доод safe-area padding. Гар нээгдэхэд `KeyboardAvoidingView` sheet-ийг өргөнө:
iOS `padding`, Android `height` (Android edge-to-edge тул `adjustResize` цонхыг багасгахгүй).

### 6.15 `BackHeader`
Props: `title?`, `variant?: 'back'|'close'`, `right?`. 44×44 дугуй товч (`router.back()`; түүхгүй бол
`router.replace('/')`), label "Буцах"/"Хаах".

### 6.15a `EntryRow`
Props: `icon`, `title`, `subtitle?`, `onPress`. Өөр дэлгэц нээх мөр (icon bubble `rewardSoft`, chevron), ≥ 64pt.
Pet tab (Даалгавар, Шагнал) ба Профайл tab (Ахиц ба амжилт, Шагнал)-д.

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
- Reduce Motion үед: spatial хөдөлгөөн 0, opacity ≤ 120ms, pet статик байрлал, баяр = зөвхөн текст + haptic.
- Reduce Motion-ийг тусгайлан шалгадаг газрууд: `BottomSheet`, `ProgressBar`, `CompleteButton`, `CelebrationHost`, `AnimatedPet`,
  `AIThinkingIndicator`, root/`(auth)`/`(onboarding)` stack layout-ууд, `AnimatedNumber`.

**Хугацаа:** `motion` токен (§4.1). CompleteButton: fill 120ms + check зурах 160ms (40ms delay), press 0.92 → 1
`spring.check`, 6 цэгийн burst нэг удаа 280ms — нийт ≤ 300ms. BottomSheet 220 / 180ms, ProgressBar 350ms,
AnimatedNumber 400ms, invite код `FadeIn` 120ms. SyncBanner FadeIn 200 / FadeOut 160, NoticeHost 200 / 160 (хэвээр).

**Haptics (`expo-haptics`)** — Direction B, зөвхөн утга учиртай мөчид. Нэг үйлдэлд нэг haptic (давхардуулахгүй):

| Haptic | Хэзээ | Жишээ файл |
|---|---|---|
| `impactAsync(Light)` | Дадал биелүүлэх (check-off), pet арчлах | `CompleteButton.tsx`, `app/(tabs)/pet.tsx` |
| `selectionAsync` | Segmented, picker | `components/ui/Segmented.tsx` |
| `notificationAsync(Success)` | Quest, level-up, form амжилттай хадгалах (habit new/edit, profile, invite, family үүсгэх/нэгдэх, нууц үг) | `QuestCard.tsx`, `CelebrationHost.tsx`, `app/habit/new.tsx` |
| `notificationAsync(Warning)` | Буцаах / устгах | `DeleteAccountSheet.tsx` (бүртгэл устсан) |
| `notificationAsync(Error)` | Алдаа | `DeleteAccountSheet.tsx` |
| — | **Tab солих үед haptic байхгүй** | `app/(tabs)/_layout.tsx` |

Habit дэлгэрэнгүйд (`app/habit/[id]/index.tsx`) биелүүлэх нь `CompleteButton`-ийн Light-аар л хязгаарлагдана (өмнө нь
хариу ирэхэд Success давхар цохидог байсан).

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
- `app/(tabs)/pet.tsx` — арчилгааны товчны өнгө, rarity өнгө (FH-AI-Game; theme шилжилтэд токен руу).

---

## 10. Зөрчил / нээлттэй асуулт

1. **Spec-ийн палитр хуучирсан.** `family_habit_spec.tex` (~355–363 мөр) Primary #F97316, Background #FFF9F3,
   Text #1E293B, Purple #8B5CF6 "Quest, special reward" гэж бичсэн хэвээр. Код ба ARCHITECTURE §12
   (эзэмшигчийн шийдвэр) #6C63FF палитр, quest-д **Accent #FFB84D**, purple-ыг **AI**-д ашиглана. Spec-ийг шинэчлэх эсэх — FH-Manager.
2. **ARCHITECTURE §7.12** нь #F97316 / `primaryText #C2410C` гэсэн хуучин шийдвэрийг "ШИЙДСЭН" гэж харуулсаар;
   §12 үүнийг орлосон гэж бичсэн ч §7.12-д тэмдэглэгээ алга.
3. ~~`TextField` placeholder шууд hex~~ — шийдсэн: `colors.placeholder` (5.7:1 / 7.0:1).
4. ~~`AnimatedNumber` апп доторх `'reduce'` тохиргоог тооцохгүй~~ — шийдсэн: `useReduceMotion()` (2026-12-22).
5. **`AvatarPicker`** `accessibilityLabel={key}` нь англи түлхүүр ("fox", "bear") — screen reader англиар уншина.
   Монгол нэр хэрэгтэй.
6. **`app/ai/coach.tsx:234`** `KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}` —
   Android дээр гар оруулгыг дээш өргөхгүй. Файл FH-AI-Game-ийнх тул `'height'` болгох саналыг FH-Manager-т дамжуулсан.
7. ~~Dark mode байхгүй~~ — хэрэгжсэн (Variant C, §0). Шилжээгүй дэлгэцүүд dark-д статик цайвар өнгөтэй хэвээр.
