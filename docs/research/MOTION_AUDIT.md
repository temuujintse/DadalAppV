# Motion Audit — Family Habit mobile (FH-UI-Feasibility)

Огноо: 2026-12-22 · Task: `task_1a53cdb34e7d` · Эзэмшигчийн санал (2026-12-22): "эффектүүд хуурамч/хиймэл, хүнд мэдрэгдэж байна; орчин үеийн, маш хурдан шилжилт хүсэж байна".
Хамрах хүрээ: `mobile/app`, `mobile/src` дахь бүх анимэйшн, шилжилт, haptics, Reduce Motion. **Кодонд өөрчлөлт хийгээгүй** (read-only). Зэрэгцээ судалгаа: `docs/research/MOTION_RESEARCH.md` (FH-UI-Research) — энэ баримт түүнээс хамааралгүйгээр бичигдсэн, тулгалтыг FH-Manager хийнэ.

Суурь (`mobile/package.json`): `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.0`, `react-native-gesture-handler ~3.3.0`, `react-native-screens ~4.31.0`, `react-native-svg 15.16.0`, `expo-haptics ~58.0.8`, `expo-router ~58.0.35`. **LayoutAnimation, хуучин `Animated` API, Lottie, Moti ашиглагдаагүй** (сайн). Бүх Reanimated анимэйшн UI thread дээр ажилладаг. Цорын ганц JS-thread анимэйшн нь `AnimatedNumber` (rAF + setState).

Motion токен (`mobile/src/theme/index.ts:83`): `tab 220 · modal 200 · press 120 · stateChange 250`. `modal` токен хаана ч ашиглагдаагүй.

---

## 0. Гол дүгнэлт — "хуурамч, хүнд" мэдрэмж хаанаас ирж байна

1. **Дэлгэц бүр нээгдэх бүрт контент дотроо дахин "доороос хөвж" орж ирдэг** (`FadeInDown` + stagger). Stack push өөрөө 300–350ms гулсаж байхад дотор нь карт бүр 300–400ms-ээр, 40–240ms хоцрогдолтой дахин хөдөлдөг → нийт ~600–650ms "хөдөлгөөн" нэг шилжилтэнд. Энэ бол хамгийн том шалтгаан. Native апп (iOS Settings, Things, Linear) контентыг шилжилтийн дараа дахин анимэйт хийдэггүй.
2. **Таб солиход 220ms fade** (`app/(tabs)/_layout.tsx:24-25`). Native tab bar-ууд шууд солигддог; fade нь "удаан ачаалж байна" мэт мэдрэгдэнэ. Дээр нь lazy таб анх нээгдэхэд (1) давхар тоглоно.
3. **Сул (bouncy) spring-үүд** — `springify().damping(14/16)` default stiffness 100-тай (CelebrationHost), `withSpring(..., { damping: 5–9 })` (CompleteButton, AnimatedPet) → илт "хүүхэлдэйн" overshoot, тогтох хугацаа 0.6–1с.
4. **Celebration modal**: RN `Modal` fade (~300ms, native, тохируулах боломжгүй) + `ZoomIn` bouncy spring + 100–150ms хоцрогдолтой FadeIn (default 300ms) + 6с тасралтгүй эргэдэг цагираг → ~0.8–1с, "тоглоомын" мэдрэмж.
5. **ProgressBar дэлгэц бүрт 0-ээс 600ms-ээр дүүрдэг** — өгөгдөл өөрчлөгдөөгүй байхад ч. Хуурамч мэдрэмжийн нэг эх үүсвэр.
6. **Android дээр stack `slide_from_right`** — Material/Android 14+-ийн native шилжилтийг дарж бичсэн custom slide. iOS дээр native push руу (асуудалгүй) буудаг.

Ерөнхий зөвлөмж: **"Шилжилтийг платформд даатга, контентыг анимэйт бүү хий, зөвхөн хэрэглэгчийн үйлдэлд (tap, complete) 100–200ms хариу өг."** Бүгд Expo Go-д, шинэ package-гүйгээр хийгдэнэ.

---

## 1. Navigation (expo-router)

| # | Байршил | Одоогийн | Харагдах байдал | Шийдвэр |
|---|---|---|---|---|
| N1 | `mobile/app/_layout.tsx:195` root `Stack` `animation: reduceMotion ? 'none' : 'slide_from_right'` | native-stack. iOS: `slide_from_right` → **default native push** (~350ms, iOS curve, swipe-back). Android: custom slide (react-native-screens, "Android only") | iOS: native. Android: бүтэн дэлгэц баруунаас гулсана, Material-ийн fade-through/predictive-back мэдрэмжгүй | **Replace (Android)** → `animation: 'default'` (хоёр платформд native). Хэрэв Android-д хурдан slide хүсвэл `'ios_from_right'`-г туршина. Reduce Motion → `'none'` хэвээр (эсвэл `'fade'`) |
| N2 | `mobile/app/_layout.tsx:211-214` `invite`, `habit/new`, `habit/[id]/edit` `presentation: 'modal'` | iOS: native page sheet (swipe-down dismiss). Android: **энгийн push**-тай адил (screens docs) | iOS сайн. Android дээр modal гэж ялгагдахгүй, баруунаас гулсана | **Keep (iOS)**; Android-д `animation: 'slide_from_bottom'` эсвэл `'fade_from_bottom'`-г зөвхөн эдгээр 3 route-д нэмж modal мэт харагдуулах. Сонголт: `presentation: 'formSheet'` + `sheetAllowedDetents` (Expo Go-д байгаа react-native-screens) — богино формд (invite) тохиромжтой, гэхдээ keyboard/scroll регресс эрсдэлтэй |
| N3 | `mobile/app/(auth)/_layout.tsx:15`, `mobile/app/(onboarding)/_layout.tsx:15` | N1-тэй ижил `slide_from_right` | — | **Replace** N1-тэй хамт `'default'` |
| N4 | `mobile/app/(tabs)/_layout.tsx:24-25` `expo-router/js-tabs`, `animation: 'fade'`, `transitionSpec timing 220ms` (`motion.tab`) | JS tabs (bottom-tabs v7) scene fade | Таб дарахад 220ms бүдгэрч солигдоно; хурдан дарахад "хоцорсон" мэт | **Remove** → `animation: 'none'` (iOS/Android native tab-ын зан төлөв). Хамгийн бага хувилбар: `'fade'` 100–120ms. `motion.tab` токеныг 0/120 болгох |
| N5 | `mobile/app/(tabs)/_layout.tsx:20` `tabPress → Haptics.selectionAsync()` | Таб бүр, одоогийн таб дээр дахин дарахад ч | Зөөлөн тик | **Keep** (iOS native-тай адил) |
| N6 | `mobile/app/(tabs)/_layout.tsx:23` `lazy: true` | Таб анх нээгдэхэд mount → FadeInDown-ууд тоглоно | Анхны нээлтэд "ачаалж байна" мэдрэмж | **Keep** lazy, гэхдээ §2-ын entering-ийг авснаар асуудал арилна |

Тэмдэглэл: `animationDuration` нь native-stack дээр зөвхөн iOS-д, зарим animation-д л ажилладаг; native push-ыг хурдасгах гэж оролдохгүй байхыг зөвлөнө (платформын хурд = хэрэглэгчийн хүлээлт).

## 2. Дэлгэцийн entering / layout анимэйшн (Reanimated)

Нийтлэг: `FadeInDown` = opacity 0→1 + translateY ~25→0. Default easing. Бүгд дэлгэц mount болох бүрт (stack push бүрт, таб анх нээгдэхэд) тоглоно.

| # | Байршил | Одоогийн (нийт хугацаа) | Шийдвэр |
|---|---|---|---|
| E1 | `mobile/app/(tabs)/home.tsx:79,98,102,133,182,186,191,215` | 8 блок `FadeInDown.duration(350)`, delay 0→240 (**~590ms**) | **Remove**. Хамгийн их нь: өгөгдөл анх ирэхэд (skeleton → контент) бүх блокийг нэг `FadeIn.duration(150)` (translate-гүй) |
| E2 | `mobile/app/(tabs)/habits.tsx:101-102` | мөр бүр `FadeInDown.delay(min(i,8)*35).duration(280)` (**~560ms**) + `layout={LinearTransition.duration(200)}` | Stagger **remove**. `LinearTransition` **keep**, 150–180ms болгох (мөр устах/эрэмбэ солигдоход хэрэгтэй, утга бүхий хөдөлгөөн) |
| E3 | `mobile/app/(tabs)/family.tsx:89,159` | header 350ms + гишүүн бүр `delay(40*i).duration(300)` | **Remove** |
| E4 | `mobile/app/(tabs)/pet.tsx:138` | stage `FadeInDown.duration(300)` | **Remove** (pet өөрөө хөдөлгөөнтэй) |
| E5 | `mobile/app/rewards.tsx:184` | `delay(min(i,6)*40).duration(280)` (**~520ms**) | **Remove** |
| E6 | `mobile/app/quests.tsx:90` | бүлэг бүр `delay(gi*80).duration(300)` | **Remove** |
| E7 | `mobile/app/progress.tsx:65` | `FadeInDown.duration(300)` | **Remove** |
| E8 | `mobile/app/habit/[id]/index.tsx:169` | hero `FadeInDown.duration(300)` | **Remove** (push шилжилттэй давхцана) |
| E9 | `mobile/app/invite.tsx:76` | код/QR `ZoomIn.duration(220)` | **Replace** → `FadeIn.duration(150)` (zoom нь хиймэл) |
| E10 | `mobile/app/(auth)/welcome.tsx:17,24,29` | 500ms + delay 120 + `FadeInUp.delay(250).duration(400)` (**~650ms**) | **Speed up**: апп эхлэх брэнд мөч тул нэг удаа зөвшөөрнө — нийт ≤300ms (жишээ нь 200ms, delay ≤60, translate бага) эсвэл зөвхөн fade |
| E11 | `mobile/app/(onboarding)/family-setup.tsx:32,39,47` | 400ms, delay 100/180 (**~580ms**) | **Speed up** → ≤250ms нийт, эсвэл remove |
| E12 | `mobile/src/features/ai/components/PetMessageBubble.tsx:37` | `FadeIn.duration(250)` | **Speed up** → 150ms (chat bubble-д fade зөв) |
| E13 | `mobile/src/features/sync/components/SyncBanner.tsx:56` | `FadeIn 200` / `FadeOut 160` | **Keep** (статус өөрчлөгдсөнийг илэрхийлдэг, хурдан) |
| E14 | `mobile/src/components/NoticeHost.tsx:34-35` | `FadeInDown 200` / `FadeOutDown 160`, 2600ms харагдана | **Keep** (160–200ms toast стандарт) |

## 3. Celebration (FH-AI-Game эзэмшилтэй)

| # | Байршил | Одоогийн | Харагдах байдал | Шийдвэр |
|---|---|---|---|---|
| C1 | `mobile/src/features/gamification/components/CelebrationHost.tsx:58-59` XP toast | `SlideInUp.springify().damping(16)` (stiffness default 100 → ~600ms, overshoot) / `FadeOutUp 200`; 1800ms харагдана (`:28`) | Дээрээс "бөмбөлөг шиг" унаж ирнэ | **Replace** → `FadeInUp.duration(180)` (эсвэл spring `damping 20, stiffness 300`); exit 150ms хэвээр |
| C2 | `:120` `<Modal animationType="fade">` | RN Modal native fade (~300ms iOS, тохируулах боломжгүй), Reduce Motion-д ч fade хэвээр | Backdrop болон карт хоёулаа удаан бүдгэрнэ | **Replace** → `animationType="none"` + backdrop-ыг Reanimated `FadeIn.duration(150)`-аар |
| C3 | `:123` card `ZoomIn.springify().damping(14)` | 0→1 scale, сул spring (~0.8с, илт overshoot) | Хүүхэлдэйн "pop" | **Replace** → scale 0.94→1 + opacity, 180–200ms ease-out (`Easing.bezier(0.2,0,0,1)`) эсвэл `springify().damping(20).stiffness(260)` (overshoot бараг үгүй). Reanimated-д `ZoomIn`-оос эхлэх scale тохируулах боломжгүй тул жижиг custom entering worklet (`entering={(values) => {...}}`) эсвэл `FadeIn` + `withTiming(scale)` |
| C4 | `:105,129-142` ring | `withRepeat(withTiming(1, {6000, linear}), -1)` 6 sparkle-тэй цагираг тасралтгүй эргэнэ | "Хямд" тоглоомын эффект | **Remove** (эсвэл статик). **Алдаа**: `CelebrationModal` үргэлж mount хийгдсэн (queue хоосон үед `null` буцаана) → modal хаагдсаны дараа ч `spin` shared value UI thread дээр мөнхөд ажилласаар (cancelAnimation байхгүй) — илүүдэл ачаалал |
| C5 | `:144,159` badge/pet `FadeIn.delay(100/150)` (duration default 300) | Карт гарснаас хойш дахин хоцрогдолтой бүдгэрнэ | **Remove** delay/fade — карттайгаа хамт гарах |
| C6 | `:102` `Haptics Success` | modal бүрт | **Keep** — Success-ийг зөвхөн энд (level-up, quest, accessory) хадгалах (§7 харах) |

## 4. Habit complete

| # | Байршил | Одоогийн | Шийдвэр |
|---|---|---|---|
| H1 | `mobile/src/features/habits/components/CompleteButton.tsx:59,73-74` fill | `withTiming(180ms)` гэхдээ өнгийг `fill > 0.5` босгоор **шууд солино** → 180ms-ийн анимэйшн үнэндээ ~90ms хоцрогдол л | **Replace** → өнгийг шууд солих (shared value хэрэггүй) эсвэл `interpolateColor`-оор 120ms жинхэнэ шилжилт |
| H2 | `:61-66` pop | `withTiming(1.18, 110)` → `withSpring(1, {damping 9, stiffness 220})` (~400ms, 1–2 удаа дэвхцэнэ) | **Speed up / tame** → 1.08–1.1, spring `damping 15–18, stiffness 400` (~200ms, overshoot бага) |
| H3 | `:19-20,81-91,119-145` particles | 8 цэг, 520ms `Easing.out(cubic)` | **Speed up** → 300–350ms, 6 цэг, эсвэл remove. Spec 6.5 "checkmark + particles" гэсэн тул устгах бол эзэмшигчийн шийдвэр хэрэгтэй |
| H4 | `:95` `Haptics.impactAsync(Medium)` | complete дарахад | **Replace** → `Light` эсвэл `selectionAsync`-аас нэг шат хүчтэй; дараа нь celebration Success давхцахгүй байх |
| H5 | `busy` (`HabitCard.tsx:90`, `habit/[id]/index.tsx:216`) | `onMutate` optimistic (`features/habits/api.ts:228`) тул `done` шууд солигдоно; spinner зөвхөн `!done` үед | **Keep** — хурдны асуудал үүсгэхгүй |

## 5. Pet (FH-AI-Game эзэмшилтэй; эзэмшигчийн шийдвэр: 9 төлөв хадгална)

`mobile/src/features/pets/components/AnimatedPet.tsx` — SVG давхаргууд Reanimated transform-оор (UI thread). Ашиглагдах газар: `PetCard.tsx:47` (Home), `app/(tabs)/pet.tsx:139`, `CelebrationHost.tsx:145`, `PetNameSheet.tsx:90` (4 зүйл зэрэг IDLE).

| # | Төлөв / мөр | Одоогийн | Шийдвэр |
|---|---|---|---|
| P1 | IDLE `:173-179` | breathe 1500, tail 1200, headTilt 3000, blink 3.8с, ears 5.2с — бүгд `Easing.inOut(quad)`, зөөлөн | **Keep** (амьд мэдрэмжийн суурь). Гэхдээ **Home/Pet таб focus алдсан үед ч мөнхийн loop үргэлжилнэ** (tabs unmount хийдэггүй) → `useIsFocused`-аар зогсоох (battery/low-end Android) |
| P2 | HAPPY `:180-184` | 2 hop 18px (~640ms/hop), tail 240ms | **Keep**, hop 1 болгох эсвэл TRANSIENT_MS 1800 → 1200 |
| P3 | CELEBRATE `:185-190` | 3 hop 24px + rotate ±7° 5 удаа + glow + wag 200ms | **Speed up/tame** — hop 2, rotate хасах |
| P4 | LEVEL_UP `:191-216` | 260ms anticipation, 34px үсрэлт, **360° эргэлт 520ms**, `withSpring(1,{damping 7})` | **Replace** — 360° twirl хамгийн "хиймэл" нь; нэг үсрэлт + glow + scale 1.06 (damping ≥ 14) |
| P5 | UNLOCK `:218-224` | `withSpring(1.06, {damping 6})`, ears `damping 5` | **Tame** → damping 12–15 |
| P6 | EATING/CARE/SLEEPING/SAD `:225-250` | 220–2400ms loops | **Keep** (утга бүхий, удаан loop нь "амьсгал") |
| P7 | `mobile/src/features/pets/animation/pet-animation.ts:12-21` `TRANSIENT_MS` | HAPPY 1800, SAD 2600, EATING 2400, CARE 2200, LEVEL_UP/CELEBRATE 2600, UNLOCK 2200 | **Speed up** ~30% (1200–1800ms) |
| P8 | `mobile/src/features/pets/components/PetParticles.tsx:107-126` | emoji particle бүр 1400ms `withRepeat(-1)` (transient төлөв дуустал давтана); SLEEPING 💤 мөнхөд | **Keep** SLEEPING; бусдыг **нэг удаа** (repeat-гүй) тоглуулах — давтагдах emoji "хуурамч" мэдрэмж төрүүлнэ |

## 6. Shared UI components (FH-Mobile эзэмшилтэй)

| # | Байршил | Одоогийн | Харагдах байдал | Шийдвэр |
|---|---|---|---|---|
| U1 | `mobile/src/components/ui/PressableScale.tsx:31-41` (Button, Card, 21 файлд) | `withTiming(0.97, 120ms)` in/out, default easing | Хангалттай | **Keep**, жижиг сайжруулалт: press-in 80–90ms, release spring `damping 20 stiffness 400`. 0.97-оос доош бүү бууруул |
| U2 | `mobile/src/components/ui/ProgressBar.tsx:27-33` | mount бүрт **0→value 600ms**, `width` анимэйт | Дэлгэц нээх бүрт "дүүрч" байгаа мэт — хуурамч | **Replace**: `useSharedValue(clamped)`-аас эхлэх (mount дээр анимэйшнгүй), зөвхөн утга өөрчлөгдөхөд 200–250ms ease-out. `width` → `transform scaleX` руу шилжүүлбэл layout pass-гүй болох ч дугуй булан сунана — width хэвээр үлдээж болно |
| U3 | `mobile/src/components/ui/AnimatedNumber.tsx:9-45` | JS rAF, 700ms, ease-out cubic, setState frame бүрт | XP тоологч | **Speed up** → 350–400ms. **Алдаа**: зөвхөн системийн `AccessibilityInfo.isReduceMotionEnabled()`-ийг шалгадаг, **апп доторх "Хөдөлгөөн багасгах" тохиргоог үл тоомсорлодог** → `useReduceMotion()` ашиглах |
| U4 | `mobile/src/components/ui/Skeleton.tsx:33` | opacity 1↔0.45, 750ms, repeat | Тайван pulse | **Keep** (эсвэл 0.6-аас доош бүү бууруул). Блок бүр тусдаа loop → синк биш; хүсвэл нэг shared value-г `ListSkeleton`-д хуваалцах (сонголттой) |
| U5 | `mobile/src/components/ui/BottomSheet.tsx:26,40` (DeleteAccountSheet, PetNameSheet гэх мэт) | RN `Modal animationType="fade"` (~300ms) + `SlideInDown.duration(260)`; **exit animation алга** (Modal unmount → бүхэлдээ fade), drag-to-dismiss алга | Нээхэд удаан, хаахад sheet доош гулсахгүй "алга болно" | **Replace**: Modal `animationType="none"`, backdrop `FadeIn 150`, sheet `SlideInDown.duration(220).easing(Easing.bezier(0.2,0,0,1))`; хаахад `closing` state → `SlideOutDown 180` дуусмагц `onClose`. Drag-to-dismiss: `react-native-gesture-handler` (суусан) `Gesture.Pan` |
| U6 | `mobile/src/components/ui/Segmented.tsx:45` | pill `withTiming(x, 250ms)` default easing | — | **Speed up** → 180ms эсвэл spring `damping 22 stiffness 300` |
| U7 | `mobile/src/features/ai/components/AIThinkingIndicator.tsx:22-27` | 3 цэг ±4px, 250/250ms, delay-тэй | Стандарт typing | **Keep** |
| U8 | `RefreshControl` (`Screen.tsx:51`), `ActivityIndicator` (`StateViews.tsx:30`, `Button.tsx:62`, `profile.tsx:132`, `AIPreferenceCard.tsx:37`) | Native | — | **Keep** |

## 7. Haptics (`expo-haptics`)

| Байршил | Одоогийн | Шийдвэр |
|---|---|---|
| `(tabs)/_layout.tsx:20`, `Segmented.tsx:67` | `selectionAsync` | Keep |
| `CompleteButton.tsx:95` | `impactAsync(Medium)` | Replace → `Light` (§H4) |
| `pet.tsx:247` | `impactAsync(Light)` | Keep |
| `notificationAsync(Success)`: `habit/new.tsx:48`, `habit/[id]/edit.tsx:64`, `habit/[id]/index.tsx:99`, `invite.tsx:43`, `profile.tsx:65,75`, `create-family.tsx:28`, `join-family.tsx:26`, `reset-password.tsx:36`, `ai/coach.tsx:124,141`, `PlannerTab.tsx:68`, `QuestCard.tsx:79`, `DeleteAccountSheet.tsx:45`, `CelebrationHost.tsx:102` | 15+ газар Success (iOS дээр 2 давхар цохилт — хамгийн "хүнд" haptic) | **Speed up/thin out**: ердийн хадгалалт (habit/new, edit, profile, coach) → `Light` эсвэл хасах; Success-ийг зөвхөн celebration, quest claim, family үүсгэх/нэгдэхэд. Quest claim → Success + Celebration modal Success **давхар** — нэгийг нь хасах |
| `DeleteAccountSheet.tsx:46` Error | Keep |

## 8. Reduce Motion

- `mobile/src/hooks/useReduceMotion.ts` = систем `||` апп тохиргоо; `app/_layout.tsx:129-131` апп тохиргоо асаалттай үед `<ReducedMotionConfig mode={ReduceMotion.Always} />` → layout animation болон `ReduceMotion.System` ашигласан бүх Reanimated анимэйшнд хүрнэ. Navigation `'none'` болно. Сайн бүтэц.
- **Зөрүү 1**: `AnimatedNumber.tsx:25` апп тохиргоог үл тоомсорлоно (§U3).
- **Зөрүү 2**: RN `Modal animationType="fade"` (`CelebrationHost.tsx:120`, `BottomSheet.tsx:26`) Reduce Motion-д хамаарахгүй — `animationType="none"` болговол шийдэгдэнэ.
- **Зөрүү 3**: Tabs `animation: 'none'` болговол Reduce Motion салаалалт хэрэггүй болно.
- Төхөөрөмж дээр шалгах: `ReducedMotionConfig Always` нь `withTiming(..., {reduceMotion: System})`-ийг (ProgressBar, PressableScale) бодитоор алгасаж байгааг Expo Go-д нэг удаа баталгаажуулах.

---

## 9. Хэрэгжүүлэх боломж — Expo Go, шинэ dependency-гүй

**Бүх доорх ажил одоо суусан package-уудаар (Reanimated 4.7, gesture-handler 3.3, screens 4.31, expo-haptics) Expo Go дээр хийгдэнэ. Шинэ package, dev build, EAS build шаардлагагүй.**

| # | Ажил | Файл | Эзэмшигч | Хүч | Регрессийн эрсдэл |
|---|---|---|---|---|---|
| A1 | Дэлгэцийн entering/stagger-уудыг хасах (E1–E8, E11) | 10 дэлгэц | FH-Mobile (home, habits, family, progress, habit/[id], onboarding) · FH-AI-Game (pet, rewards, quests) | 0.5 өдөр | Бага (зөвхөн `Animated.View` → `View`; snapshot тест байвал шинэчлэх) |
| A2 | Tabs `animation: 'none'` (эсвэл 120ms) + `motion` токен шинэчлэх + DESIGN_SYSTEM §4/§7 | `(tabs)/_layout.tsx`, `theme/index.ts`, docs | FH-Mobile | 0.1 өдөр | Бага |
| A3 | Stack `'default'` (Android native) + Android modal route-д `slide_from_bottom` | `_layout.tsx` ×3 | FH-Mobile | 0.25 өдөр | Бага–дунд: Android 14+ predictive back, gesture-ийг бодит төхөөрөмж дээр шалгах |
| A4 | Celebration: Modal `none`, card 180ms, ring хасах + spin leak засах, toast fade | `CelebrationHost.tsx` | FH-AI-Game | 0.5 өдөр | Бага–дунд (custom entering worklet; queue-ийн дараалсан modal-ыг шалгах) |
| A5 | CompleteButton: pop/spring/particles хурдасгах, өнгө, haptic Light | `CompleteButton.tsx` | FH-Mobile | 0.25 өдөр | Бага (`CompleteButton` тест байвал шалгах) |
| A6 | ProgressBar mount-д анимэйшнгүй + 250ms; AnimatedNumber 400ms + `useReduceMotion` | `ProgressBar.tsx`, `AnimatedNumber.tsx` | FH-Mobile | 0.25 өдөр | Бага |
| A7 | BottomSheet: fade backdrop, 220ms in, 180ms exit (closing state) | `BottomSheet.tsx` | FH-Mobile | 0.5 өдөр | Дунд: бүх sheet (DeleteAccount, PetName, …) + keyboard + Android back-ийг шалгах |
| A8 | BottomSheet drag-to-dismiss (`Gesture.Pan`) | `BottomSheet.tsx` | FH-Mobile | 0.5–1 өдөр | Дунд: ScrollView-тай sheet дээр gesture зөрчил |
| A9 | Pet: LEVEL_UP twirl хасах, damping ≥12, TRANSIENT_MS −30%, particles repeat-гүй, unfocused таб дээр loop зогсоох | `AnimatedPet.tsx`, `PetParticles.tsx`, `pet-animation.ts`, `PetCard.tsx` | FH-AI-Game | 0.5–1 өдөр | Дунд: 9 төлөв бүрийг харж шалгах (эзэмшигчийн C3 шийдвэр — төлөв хасахгүй) |
| A10 | Haptics нимгэлэх (Success → Light/хасах) | ~12 файл | FH-Mobile · FH-AI-Game | 0.25 өдөр | Бага (UX шийдвэр — эзэмшигчээр батлуулах) |
| A11 | Segmented 180ms, PressableScale press-in 90ms, PetMessageBubble 150ms, invite FadeIn | 4 файл | FH-Mobile · FH-AI-Game | 0.1 өдөр | Бага |
| A12 | (Сонголттой) `invite`-ийг `presentation: 'formSheet'` + detents | `_layout.tsx`, `invite.tsx` | FH-Mobile | 0.5 өдөр | Дунд–өндөр: Android BottomSheetBehaviour, nested scroll |

Нийт: ~3.5–5 хөгжүүлэгч-өдөр. Санал болгох дараалал: **A1 → A2 → A6 → A5 → A4 → A3 → A11 → A10 → A7 → A9 → A8 → A12** (эхний 4 нь ~1 өдөрт "хурдан" мэдрэмжийн 80%-ийг өгнө).

### Шинэ package / dev build шаардах зүйлс (одоохондоо хэрэггүй)

| Санаа | Хэрэгтэй зүйл | Дүгнэлт |
|---|---|---|
| Native iOS/Android tab bar (UITabBarController, Material) | `expo-router/unstable-native-tabs` — expo-router-д багтсан, Expo Go-д react-native-screens-ээр ажилладаг байх магадлалтай, гэхдээ **unstable** API | 🟡 Шинэ package биш ч unstable; тусдаа spike хийх (0.5 өдөр), одоогийн JS tabs-ийг `animation: 'none'` болгох нь хангалттай |
| Shared element transition (карт → дэлгэрэнгүй) | Reanimated `sharedTransitionTag` — Reanimated 4-т feature flag/experimental | 🔴 Тогтворгүй, хийхгүй |
| Gorhom bottom-sheet | `@gorhom/bottom-sheet` — шинэ dependency (owner approval) | 🔴 Хэрэггүй: A7+A8 хангалттай |
| Lottie celebration/pet | `lottie-react-native` + asset | 🔴 Эзэмшигчийн C3 шийдвэрээр хойшлогдсон |
| Blur backdrop (sheet/modal ард) | `expo-blur` — шинэ dependency, Expo Go-д байгаа ч Android-д хүнд | 🟡 Owner approval; low-end Android-д санал болгохгүй |
| iOS 26 Liquid Glass / native zoom transition | Native module, Xcode 26 → EAS build | 🔴 Local Xcode 16.4 дээр боломжгүй |

---

## 10. Эрсдэл ба нээлттэй асуулт (FH-Manager / эзэмшигч)

1. **Particles (CompleteButton) ба Celebration-ий "баяр"** нь spec 6.5 / GAMIFICATION-д бичигдсэн — устгах уу, зөвхөн хурдасгах уу? Санал: хурдасгах (A4, A5), устгахгүй.
2. **Haptics нимгэлэх** нь UX шийдвэр — эзэмшигчийн зөвшөөрөл хэрэгтэй.
3. **Android stack `'default'`**: Android хувилбар бүрт өөр харагдана (Android 10–13: fade/scale, 14+: predictive-back). "Хоёр платформд ижил" хүсвэл `'ios_from_right'`.
4. Docs шинэчлэх: `docs/DESIGN_SYSTEM.md` §4 (`motion` токен), §6 (ProgressBar 600ms, AnimatedNumber 700ms, BottomSheet 260ms, Skeleton), §7 — хэрэгжүүлэлтийн дараа FH-Mobile шинэчилнэ.
5. Тест: `mobile/src/__tests__`-д анимэйшний хугацааг шалгадаг тест байвал хэрэгжүүлэгч шинэчилнэ; QA (FH-QA-Reviewer) Reduce Motion (систем + апп) хоёр горимыг шалгах.
