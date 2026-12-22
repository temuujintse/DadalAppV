# Pet систем — Family Habit

> Эзэмшигч: **FH-AI-Game**. Огноо: 2026-12-10. Spec: `family_habit_spec.tex` 6-р бүлэг "Pet систем", §3.5. Шийдвэрүүд: `docs/ARCHITECTURE.md` §3 (Pet XP, Pet care, Аз жаргал, Чимэглэл, Pet animation), §7.4, §7.10.
> Энэ баримт нь **одоогийн код**-ыг тайлбарлана: `backend/src/pets`, `backend/src/ai/pet`, `mobile/src/features/pets`, `mobile/app/pet.tsx`.

## 1. Зарчим

- Pet нь урам өгөх **сэтгэл хөдлөлийн хамтрагч**; **шийтгэлгүй** (spec §3.5): аз жаргал аажим буурч, 25-аас доош унахгүй; XP, level, чимэглэл хэзээ ч хасагдахгүй (undo-гоор буцаасан Pet XP-ээс бусад).
- Хэрэглэгч бүр **нэг pet** (`UserPet.userId UNIQUE`), анх хандахад автоматаар үүснэ (`PetsService.ensurePet`).
- XP-ийг зөвхөн сервер тооцно, XP ledger-ээр (PET wallet) — `docs/GAMIFICATION.md` §2.
- Animation state machine нь renderer-ээс тусдаа; business код зөвхөн event илгээнэ.

## 2. Өгөгдлийн модель (`backend/prisma/schema.prisma`)

| Model | Гол талбар |
|---|---|
| `UserPet` | `userId` UNIQUE, `name` (default `"Бамбаа"`, ≤30), `species` (default `FOX`), `level` (default 1), `lifetimeXP`, `happiness` (0–100, default **80**), `happinessUpdatedAt`, `lastCaredAt` |
| `PetCareAction` | `petId`, `userId`, `type` (`PET`/`FEED`/`PLAY`/`BATH`), `localDate`, `xpAwarded`, `happinessDelta`, `idempotencyKey`; `@@unique([userId, idempotencyKey])` |
| `PetAccessory` | каталог: `key` UNIQUE, `name`, `slot` (`HEAD`/`FACE`/`NECK`/`BODY`/`BACKGROUND`), `rarity` (`COMMON`/`RARE`/`EPIC`/`LEGENDARY`), `unlockType` (`DEFAULT`/`PET_LEVEL`/`USER_LEVEL`/`ACHIEVEMENT`), `unlockValue`, `achievementId`, `assetKey`, `sortOrder`, `isActive` |
| `UserPetAccessory` | `petId`, `accessoryId`, `equippedSlot`, `unlockedAt`, `equippedAt`; `@@unique([petId, accessoryId])` (нэг удаа эзэмшинэ), `@@unique([petId, equippedSlot])` (slot бүрт нэг) |
| `AIPetInteraction` | AI/template мессежийн түүх ба өдрийн кэш (`docs/AI_SYSTEM.md` §7.3) |
| `XPTransaction` (`walletType = PET`) | Pet XP ledger |

Species (`backend/src/pets/pet-rules.ts` `PET_SPECIES`): `FOX`, `SNOW_FOX`, `NIGHT_FOX` (бүгд үнэг, өнгөөр ялгаатай — `mobile/src/features/pets/animation/art.tsx` `PALETTES`).

## 3. Pet XP ба level

- **Дадал биелэхэд**: `PetsService.awardForCompletion` — completion transaction дотор, Pet XP = дадлын difficulty-ийн XP (EASY 10 / MEDIUM 20 / HARD 30, `HABIT_XP`), idempotency `completion:<id>:PET`, аз жаргал **+5** (`COMPLETION_HAPPINESS`).
- **Арчилгаа** (§4): 5–15 Pet XP, idempotency `care:<actionId>`.
- **Level**: хэрэглэгчийн level-тэй ижил томьёо, Pet lifetime XP-ээс (`levelFromXp`, `XP_next = 100 + 50 × (L − 1)`). `XpLedgerService.postPet` нь `UserPet` мөрийг `FOR UPDATE` түгжинэ.
- **Undo**: Pet XP-г REVERSAL мөрөөр буцаана (`completion:<id>:PET:reversal`); аз жаргал болон нээгдсэн чимэглэл **үлдэнэ** (`CompletionsService.reverseXp`).
- Pet XP-г зарцуулах боломжгүй.

## 4. Арчилгаа (care)

`POST /pet/me/care { type, idempotencyKey }` (`PetsService.care`). Дүрэм (`CARE_RULES`):

| Төрөл | Монгол (mobile) | Pet XP | Аз жаргал | Cooldown |
|---|---|---|---|---|
| `PET` | Илбэх | 5 | +8 | 30 мин |
| `FEED` | Хооллох | 10 | +15 | 4 цаг |
| `PLAY` | Тоглох | 15 | +20 | 3 цаг |
| `BATH` | Угаах | 10 | +12 | 12 цаг |

Урсгал (нэг transaction):
1. Ижил `idempotencyKey` → хадгалсан үр дүн (`replayed: true`), дахин XP өгөхгүй.
2. `SELECT … FROM "UserPet" … FOR UPDATE` — давхар товшилтыг дараалуулна.
3. Тухайн төрлийн сүүлийн үйлдлээс cooldown → 429 `CARE_COOLDOWN` (`details.availableAt`).
4. `PetCareAction` insert → Pet XP (ledger `PET_CARE`) → аз жаргал шинэчилнэ, `lastCaredAt`.
5. Achievement үнэлгээ → чимэглэлийн нээлт (`syncUnlocks`) → quest дахин тоолох (`QuestsService.refreshForUser`; `PET_CARE` quest).
6. Зэрэг ижил key → P2002 → хадгалсныг буцаана.

Mobile (`mobile/src/features/pets/api.ts` `useCare`): товшмогц pet хариу үйлдэл үзүүлнэ (`emitPetEvent`), офлайн үед outbox-д `PET_CARE` үйлдэл болгон хадгална (төрөл тус бүр нэг л хүлээгдэнэ), XP нь сервер баталгаажуулсны дараа.

## 5. Аз жаргал ба сэтгэл санаа (mood)

`backend/src/pets/pet-rules.ts`:
- Хадгалсан утга нь `happinessUpdatedAt` үеийн утга. **Уншихдаа** (`effectiveHappiness`) цагт **1.5** оноогоор буурна, гэхдээ **25 (`HAPPINESS_FLOOR`)-аас доош буулгахгүй** (хадгалсан утга аль хэдийн 25-аас бага бол түүнээс доош буулгахгүй). Дээд хязгаар 100.
- Нэмэх (`addHappiness`): эхлээд decay-тэй утгыг авч, дээр нь нэмж 0–100-д хавчина; бичихэд `happinessUpdatedAt = now`.
- Cron байхгүй — бүгд read-time тооцоо.
- **Mood** (`moodOf`): ≥70 → `HAPPY`, ≥40 → `CONTENT`, бусад → `LONELY`.
- Mobile текст (`pet-animation.ts` `moodText`): HAPPY "маш их баярлаж байна", CONTENT "тайван, сэтгэл хангалуун", LONELY "**чамайг санасан шүү.** Хамт тоглох уу?" (буруутгахгүй). Унтаж байвал "унтаж байна 💤".
- `app/pet.tsx`: mood `LONELY` бөгөөд унтах цаг биш бол нээгдэхэд `MISSED_YOU` event (түр зуурын `SAD` царай, шийтгэл биш).

## 6. 9 animation state (эзэмшигчийн шийдвэр — ARCHITECTURE §7.4)

`mobile/src/features/pets/animation/pet-animation.ts` — Zustand store, renderer-ээс хамааралгүй (Rive руу шилжихэд ижил 9 state input).

| State | Төрөл | Үргэлжлэх (мс) | Priority | Царай (`art.tsx` `expressionFor`) |
|---|---|---|---|---|
| `IDLE` | суурь | — | 0 | нүд нээлттэй, инээмсэглэл |
| `SLEEPING` | суурь (21:00–07:00) | — | 0 | нүд аньсан, жижиг ам |
| `SAD` | түр | 1800 | 1 | гунигтай нүд, муруй ам |
| `HAPPY` | түр | 900 | 2 | баяртай нүд, ам ангайсан, ичимхий |
| `CARE` | түр | 1550 | 2 | нүд аньсан, инээмсэглэл |
| `EATING` | түр | 1700 | 2 | баяртай нүд, зажилж буй ам |
| `UNLOCK` | түр | 1200 | 3 | нүд нээлттэй, ам ангайсан |
| `CELEBRATE` | түр | 1800 | 3 | баяртай нүд, ам ангайсан |
| `LEVEL_UP` | түр | 1800 | 4 | баяртай нүд, ам ангайсан |

- **Motion (Direction B "Crisp & Warm", 2026-12-22; `docs/research/MOTION_RESEARCH.md` §4)**: үргэлжлэх хугацаа өмнөхөөсөө ~30% богино (HAPPY ≤ 900ms = T1, UNLOCK ≤ 1.2s = T2). Pet-ийн spring бүр `motion.spring.pet` (`damping 27, stiffness 500, mass 1`, ~300ms, ~10% overshoot; `mobile/src/theme/motion.ts`). Түр state-ийн хөдөлгөөн бүхэлдээ өөрийн хугацаанд багтаж зогсдог (хязгаартай давталт) — мөнхийн loop зөвхөн суурь state-д (IDLE амьсгал, SLEEPING). HAPPY = 1 үсрэлт, CELEBRATE = 2 үсрэлт (биеэ эргүүлэхгүй), LEVEL_UP = нэг том үсрэлт + glow + scale 1.06 (**360° эргэлтийг хассан**), UNLOCK = scale/чихний spring. Particle (`PetParticles`) нэг л удаа (700ms) хөөрнө; зөвхөн SLEEPING 💤 давтагдана.
- `AnimatedPet` `paused` prop: таб/дэлгэц focus алдсан үед (`useIsFocused`, `PetCard`, `app/(tabs)/pet.tsx`) loop зогсож still pose харуулна — tabs unmount хийдэггүй тул battery/low-end Android-д.
- Нэг л transient timer амьдарна; илүү өндөр priority-тэй state тоглож байхад бага priority-тэй event-ийг үл тооно.
- Суурь state: `isSleepTime()` — **төхөөрөмжийн local цаг** 21:00–07:00 → `SLEEPING`, бусад → `IDLE`.
- Reduced Motion (систем эсвэл аппын тохиргоо): хөдөлгөөнгүй; state бүр өөрийн царай + биеийн байрлалтай (`art.tsx` `poseFor`: чих унжих, толгой бөхийх, сүүл, glow) still кадр харуулна (`AnimatedPet`).
- Дүрслэл (UI_UX_RULES §0 C3, 2026-12-10): `react-native-svg` + Reanimated, "3D clay" хэв маяг — chibi харьцаа, гэрэл зүүн дээрээс 45°, radial gradient-ээр эзэлхүүн, баруун доод ирмэгт дотоод rim light (stroke биш fill, силуэтээс гадагш гарахгүй), contact shadow (light/dark `SCENE`), чимэглэлүүд нийтлэг `clay` gradient-ээр ижил гэрэлтэй. Давхарга бүр статик `<Svg>`, хөдөлгөөн нь зөвхөн UI thread дээрх transform/opacity.

**Domain event → state** (`EVENT_TO_STATE`):

| Event | State | Хаанаас |
|---|---|---|
| `HABIT_COMPLETED` | HAPPY | `celebrateCompletion` (`mobile/src/store/celebration.store.ts`) |
| `USER_LEVEL_UP` | CELEBRATE | `PetMessageBubble` (AI `CELEBRATE`) |
| `PET_LEVEL_UP` | LEVEL_UP | `PetMessageBubble` (AI `LEVEL_UP`) |
| `ACHIEVEMENT_UNLOCKED` | CELEBRATE | — (type-д тодорхойлсон) |
| `ACCESSORY_UNLOCKED` | UNLOCK | — (type-д тодорхойлсон) |
| `ACCESSORY_EQUIPPED` | HAPPY | `useToggleAccessory` |
| `CARE_PET` / `CARE_BATH` | CARE | `useCare`; `PetMessageBubble` (AI `CARE`) |
| `CARE_FEED` | EATING | `useCare` |
| `CARE_PLAY` | HAPPY | `useCare` |
| `TAPPED` | HAPPY | pet дээр дарах, `useUpdatePet` |
| `QUEST_COMPLETED` | CELEBRATE | `mobile/src/features/quests/api.ts` |
| `MISSED_YOU` | SAD | `app/pet.tsx` (LONELY үед) |

### AI state-ийн зураглал
Backend `backend/src/ai/pet/pet-rules.ts`:
- AI-ийн animation vocabulary: `IDLE, HAPPY, EXCITED, CARING, SLEEPING, CELEBRATE, LEVEL_UP`.
- `toAppAnimation`: **`EXCITED → CELEBRATE`, `CARING → CARE`**, бусад нь ижил. API-ийн `animation` нь `IDLE | HAPPY | CARE | SLEEPING | CELEBRATE | LEVEL_UP`.
- AI нь `SAD`, `EATING`, `UNLOCK`-ийг сонгох боломжгүй (шийтгэлгүй зарчим).

Mobile `mobile/src/features/ai/components/PetMessageBubble.tsx` `PLAY`: `CELEBRATE → USER_LEVEL_UP`, `LEVEL_UP → PET_LEVEL_UP`, `CARE → CARE_PET`, `HAPPY → HABIT_COMPLETED` (мессеж бүрт нэг удаа); `IDLE`/`SLEEPING` юу ч тоглуулахгүй.

AI мессеж, event сонголт, template, өдрийн кэш: `docs/AI_SYSTEM.md` §7.3.

## 7. Чимэглэл (accessories)

- Нээлтийн нөхцөл (`PetsService.unlockProgress`): `DEFAULT` → үргэлж; `PET_LEVEL` → pet level ≥ `unlockValue`; `USER_LEVEL` → хэрэглэгчийн level (lifetime XP-ээс) ≥ `unlockValue`; `ACHIEVEMENT` → тухайн achievement нээгдсэн. `progress` 0–1.
- `syncUnlocks` нь нөхцөл хангасан бүхнийг нээнэ, **хэзээ ч хасахгүй**. Дуудагддаг газар: `GET /pet/me`, `GET /pet/me/accessories`, completion transaction, care transaction.
- Equip: slot-ийн өмнөх чимэглэлийг тайлж шинийг өмсгөнө (нэг transaction). Түгжээтэй → `ACCESSORY_LOCKED`; байхгүй/идэвхгүй → 404 `ACCESSORY_NOT_FOUND`.
- Каталог (`backend/src/database/reference-data.ts`, idempotent upsert; `SEED_ON_BOOT=true` үед API асахад):

| key | Нэр | Slot | Rarity | Нөхцөл |
|---|---|---|---|---|
| `red_scarf` | Улаан ороолт | NECK | COMMON | DEFAULT |
| `party_hat` | Баярын малгай | HEAD | COMMON | Pet level 2 |
| `sunglasses` | Нарны шил | FACE | RARE | Pet level 4 |
| `deel` | Бяцхан дээл | BODY | EPIC | Pet level 6 |
| `steppe_bg` | Тал нутаг | BACKGROUND | RARE | User level 3 |
| `flame_badge` | Галын тэмдэг | NECK | EPIC | Achievement `streak_7` |
| `golden_crown` | Алтан титэм | HEAD | LEGENDARY | Achievement `streak_30` |

## 8. Endpoints (`/api/v1`)

| Method | Route | Тайлбар |
|---|---|---|
| GET | `/pet/me` | Pet (анх хандахад үүснэ): level, XP, `happiness`, `mood`, `care[]` (xp, happiness, cooldown, `availableAt`), `equipped[]`, чимэглэлийн тоо |
| PATCH | `/pet/me` | `{ name? (≤30), species? }` |
| POST | `/pet/me/care` | `{ type, idempotencyKey }` → `CareResultDto` (petXP, happinessDelta, replayed, leveledUp, pet, accessoriesUnlocked, questsCompleted, achievementsUnlocked) |
| GET | `/pet/me/accessories` | Каталог + нээгдсэн эсэх, progress, requirement текст |
| POST | `/pet/me/accessories/:id/equip` · `/unequip` | Өмсгөх / тайлах |
| GET | `/pet/me/history` | Pet XP түүх (pagination, шинэ нь эхэнд) |
| POST | `/ai/pet/interact` | Pet-ийн яриа (`docs/AI_SYSTEM.md`) |

## 9. Mobile

- `mobile/src/features/pets/animation/pet-animation.ts` — state machine, `emitPetEvent`, `isSleepTime`, `moodText`.
- `mobile/src/features/pets/animation/art.tsx` — SVG давхаргууд (сүүл, бие, толгой, нүд, ам, дэвсгэр), `PALETTES`, `expressionFor`, чимэглэлийг `assetKey`-ээр зурна.
- `mobile/src/features/pets/components/AnimatedPet.tsx` — **react-native-svg + Reanimated** renderer (Rive биш — Expo Go-д ажиллах; ARCHITECTURE §3, §7.10). Props: `species`, `state`, `accessories`, size, `paused`.
- `PetParticles.tsx` — state-д тохирсон emoji particle (screen reader-ээс нуусан). `PetCard.tsx` — Home карт (idle loop, completion-д хариу үйлдэл, Pet дэлгэц рүү). `PetNameSheet.tsx` — нэр ба species сонгох.
- `mobile/app/pet.tsx` — Pet дэлгэц: animated pet + `PetMessageBubble`, care товчнууд (cooldown), чимэглэл, түүх.
- `CelebrationHost` — pet level-up = T3 sheet (pet `LEVEL_UP`), чимэглэл нээгдсэн = T2 inline карт (pet `UNLOCK`); модал байхгүй (`docs/GAMIFICATION.md` §10 "Celebration").
- Тест: `mobile/src/__tests__/pet.test.ts`; backend `backend/test/pets.e2e-spec.ts` (зэрэг 2 care → 1 амжилт).

## 10. Зөрчил / нээлттэй асуулт

1. **State-ийн тоо**: spec 6-р бүлэг `IDLE, HAPPY, LEVEL_UP, EATING/CARE, SLEEPING, UNLOCK` (6) гэж жагсаадаг; код 9 (`SAD`, `CELEBRATE` нэмж, `EATING` ба `CARE`-г салгасан). Эзэмшигч 9-ийг хадгалахаар шийдсэн (ARCHITECTURE §7.4) — spec шинэчлэгдээгүй.
2. **SLEEPING-ийн цаг**: spec "хэрэглэгчийн тохируулсан амралтын цаг" гэсэн; код тогтмол 21:00–07:00, тохиргоогүй, **төхөөрөмжийн** цагаар (`UserProfile.timezone` биш).
3. **UserPet default**: spec `name "Buddy"`, `species "DEFAULT"`, `happiness 100`, `totalXP`; код `"Бамбаа"`, `FOX`, `80`, `lifetimeXP`.
4. **Чимэглэлийн нөхцөл**: spec "level, Pet XP эсвэл achievement" гэсэн; кодод `PET_XP` төрөл байхгүй, харин `DEFAULT` ба `USER_LEVEL` бий.
5. **Animation renderer**: spec Rive-ийг зөвлөдөг; код SVG + Reanimated (ARCHITECTURE §3/§7.10-д шийдсэн, Rive руу шилжих зам тодорхойлсон).
6. **Ашиглагдаагүй event**: `ACHIEVEMENT_UNLOCKED`, `ACCESSORY_UNLOCKED` (`UNLOCK` state) нь type-д бий ч кодонд хаана ч `emitPetEvent`-ээр дуудагддаггүй — spec-ийн "Accessory unlock → Reveal animation" pet дээр тоглогдохгүй (зөвхөн `CelebrationHost`-ийн T2 картанд `UNLOCK`). Баталгаажуулах.
7. **Аз жаргалын тоо** (decay 1.5/цаг, floor 25, completion +5, care +8…+20, mood босго 70/40) нь кодын default — spec тоо заагаагүй. ARCHITECTURE §3 нь 1.5 ба 25-ыг баримтжуулсан; бусад нь баталгаажаагүй.
8. Spec "Pet XP, level, accessory хуримтлагдаж хадгалагдана" гэсэн ч undo нь Pet XP-г буцаадаг (ARCHITECTURE §3 "Pet XP" мөрөнд тусгагдсан; §7.3-ын undo дүрэм эзэмшигч баталгаажуулаагүй).
