# Motion & micro-interaction судалгаа — Family Habit

> Гүйцэтгэсэн: **FH-UI-Research** · 2026-12-22 · Даалгавар `task_5c56feb322b8`
> Шалтгаан: эзэмшигчийн санал (2026-12-22) — "UI эффектүүд хэтэрхий хиймэл, хүнд; орчин үеийн, маш хурдан шилжилт хэрэгтэй."
> Төлөв: **судалгаа / санал**. Код өөрчлөөгүй. Сонгосон чиглэлийг эзэмшигч батлаад FH-UI-Feasibility → FH-Designer → FH-Mobile / FH-AI-Game руу шилжүүлнэ.

---

## 0. Товч дүгнэлт

1. **"Хиймэл, удаан" мэдрэмжийн гол шалтгаан бол апп өөрөө.** Платформ, номын сан сонгосноос болсон зүйл биш. Кодоос олдсон 4 тодорхой асуудал (§1):
   - Home дээр 8 блок дараалан гарч ирдэг (`FadeInDown` 350ms, delay 0–240ms). Иймээс контент **~590ms** болж байж бүрэн харагдана.
   - `CompleteButton`, pet, `CelebrationHost`-ийн spring-үүд **хэт сул damping-тэй** (ζ ≈ 0.06–0.15). Reanimated 4-ийн default `mass: 4` учраас ийм болж, **2–4.6 секунд савлаж** байна.
   - Celebration нь blocking modal бөгөөд 6 секундын тасралтгүй эргэдэг цагираг, zoom-overshoot, хоцорсон fade-тай.
   - Tab солих бүрд 220ms fade орж, бас haptic дуугардаг. iOS-ийн жинхэнэ tab bar үүнийг хоёуланг нь хийдэггүй.
2. **"Native" мэдрэмжийн дүрэм** (Apple HIG + Material 3):
   - Хөдөлгөөн богино, зорилготой, тасалж болдог байна.
   - Байнга давтагддаг үйлдэлд хөдөлгөөн бага байна.
   - Spring нь overshoot-гүй эсвэл бага overshoot-той (ζ ≥ 0.8) байна.
   - Контентыг хэзээ ч хойш саатуулахгүй.
3. **Санал болгож буй чиглэл: B "Crisp & Warm".** Навигаци бүрэн системийнх, UI хөдөлгөөн 100–250ms, критик damping-тай spring. "Амьд" мэдрэмжийг зөвхөн 2 газар үлдээнэ: дадал тэмдэглэх товч ба pet. Баяр 3 түвшинтэй, зөвхөн level-up нь бүтэн дэлгэцээр гарна.

---

## 1. Одоогийн аппын motion аудит (код, read-only)

| # | Газар | Одоо | Асуудал | Ангилал |
|---|---|---|---|---|
| 1 | `app/(tabs)/home.tsx:79–215` | 8 ширхэг `FadeInDown.delay(0…240).duration(350)` | Сүүлийн блок 590ms-д л байрандаа ирнэ. Skeleton-ы дараа контент дахин "хөвж" орно. Delayed content нь "fake" мэдрэмжийн #1 шалтгаан | хоцорсон контент |
| 2 | `family.tsx`, `quests.tsx`, `rewards.tsx`, `habits.tsx`, `pet.tsx`, `progress.tsx`, `habit/[id]` | Жагсаалт бүрт stagger (35–80ms × n), 280–350ms | Жагсаалт бүр "slide show" шиг гарна | хоцорсон контент |
| 3 | `(auth)/welcome.tsx`, `(onboarding)/family-setup.tsx` | 400–500ms, delay 100–250ms | Onboarding дээр зөвшөөрөгдөх ч урт | урт fade |
| 4 | `features/habits/components/CompleteButton.tsx:59–68` | scale → 1.18 (110ms), дараа нь `withSpring(1,{damping:9, stiffness:220})` + 520ms burst | Reanimated 4.7.1-ийн default `mass: 4` (`springConfigs.ts` `GentleSpringConfig`). Тиймээс ζ = 9/(2√(220·4)) ≈ **0.15**, overshoot ≈ 62%, тогтох хугацаа ≈ **3.5s**. Хамгийн их давтагддаг үйлдэл чинь хамгийн их савладаг | bounce overshoot |
| 5 | `features/pets/components/AnimatedPet.tsx:214–220` | `withSpring(…,{damping:5…7})` (stiffness 900, mass 4) | ζ ≈ 0.04–0.06, overshoot 80%+, ~4–5s савлана. Pet-ийг "резин" шиг болгож байна | bounce overshoot |
| 6 | `features/gamification/components/CelebrationHost.tsx:58,105,123,144,159` | Modal `fade` + `ZoomIn.springify().damping(14)` (ζ ≈ 0.12) + **6000ms `withRepeat` эргэлт (-1)** + FadeIn delay 100/150 | Blocking modal, тасралтгүй эргэлт, том overshoot. Toast нь `SlideInUp.springify().damping(16)` (ζ ≈ 0.13) | confetti/celebration spam |
| 7 | `app/(tabs)/_layout.tsx:20–25` | Tab: `fade` 220ms + tab дарах бүрд `Haptics.selectionAsync()` | iOS 18-ийн системийн tab солилт **анимацгүй, haptic-гүй**. Tab бүр дээрх haptic нь HIG-ийн "Avoid overusing haptics"-тэй зөрчилдөнө | илүүдэл |
| 8 | `app/_layout.tsx:195`, `(auth)`, `(onboarding)` | `animation: 'slide_from_right'` | iOS дээр native push-тэй ижил. Android дээр platform default-ыг (Android 14+ predictive back-тай) дарж бичдэг | платформын бус |
| 9 | `ProgressBar` 600ms · `AnimatedNumber` 700ms · `Skeleton` pulse 750ms | — | Хүлээн зөвшөөрөгдөхүйц, гэхдээ шинэ чиглэлд 350–450ms хангалттай | урт |
| 10 | `AnimatedNumber` | Зөвхөн системийн Reduce Motion-ыг шалгадаг (DESIGN_SYSTEM §10.4 аль хэдийн тэмдэглэсэн) | Апп доторх `'reduce'`-ийг тооцохгүй | a11y |

**Сайн хийгдсэн зүйлс:**
- `PressableScale` нь 0.97, 120ms.
- `useReduceMotion()` = систем || апп, мөн `ReducedMotionConfig` ашигладаг.
- Haptic-ийг ихэнхдээ зөвхөн амжилтын мөчид ашигладаг.
- `LinearTransition.duration(200)` жагсаалтын layout-д тохиромжтой.

---

## 2. Системийн гарын авлага (баталгаажсан тоонууд)

### 2.1 Apple (HIG Motion, Playing haptics, SwiftUI)

Эх сурвалжаас шууд иш татав:

- "Add motion purposefully… **Don't add motion for the sake of adding motion.** Gratuitous or excessive animation can distract people…"
- "**Aim for brevity and precision in feedback animations.** When animated feedback is brief and precise, it tends to feel lightweight and unobtrusive…"
- "**Let people cancel motion** … don't make people wait for an animation to complete before they can do anything, especially if they have to experience the animation more than once."
- "In apps, generally **avoid adding motion to UI interactions that occur frequently**."
- "Make motion optional … supplement visual feedback by also using alternatives like haptics and audio."
- Haptics: "**Use haptics consistently**… build a clear, causal relationship." "**Avoid overusing haptics** … can become tiresome when it plays frequently." "Prefer playing **short haptics that complement discrete events**." "**Match the intensity and sharpness** of a haptic with the animation."
- Haptic төрлүүд:
  - `notification.success`: "task or action has completed"
  - `impact.light`: "collision between small or lightweight UI objects"
  - `selection`: "UI element's values are changing"
- SwiftUI `Animation.default` (iOS 17+) = `spring(response: 0.55, dampingFraction: 1.0)`. Өөрөөр хэлбэл Apple-ийн default spring нь **overshoot-гүй**. `.smooth` нь "no bounce", `.snappy` нь "small amount of bounce" гэж тайлбарлагдсан. Яг тоог Apple нийтлээгүй.

iOS 18-ийн системийн зан төлөв (UIKit/SwiftUI default, ажиглалтад үндэслэсэн):

| Шилжилт | Зан төлөв | Ойролцоо хугацаа |
|---|---|---|
| Push / pop (navigation stack) | Баруунаас гулсана, өмнөх дэлгэц parallax-аар ~30% шилжинэ, edge-swipe-аар интерактив, тасалж болно | ~350–500ms, critically-damped spring |
| Tab солих | **Шууд** (анимацгүй, cross-fade-гүй, haptic-гүй) | 0ms |
| Sheet (modal) | Доороос spring, detent-тэй, татаж хааж болно | ~400–500ms орох, ~250–300ms гарах |
| Toggle / checkbox | Өнгө, байрлал ~200ms-д солигдоно; Switch-д системийн haptic | 150–250ms |

### 2.2 Material 3 (androidx Compose tokens, VERSION 41.1.19)

**Duration:** Short1–4 = 50/100/150/200 · Medium1–4 = 250/300/350/400 · Long1–4 = 450/500/550/600 · ExtraLong1–4 = 700–1000ms.

**Easing:**

| Token | Cubic-bezier |
|---|---|
| Emphasized | (0.2, 0, 0, 1) |
| EmphasizedDecelerate | (0.05, 0.7, 0.1, 1) — орох |
| EmphasizedAccelerate | (0.3, 0, 0.8, 0.15) — гарах |
| Standard | (0.2, 0, 0, 1) |
| StandardDecelerate | (0, 0, 0, 1) |
| StandardAccelerate | (0.3, 0, 1, 1) |

**Spring motion scheme** (Compose, mass = 1):

| Scheme | Spatial fast | Spatial default | Spatial slow | Effects fast | Effects default | Effects slow |
|---|---|---|---|---|---|---|
| **Standard** | ζ 0.9 / k 1400 | ζ 0.9 / k 700 | ζ 0.9 / k 300 | ζ 1 / k 3800 | ζ 1 / k 1600 | ζ 1 / k 800 |
| **Expressive** | ζ 0.6 / k 800 | ζ 0.8 / k 380 | ζ 0.8 / k 200 | ζ 1 / k 3800 | ζ 1 / k 1600 | ζ 1 / k 800 |

- **Spatial** = байрлал/хэмжээ (бага зэрэг overshoot зөвшөөрнө).
- **Effects** = өнгө/opacity (хэзээ ч overshoot хийхгүй, ζ = 1).
- Google-ийн "Expressive" scheme хүртэл spatial fast-д ζ 0.6 (≈10% overshoot) байна. Манай одоогийн ζ 0.06–0.15 (60–80% overshoot) нь үүнээс хол давсан.

### 2.3 Reanimated 4.7.1 руу хөрвүүлэх (`node_modules/react-native-reanimated/src/animation/spring/springConfigs.ts`)

- `withSpring` default = `GentleSpringConfig` (`damping 120, mass 4, stiffness 900` → ζ = 1) **ба** `duration 550, dampingRatio 1`.
- `damping` эсвэл `stiffness` өгвөл **physics горим** руу шилжинэ, mass нь **4 хэвээр** үлдэнэ. Одоогийн кодны алдаа яг үүнээс үүдэлтэй.
- `duration` эсвэл `dampingRatio` өгвөл duration горим болно. Энд `duration` нь *perceptual* бөгөөд бодит хугацаа нь ×1.5.
- `springify()` (layout animation) мөн адил default-ийг авна.
- **Дүрэм:** spring-ийг үргэлж `{ mass: 1, stiffness, damping }`-аар, эсвэл `{ duration, dampingRatio }`-аар бүрэн тодорхойлно.
- Physics хөрвүүлэлт: `damping = ζ · 2√(k·m)`.

| Нэр | ζ | k | m | `damping` | ~тогтох хугацаа | overshoot |
|---|---|---|---|---|---|---|
| M3 effects fast | 1.0 | 3800 | 1 | 123 | ~95ms | 0 |
| M3 effects default | 1.0 | 1600 | 1 | 80 | ~145ms | 0 |
| M3 spatial fast | 0.9 | 1400 | 1 | 67 | ~120–150ms | <1% |
| M3 spatial default | 0.9 | 700 | 1 | 48 | ~170–250ms | <1% |
| M3 expr. spatial fast | 0.6 | 800 | 1 | 34 | ~240ms | ~9% |
| *Одоогийн CompleteButton* | 0.15 | 220 | 4 | 9 | **~3.5s** | **~62%** |
| *Одоогийн pet damping 7* | 0.06 | 900 | 4 | 7 | **~4.6s** | **~83%** |

---

## 3. Харьцуулсан апп-ууд

> **Аргачлалын анхааруулга.** Motion-ыг App Store-ын screenshot-оос харах боломжгүй. Энэ хэсэгт хоёр төрлийн мэдээлэл байна:
> - **(а)** нийтлэгдсэн эх сурвалж (холбоостой);
> - **(б)** олон нийтэд мэдэгдэж буй хэв маяг, **кадраар хэмжээгүй**.
>
> (б)-д тусгайлан тэмдэг тавьсан. Миллисекундийг хэмжих шаардлагатай бол эзэмшигч/FH-Designer төхөөрөмж дээр 60fps screen recording хийж, кадр тоолох хэрэгтэй (§7 checklist). Апп-уудын нэр, icon, art, layout-ыг хуулахгүй (UI_UX_RULES §8). Зөвхөн зарчмыг авна.

| Апп | Шилжилт | Тэмдэглэх (check-off) | Progress / тоо | Баяр | Haptic | Ачаалал | "Native" болгож буй зүйл |
|---|---|---|---|---|---|---|---|
| **Things 3** | Системийн push. Шинэ task-ийн inline expand (а) | Checkbox: fill → checkmark → дуу, нийт ~500ms. Мөр шууд алга болохгүй, хэсэг хүлээгээд Logbook руу шилжинэ (а: Blake Crosley-ийн задаргаа, албан бус) | Progress pie жижиг, тайван | **Баяргүй** | Хөнгөн impact (а, албан бус) | Local-first, ачаалал бараг харагдахгүй | Хөдөлгөөн зөвхөн хэрэглэгчийн хүрсэн газар л болно |
| **Streaks** | Системийн | **Удаан дарж** цагираг дүүргэнэ ("can't be done accidentally" — Stuff.tv). Зарим хэрэглэгч хүлээх нь удаан гэж гомдолдог (App Store review) | Цагираг дүүрэх | Жижиг, цагираг доторх | (б) Дүүрэх үед | Local | Нэг үйлдэл = нэг тод хариу |
| **Apple Fitness / Health** | Системийн push, sheet | — | Цагираг spring-ээр дүүрнэ, тоо тоологдоно (б) | Цагираг хаагдах үед богино оч/эргэлт, хэдхэн секунд. Бүтэн дэлгэцийн шагнал зөвхөн badge-д (б) | Цагираг хаагдахад success (б) | Skeleton бараг байхгүй, cached өгөгдөл шууд | Тоонууд шууд харагдаж, зөвхөн өөрчлөлт хөдөлнө |
| **Finch** | Системийн | Тэмдэглэхэд жижиг шагнал (energy) | Шувууны "энерги" дүүрэх | Pet бүжиглэх зэрэг дүрийн хөдөлгөөнтэй, дулаан. Зарим урсгал удаан (б) | (б) | — | Дүрээр дамжуулсан сэтгэл хөдлөл. Гэхдээ дэлгэц хооронд удаан |
| **Duolingo** | Өөрийн | Хариулт бүрт шууд өнгө + haptic (б) | XP bar, тоо | Lesson дуусахад **бүтэн дэлгэцийн**, олон шаттай баяр. Reward-д Rive ашигладаг (Rive blog) | Хүчтэй, байнга (б) | — | **Анхааруулга:** хүүхдэд таалагдана, гэхдээ эзэмшигчийн "хиймэл/хүнд" гэсэн шүүмжлэлтэй яг тохирох хэв маяг |
| **Linear mobile** | Native Swift/Kotlin ("fast and fluid" — linear.app). Liquid Glass-ийг өөрсдөө хуулбарласан ч refraction-ыг алгассан | Status солих шууд | — | Баяргүй | Цөөн | Optimistic UI, spinner бараг үгүй | Хурд = optimistic update + системийн шилжилт |
| **Arc Search** | Өөрийн, хурдан, gesture-д тулгуурласан (б) | — | — | "Browse for me" үед ачааллыг хөдөлгөөнтэй бичвэрээр харуулна (б) | Swipe/tap-д хөнгөн (б) | Streaming контент | Ачааллын үеийн хөдөлгөөн нь контент өөрөө |
| **Revolut** | Системийн + bottom sheet | — | Мөнгөн дүн цифр бүрээр "roll" хийнэ (б) | Баяр бараг байхгүй | Гүйлгээ амжилттай болоход success (б) | Skeleton | Тоо өөрчлөгдөхөд л хөдлөнө |
| **Headspace** | Удаан, зөөлөн fade (б) | — | Амьсгалын хөдөлгөөн удаан | Тайван | Цөөн | — | Удаан motion нь бясалгалд тохирно, **habit tracker-т тохирохгүй** |
| **Grit** | Мэдээлэл олдсонгүй | — | — | — | — | — | Шалгах боломжгүй байсан |

**Хэв маягийн дүгнэлт** (эх сурвалж + HIG/M3-ийн тоонуудтай уялдуулсан):

| "Native" мэдрэгддэг | "Fake" мэдрэгддэг |
|---|---|
| Системийн push/sheet/tab, gesture-ээр тасалж болдог | Өөрийн custom slide/fade навигаци |
| Контент шууд байрандаа; зөвхөн *өөрчлөгдсөн* зүйл хөдөлнө | Дэлгэц бүр stagger-аар "хөвж" орох |
| 100–250ms, ζ ≥ 0.85 | 350ms+ fade, ζ < 0.5 "jelly" bounce |
| Дарсан элемент л scale хийнэ (0.97) | Бүх зүйл scale/zoom хийх |
| Баяр нь үйлдэлтэй пропорциональ, ≤ 1.2s, тасалж болно | Modal + тасралтгүй эргэлт + confetti давтагдах |
| Haptic цөөн, тууштай | Tab бүр, товч бүрд haptic |
| Cached/optimistic өгөгдөл → skeleton ховор | Spinner/skeleton → дараа нь fade-in |

---

## 4. Family Habit-ийн motion чиглэлүүд

Хэрэглэгчид: хүүхэд + насанд хүрэгчид. Онцлог: pet companion. Бүх чиглэлд дараах **нийтлэг суурь** хамаарна:
- Reduce Motion үед бүх spatial хөдөлгөөн 0 болж, зөвхөн ≤ 150ms opacity үлдэнэ. Haptic хэвээр үлдэнэ (HIG "Make motion optional").
- Spring-ийг үргэлж `mass: 1`-тэй бүрэн config-оор тодорхойлно.

### Чиглэл A — "System Quiet" (Things/Linear маягийн)

Платформ бүх зүйлийг хийнэ. Аппын өөрийн хөдөлгөөн бараг үгүй. Pet л "амьд" үлдэнэ.

| Token | Утга |
|---|---|
| Push / pop | Системийн (iOS native, Android `default` + predictive back) |
| Tab | `none` (0ms), haptic-гүй |
| Sheet / modal | Системийн `presentation: 'formSheet' / 'modal'` |
| Screen entering | **Байхгүй** |
| press | scale 0.97, timing 100ms |
| stateChange (segmented, toggle) | spring ζ 1 / k 1600 / m 1 (`damping 80`) |
| Check-off | Fill + checkmark, spring ζ 1 / k 1600, ≤ 150ms. Scale overshoot-гүй |
| Progress fill | 300ms, StandardDecelerate (0,0,0,1) |
| Number | Шууд солигдоно (тоолохгүй) |
| Celebration | Inline toast (150ms fade) ба pet HAPPY. Level-up-д ч modal-гүй |
| Haptic | Check-off `impact.light`; level-up `notification.success`; бусад нь системийн |
| Loading | Cached өгөгдлийг шууд харуулна, skeleton static (pulse-гүй) |

- **Давуу тал:** хамгийн хурдан, хамгийн "native", алдаа гарах эрсдэл бага.
- **Сул тал:** хүүхдэд хэт хуурай байж болзошгүй. Gamification-ий урам (XP, level) сулрах эрсдэлтэй.

### Чиглэл B — "Crisp & Warm" ★ санал болгож буй

Навигаци 100% системийнх, UI нь M3 *Standard* scheme-тэй ижил хурдтай. "Дулаан" мэдрэмжийг зөвхөн **дадал тэмдэглэх товч, pet, level-up** гэсэн 3 газар төвлөрүүлнэ. Баяр түвшинтэй байна.

| Token (`motion.*`) | Утга | Хэрэглээ |
|---|---|---|
| `nav.push` | Системийн (iOS native slide; Android `default`) | Stack |
| `nav.tab` | `none` (0ms), **haptic-гүй** | Tabs |
| `nav.sheet` | Системийн sheet (`formSheet` + detents эсвэл `modal`) | habit/new, edit, invite |
| `enter.content` | **Байхгүй** (skeleton→контент: opacity 120ms, delay 0, stagger 0) | Бүх дэлгэц |
| `enter.listItemNew` | Зөвхөн *шинээр нэмэгдсэн* мөр: opacity + translateY 8px, 180ms, EmphasizedDecelerate | Habits, Family |
| `layout` | `LinearTransition.springify()` ζ 1 / k 1600 / m 1 | Мөр дахин эрэмбэлэх |
| `press` | scale 0.97, timing 100ms (Standard) | PressableScale |
| `spring.effects` | ζ 1 / k 1600 / m 1 → `damping 80` (~145ms) | Өнгө, opacity, segmented pill |
| `spring.snappy` | ζ 0.9 / k 1400 / m 1 → `damping 67` (~150ms) | Toggle, sheet доторх элемент |
| `spring.check` | ζ 0.75 / k 900 / m 1 → `damping 45` (~200ms, ~3% overshoot) | **Зөвхөн** check-off товч |
| Check-off | 0→1 fill 120ms + checkmark stroke 160ms. Scale: 0.92 (press) → 1.0, `spring.check`-ээр (1.18 биш). Жижиг 6 цэг (burst) 280ms, нэг удаа. **Нийт ≤ 300ms, мөр шууд хариу өгнө** | CompleteButton |
| Progress fill | 350ms, EmphasizedDecelerate (0.05,0.7,0.1,1) | ProgressBar, XP bar |
| Number counter | 400ms ease-out; Δ ≤ 3 бол шууд солигдоно. Цифр "roll" хийхгүй | AnimatedNumber |
| Toast (+XP) | Дээрээс 8px + opacity, `spring.snappy` (~150ms), 1.6s байгаад 150ms-д гарна. Тасалж болно (tap) | XpToast |
| Celebration T1 (дадал) | Toast + pet HAPPY (≤ 900ms) + `impact.light` | Өдөр бүр |
| Celebration T2 (quest, streak 7/30, accessory) | Inline карт эсвэл pet UNLOCK ≤ 1.2s, modal-гүй + `notification.success` | Долоо хоногт хэд хэдэн удаа |
| Celebration T3 (level-up) | Sheet (blocking биш, татаж хаана). Badge `spring.check`, **эргэлт 1 удаа ≤ 800ms** (`withRepeat -1` биш), pet LEVEL_UP + `notification.success`. Нэг удаад 1 celebration; дараалсан бол нэгтгэнэ | Ховор |
| Pet idle / emotion | Pet-д зориулсан тусдаа: ζ 0.6 / k 500 / m 1 (`damping 27`, ~10% overshoot, ~300ms). Idle амьсгал 2.4–3s loop (зөвшөөрнө: дүр) | AnimatedPet |
| Skeleton | Static `surfaceMuted`, эсвэл 1.2s shimmer нэг удаа. 750ms pulse loop биш. Cached өгөгдөл байвал skeleton үзүүлэхгүй | Skeleton |
| Haptic | `impact.light` = check-off, pet care · `selection` = segmented, picker · `notification.success` = quest, level-up, амжилттай хадгалах (form) · `notification.warning` = undo/устгах · **tab дээр байхгүй** | — |
| Reduce Motion | Spatial = 0. Opacity ≤ 120ms. Pet = static pose (одоогийнх шиг). Celebration = зөвхөн текст + haptic | Бүгд |

- **Яагаад B?**
  - Эзэмшигчийн хоёр шаардлагыг ("хиймэл биш", "маш хурдан") шууд хангана.
  - Навигаци системийнх тул custom код багасна.
  - Хүүхдийн урам зориг pet, check-off, level-up-ээр хадгалагдана.
  - Тоонууд M3 Standard болон Apple-ийн "no-bounce default"-д тулгуурласан.
- **Эрсдэл:** Expo Go дээр `formSheet` detent, Android predictive back зэргийг FH-UI-Feasibility шалгах ёстой.

### Чиглэл C — "Playful Expressive" (M3 Expressive / Finch маягийн)

Хүүхдэд чиглэсэн, илүү уян. Гэхдээ одоогийнхоос 3–5 дахин хатуу spring ашиглана.

| Token | Утга |
|---|---|
| Push / tab | Push системийн. Tab нь fade-through 150ms (StandardDecelerate) |
| Sheet | Системийн |
| Screen entering | Зөвхөн эхний ачаалал: 1 блок (header) 200ms. Stagger ≤ 3 мөр × 30ms |
| `spring.spatial` | ζ 0.8 / k 380 / m 1 (`damping 31`, ~300ms) |
| `spring.spatialFast` | ζ 0.6 / k 800 / m 1 (`damping 34`, ~9% overshoot) |
| `spring.effects` | ζ 1 / k 1600 / m 1 |
| Check-off | Scale 1.08 overshoot, `spatialFast`; burst + XP chip нисэх 450ms |
| Progress | 450ms `spring.spatial` |
| Number | 500ms roll |
| Celebration | T2-оос эхлээд бүтэн дэлгэц (≤ 1.5s, tap-аар алгасна), жижиг confetti (≤ 24 ширхэг, нэг удаа) |
| Haptic | B + streak milestone-д `impact.medium` |

- **Давуу тал:** хүүхдэд хамгийн сонирхолтой, gamification тод.
- **Сул тал:** эзэмшигчийн шүүмжлэлтэй дахин зөрчилдөх эрсдэл өндөр. Хуучин төхөөрөмж дээр (Android mid-range) JS/UI thread-ийн ачаалал нэмэгдэнэ.

### Харьцуулалт

| | A Quiet | **B Crisp & Warm** | C Expressive |
|---|---|---|---|
| Мэдрэгдэх хурд | ★★★★★ | ★★★★★ | ★★★☆☆ |
| "Native" байдал | ★★★★★ | ★★★★☆ | ★★★☆☆ |
| Хүүхдийн урам | ★★☆☆☆ | ★★★★☆ | ★★★★★ |
| Эзэмшигчийн санал | ✅ | ✅ | ⚠️ |
| Хэрэгжүүлэх ажил | Бага (устгах нь голлох) | Дунд | Дунд-их |
| Шинэ dependency | Үгүй | Үгүй | Үгүй (confetti-г Reanimated-ээр) |

---

## 5. Хэрэгжүүлэх дараалал (B сонгогдвол, FH-Manager-т санал)

Код өөрчлөөгүй. Эзэмшигч баталсны дараа хийнэ. Файлын эзэмшлийг AGENTS.md-ын дагуу хуваав.

1. **FH-Mobile:**
   - `theme` `motion` токеныг §4-B-ээр шинэчилнэ (DESIGN_SYSTEM §4, §7).
   - Tab: `animation: 'none'`, tab-ын haptic-ийг устгана.
   - Stack: `slide_from_right` → `default`.
   - Бүх дэлгэцээс `FadeInDown` stagger-ийг хасна.
   - `ProgressBar` 350ms, `AnimatedNumber` 400ms + `useReduceMotion()`.
   - `Skeleton` static.
2. **FH-AI-Game:**
   - `CompleteButton` (`spring.check`, ≤ 300ms).
   - `CelebrationHost`: T1/T2/T3, `withRepeat(-1)`-ийг хасах, modal → sheet/inline.
   - `AnimatedPet` spring-үүдэд `mass: 1` + ζ ≥ 0.6.
3. **FH-UI-Feasibility:** Expo Go дээр `formSheet` detents, Android `default` animation / predictive back, `LinearTransition.springify()` performance.
4. **FH-QA-Reviewer:** Reduce Motion (систем + апп) регресс, tap-to-dismiss, давхардсан celebration нэгтгэх.

---

## 6. Нээлттэй асуулт / зөрчил

1. DESIGN_SYSTEM §4-ийн `motion` (`tab 220 · modal 200 · press 120 · stateChange 250`) нь "UX spec-ээс" авсан гэж бичигдсэн. Чиглэл B-г баталбал spec/DESIGN_SYSTEM-ийг шинэчлэх шаардлагатай. Энэ нь эзэмшигчийн шийдвэр.
2. PET_SYSTEM spec-ийн "Accessory unlock → Reveal animation" (PET_SYSTEM §10.6) нь B-ийн T2 (inline, modal-гүй) хэлбэрээр хэрэгжинэ гэж санал болгож байна. FH-AI-Game баталгаажуулна.
3. Апп тус бүрийн ms-ийг хэмжээгүй (§3, тэмдэг (б)). Хэрэгтэй бол §7-ийн аргаар хэмжинэ.

## 7. Төхөөрөмж дээр шалгах checklist (FH-Designer / эзэмшигч)

- iPhone: Settings → Accessibility → Motion → Reduce Motion асаах/унтраах. 60fps screen recording хийгээд кадр тоолно (1 кадр = 16.7ms).
- Харьцуулах: Things 3 checkbox, Apple Fitness цагираг хаагдах, Streaks удаан дарах, Finch pet хариу үйлдэл, Duolingo lesson complete.
- Манай апп: Home нээгдэх (контент бүрэн харагдах хугацаа), check-off (савлалт дуусах хугацаа), level-up (хаагдах хүртэлх хугацаа).

---

## Эх сурвалж

- Apple HIG — Motion: <https://developer.apple.com/design/human-interface-guidelines/motion>
- Apple HIG — Playing haptics: <https://developer.apple.com/design/human-interface-guidelines/playing-haptics>
- SwiftUI `Animation.default`: <https://developer.apple.com/documentation/swiftui/animation/default>; `snappy` / `smooth`: <https://developer.apple.com/documentation/swiftui/animation/snappy>, <https://developer.apple.com/documentation/swiftui/animation/smooth>
- WWDC23 "Animate with springs": <https://developer.apple.com/videos/play/wwdc2023/10158/>
- Material 3 tokens (androidx, VERSION 41.1.19):
  - [MotionTokens.kt](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionTokens.kt)
  - [StandardMotionTokens.kt](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt)
  - [ExpressiveMotionTokens.kt](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt)
- Compose `MotionScheme`: <https://developer.android.com/reference/kotlin/androidx/compose/material3/MotionScheme>
- Reanimated `withSpring`: <https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring>; суусан эх код `mobile/node_modules/react-native-reanimated/src/animation/spring/{spring,springConfigs,springUtils}.ts` (4.7.1)
- Things 3 checkbox задаргаа (албан бус): <https://blakecrosley.com/blog/design-study-things>
- Streaks hold-to-complete: <https://www.stuff.tv/?p=349585>, <https://apps.apple.com/us/app/streaks/id963034692>
- Duolingo × Rive reward animation: <https://rive.app/blog/creative-technologists-duolingo-s-solution-to-the-designer-to-developer-handoff>
- Linear mobile: <https://linear.app/download-mobile>, <https://linear.app/blog/linear-liquid-glass>
- Streak UX: <https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/>
