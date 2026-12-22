# Family Habit — Нууцлалын бодлого / Privacy Policy

> **Төлөв:** НООРОГ (FH-Manager, 2026-12-17). Хуульчийн хяналт болон эзэмшигчийн шийдвэр хүлээж байна — файлын төгсгөлийн "Нээлттэй асуудал" хэсгийг үзнэ үү. Нийтлэхээс өмнө `[OPERATOR_NAME]`, `[CONTACT_EMAIL]` орлуулагчийг бөглөнө.
> Эх сурвалж: `backend/prisma/schema.prisma`, `backend/src/{auth,users,notifications,mail,ai,families,invites}`, `mobile/src/{services/offline,services/storage,features/notifications,features/profile}`, `render.yaml`, `docs/AI_SYSTEM.md`, `docs/SECURITY.md`. Бүртгэл устгах хэсэг нь Sprint 0-ийн гэрээнд (`DELETE /api/v1/users/me`) үндэслэсэн бөгөөд хэрэгжүүлэлт хийгдэж байна.
> Нийтийн хувилбар: `backend/static/privacy.html` → https://family-habit-api.onrender.com/privacy (агуулга ижил байх ёстой; нэгийг засвал нөгөөг нь засна).

---

# Монгол хэл

**Хүчин төгөлдөр болсон огноо:** 2026 оны 12 дугаар сарын 17

Энэхүү бодлого нь Family Habit гар утасны апп болон түүний сервер ("Үйлчилгээ")-ээс ямар мэдээлэл цуглуулж, хэрхэн ашиглаж, хэнд дамжуулж, хэр удаан хадгалж, хэрхэн устгадгийг тайлбарлана. Үйлчилгээг **[OPERATOR_NAME]** ("бид") ажиллуулдаг.

## 1. Бидний цуглуулдаг мэдээлэл

### 1.1 Бүртгэлийн мэдээлэл
- **Имэйл хаяг** — нэвтрэх болон нууц үг сэргээхэд ашиглана (жижиг үсгээр хадгална).
- **Нууц үг** — зөвхөн Argon2id аргаар hash хийсэн хэлбэрээр хадгална; бид таны нууц үгийг мэдэхгүй.
- **Харагдах нэр** (50 хүртэл тэмдэгт) ба **урьдчилан бэлдсэн аватар** (жишээ нь "fox").
- **Профайл зураг** (заавал биш) — та камер эсвэл зургийн сангаас сонгоход утсан дээр тань 64 KB-аас бага JPEG болгон жижигрүүлж, дахин кодлоод манай өгөгдлийн санд хадгална.
- **Цагийн бүс** (жишээ нь Asia/Ulaanbaatar) ба **хэл** — өдрийн дадал, streak-ийг таны орон нутгийн өдрөөр тооцоолоход.
- **Мэдэгдлийн тохиргоо**, onboarding дууссан огноо, сүүлд нэвтэрсэн хугацаа.

Бид **нас, төрсөн огноо, хүйс, утасны дугаар, хаяг, байршил (GPS) цуглуулдаггүй**.

### 1.2 Гэр бүл
- Гэр бүлийн нэр, аватар, цагийн бүс, гишүүнчлэл ба **үүрэг** (OWNER — эзэмшигч, PARENT — эцэг эх, MEMBER — гишүүн, CHILD — хүүхэд).
- Урилгын код (кодыг өөрийг нь биш, зөвхөн hash-ийг хадгална), урилга үүсгэсэн хүн, хугацаа.

### 1.3 Дадал ба тоглоомын өгөгдөл
- Дадлын нэр, тайлбар, хуваарь, сануулгын цаг, хэцүү байдал, оноолт.
- Биелэлтийн түүх (огноо, сонголтоор 280 хүртэл тэмдэгтийн тэмдэглэл, онлайн эсвэл офлайн-аар илгээсэн эсэх).
- Streak, XP-ийн бүртгэл (зөвхөн нэмэгддэг ledger), түвшин, амжилт, quest-ийн явц.
- Шагналын хүсэлт ба шийдвэр (сонголтоор тэмдэглэлтэй).
- Тэжээвэр амьтны (pet) нэр, төрөл, түвшин, сэтгэл санаа, асаргааны үйлдэл, гоёл чимэглэл.

### 1.4 Төхөөрөмж ба аюулгүй байдлын мэдээлэл
- **Нэвтрэлтийн session** — төхөөрөмж бүрд нэг: refresh token-ий hash, апп/төхөөрөмжийн `User-Agent` мөр, хугацаа.
- **Push мэдэгдлийн token** (Expo push token) ба платформ (iOS/Android) — та мэдэгдэл зөвшөөрсөн үед.
- **IP хаяг** — бүртгүүлэх үед аюулгүй байдлын аудитын бүртгэлд хадгалагдана; мөн хүсэлтийн хурдыг хязгаарлахад (rate limiting) түр ашиглагдана.
- **Аудитын бүртгэл** — аккаунт, гэр бүл, шагнал, урилга зэрэгт хийсэн чухал үйлдлийн бүртгэл (хэн, юу, хэзээ).
- **Офлайн синкийн бүртгэл** — офлайн үед хийсэн үйлдлүүдийг давхардуулахгүй боловсруулахын тулд серверт хадгална.
- **Апп доторх мэдэгдэл** — гарчиг, текст, уншсан эсэх.

### 1.5 AI туслахтай холбоотой мэдээлэл
- AI тохиргоо: AI асаалттай эсэх, зорилго (500 хүртэл тэмдэгт), өдөрт зарцуулах минут, хүссэн хэцүү байдал.
- AI Coach-той хийсэн чат (таны болон AI-ийн мессеж), AI-ийн санал болгосон дадал ба таны татгалзсан шалтгаан, өдрийн төлөвлөгөө, долоо хоног/сарын тайлбар (insight), pet-ийн AI мессеж.
- AI ашиглалтын бүртгэл: зөвхөн feature, model, token-ий тоо, хугацаа, төлөв — **prompt, хариу, хувийн мэдээлэл хадгалахгүй**.

### 1.6 Бид ашигладаггүй зүйл
- **Analytics, зар сурталчилгаа, crash-reporting SDK ашигладаггүй.** Апп нь гуравдагч этгээдийн tracking, зар сурталчилгааны ID (IDFA/AAID) ашигладаггүй бөгөөд таныг бусад апп, вэб сайтад хянадаггүй.
- Бид таны мэдээллийг **худалддаггүй**.

## 2. Мэдээллийг ашиглах зорилго
- Аккаунт үүсгэх, нэвтрүүлэх, нууц үг сэргээх.
- Дадал, биелэлт, streak, XP, түвшин, pet, quest, шагналыг тооцоолох, харуулах.
- Гэр бүлийн гишүүдийн хооронд хуваалцах (доорх 3-р хэсэг).
- Сануулга болон гэр бүлийн үйл явдлын мэдэгдэл илгээх.
- Офлайн үед хийсэн үйлдлийг синк хийх.
- Аюулгүй байдал: хууль бус нэвтрэлт, хэт олон хүсэлтээс хамгаалах, алдааг шалгах.
- Таны асаасан тохиолдолд AI туслахын санал, төлөвлөгөө, тайлбар гаргах.

## 3. Гэр бүлийн гишүүдэд юу харагдах вэ
Нэг гэр бүлийн гишүүд бие биеийнхээ харагдах нэр, аватар/профайл зураг, үүрэг, гэр бүлийн дадал ба тэдгээрийн биелэлт, XP/түвшин (гэр бүлийн leaderboard асаалттай үед), шагналын хүсэлтийг харж болно. **Хувийн (PERSONAL) дадал зөвхөн үүсгэсэн хүнд харагдана.** Профайл зураг зөвхөн та болон таны гэр бүлийн гишүүдэд харагдана. Өөр гэр бүлийн хүмүүс таны мэдээллийг харахгүй.

## 4. Хүүхдүүд
- Гэр бүлд **CHILD** үүрэгтэй гишүүн байж болно. Хүүхэд нь эцэг эх эсвэл эзэмшигчийн өгсөн урилгын кодоор гэр бүлд нэгдэнэ; үүргийг эцэг эх/эзэмшигч тогтооно.
- Хүүхдийн аккаунт бусад аккаунттай адил **имэйл хаяг, нууц үг, харагдах нэр**-ээр үүснэ. Бид **нас, төрсөн огноо цуглуулдаггүй** тул хэрэглэгчийн насыг мэдэхгүй.
- CHILD үүрэгт гэр бүлийг удирдах эрх байхгүй. Эцэг эх/эзэмшигч хүүхдийг гэр бүлээс хасах, үүргийг өөрчлөх, гэр бүлийн дадал ба шагналыг удирдах боломжтой.
- Хүүхдийн хувьд AI туслах нь энгийн, насанд тохирсон өнгө аяс ашиглаж, эрүүл мэндийн асуудлаар эцэг эх, багш, эмчтэй ярихыг зөвлөнө. Хүүхдийн нэр, имэйл AI руу илгээгдэхгүй.
- Хэрэв та хүүхдийн эцэг эх/асран хамгаалагч бөгөөд хүүхдийнхээ мэдээллийг үзэх, засах, устгуулахыг хүсвэл **[CONTACT_EMAIL]** хаягаар холбогдоно уу.
- Хүүхэд аккаунт үүсгэх, ашиглахдаа эцэг эх/асран хамгаалагчийнхаа зөвшөөрөл, хяналттай байх ёстой.

## 5. AI туслах (OpenAI)
Апп-д AI Coach, Smart Planner, pet-ийн мессеж, долоо хоног/сарын тайлбар гэсэн AI боломжууд байдаг. Эдгээр нь OpenAI-ийн API-аар ажилладаг бөгөөд **зөвхөн манай серверээс** дуудагдана (апп OpenAI-тай шууд холбогддоггүй).

**OpenAI руу илгээгддэг мэдээлэл** (тухайн боломжид хэрэгтэй хамгийн бага хэмжээ):
- Coach: таны зорилго, өдрийн минут, хүссэн хэцүү байдал, идэвхтэй дадлуудын нэр, хэцүү байдал, долоо хоногийн давтамж, сүүлийн 30 хоногийн биелэлтийн хувь, одоогийн streak, сүүлд татгалзсан саналын нэр, насанд хүрэгч/хүүхэд эсэх.
- Чат: таны бичсэн мессеж (1000 хүртэл тэмдэгт) ба тухайн ярианы сүүлийн 10 мессеж.
- Planner: огноо, цагийн хязгаар, өнөөдрийн дадлуудын нэр, хэцүү байдал, сануулгын цаг (дадлыг `h1, h2…` гэсэн түр тэмдэглэгээгээр).
- Pet: pet-ийн нэр, төрөл, түвшин, сэтгэл санаа, streak, өнөөдрийн биелэлтийн тоо.
- Тайлбар (insight): дадлын нэр болон серверийн тооцоолсон тоон үзүүлэлт.

**Илгээгддэггүй:** таны нэр, имэйл, гэр бүлийн нэр, профайл зураг, нэвтрэлтийн token, өгөгдлийн сангийн ID. Гэхдээ **таны өөрөө бичсэн текст** (чат, зорилго, дадлын нэр, pet-ийн нэр) бичсэн хэлбэрээрээ илгээгдэнэ — тиймээс тэнд хувийн мэдээлэл бүү бичээрэй.

**Хадгалалт:**
- OpenAI-д хүсэлтийг `store: false` тохиргоотой илгээдэг. OpenAI-ийн API бодлогоор API-аар ирсэн өгөгдлийг загвар сургахад ашигладаггүй ч, хүчирхийлэл илрүүлэх зорилгоор хязгаарлагдмал хугацаанд (ихэвчлэн 30 хүртэл хоног) хадгалж болно.
- Бид OpenAI руу илгээсэн бүтэн prompt-ыг лог, ашиглалтын бүртгэлд хадгалдаггүй.
- Харин таны **чатын мессеж, AI-ийн санал, төлөвлөгөө, тайлбар, pet мессеж** апп-д харуулахын тулд манай өгөгдлийн санд хадгалагдана. Сүүлийн мессежээс хойш 30 хоногоос дээш хугацаа өнгөрсөн чатын яриа таныг AI чатыг дараагийн удаа нээх үед автоматаар устгагдана. Тусдаа товлосон цэвэрлэгээ ажилладаггүй тул та AI чатыг нээхгүй бол хуучин яриа тэр хүртэл хадгалагдаж болно. Та дурын яриаг апп дотроос хүссэн үедээ устгаж болох бөгөөд аккаунтаа устгахад бүх чат шууд устгагдана.

**Хязгаар ба сонголт:**
- AI хүсэлт нэг хэрэглэгчид өдөрт хязгаартай (одоогоор 10).
- AI зөвхөн санал болгоно — таны XP, streak, дадлыг өөрөө өөрчлөхгүй; санал зөвхөн таныг зөвшөөрсөн үед хэрэгжинэ.
- Та AI туслахыг апп-ын **Профайл → "AI туслах"** унтраалгаар хүссэн үедээ **унтрааж**, дахин асааж болно (апп-д хандах боломжгүй бол [CONTACT_EMAIL]). Унтраасан үед таны хувьд AI хүсэлт огт хийгдэхгүй бөгөөд таны мэдээлэл OpenAI руу илгээгдэхгүй; AI-ийн хэсгүүд "AI унтраалттай" гэж харуулж, дахин асаах боломж санал болгоно; pet урьдчилан бэлдсэн мессеж ашиглана; апп-ын бусад хэсэг хэвийн ажиллана.
- AI-г унтраах нь өмнө хадгалагдсан чат, санал, төлөвлөгөөг устгахгүй — тэдгээрийг апп дотроос устгах эсвэл аккаунтаа устгах (11-р хэсэг) боломжтой.

## 6. Мэдэгдэл
- **Сануулга (local notification)** нь таны утсан дээр шууд товлогдоно (дадлын нэр, цаг ашиглана); манай серверээр дамждаггүй. Гарах (sign out) үед цуцлагдана.
- **Push мэдэгдэл** (жишээ нь гэр бүлийн гишүүн нэгдсэн, гэр бүлийн дадал биелсэн, шагналын хүсэлт/шийдвэр) нь манай серверээс **Expo Push Service**-ээр дамжин Apple (APNs) эсвэл Google (FCM) руу очно. Мэдэгдэлд гэр бүлийн гишүүний харагдах нэр, дадал/шагналын нэр орж болно.
- Та утасныхаа тохиргооноос мэдэгдлийг хэдийд ч унтрааж болно. Гарах үед тухайн төхөөрөмжийн push token серверээс устгагдана.

## 7. Таны утсан дээр хадгалагдах мэдээлэл
- **Нэвтрэлтийн token** — утасны аюулгүй хадгалалтад (iOS Keychain / Android Keystore, `expo-secure-store`).
- **Офлайн кэш (SQLite)** — интернэтгүй үед ажиллахын тулд серверийн сүүлийн хариу, синк хүлээж буй үйлдлүүд, синкийн алдаа. Мөр бүр хэрэглэгчээр тусгаарлагдсан тул нэг утсан дээрх хоёр аккаунт бие биеийн мэдээллийг харахгүй. Гарах үед кэш цэвэрлэгдэнэ (синк хийгдээгүй үйлдэл дахин нэвтрэхэд илгээгдэхээр үлдэнэ); аккаунт устгахад тухайн хэрэглэгчийн бүх локал өгөгдөл устгагдана.
- Камер, зургийн санд зөвхөн та профайл зураг сонгох үед, таны зөвшөөрлөөр хандана.

## 8. Мэдээлэл дамжуулах үйлчилгээ үзүүлэгчид
Бид мэдээллийг зөвхөн Үйлчилгээг ажиллуулахад шаардлагатай дараах үйлчилгээ үзүүлэгчдэд дамжуулна:

| Үйлчилгээ үзүүлэгч | Зорилго | Дамжих мэдээлэл | Байршил |
|---|---|---|---|
| Render | Сервер ба PostgreSQL өгөгдлийн сан | Үйлчилгээний бүх өгөгдөл | Сингапур |
| OpenAI | AI туслах (асаалттай үед) | 5-р хэсэгт заасан | АНУ |
| Resend | Нууц үг сэргээх имэйл | Имэйл хаяг, нэг удаагийн код | АНУ |
| Expo (650 Industries) | Push мэдэгдэл дамжуулах; апп-ын шинэчлэл (EAS Update) | Push token, мэдэгдлийн гарчиг/текст; шинэчлэл шалгахад төхөөрөмжийн платформ, апп-ын хувилбар, IP | АНУ |
| Apple / Google | Push мэдэгдэл хүргэх, апп түгээх | Мэдэгдлийн агуулга, төхөөрөмжийн push token | АНУ |

Хуулиар шаардсан, эсвэл хэрэглэгчид болон Үйлчилгээний аюулгүй байдлыг хамгаалах шаардлагатай тохиолдолд л бусад этгээдэд мэдээлэл өгч болно.

**Олон улсын дамжуулалт:** Таны мэдээлэл Монгол Улсаас гадна (Сингапур, АНУ) хадгалагдаж, боловсруулагдана.

## 9. Имэйл
Бид одоогоор зөвхөн **нууц үг сэргээх** имэйл (15 минут хүчинтэй 6 оронтой код) илгээдэг. Кодыг өөрийг нь биш, зөвхөн HMAC-ийг хадгалах бөгөөд 5 буруу оролдлогын дараа хүчингүй болно. Зар сурталчилгааны имэйл илгээдэггүй.

## 10. Хадгалах хугацаа
- **Аккаунтын мэдээлэл** — аккаунт идэвхтэй байх хугацаанд.
- **Нэвтрэлтийн session** — refresh token 30 хоног хүчинтэй; гарах, нууц үг сэргээх, аккаунт устгахад хүчингүй болно.
- **Нууц үг сэргээх код** — 15 минут хүчинтэй.
- **AI чат** — сүүлийн мессежээс хойш 30 хоног өнгөрсөн яриа таныг AI чатыг дараа нээх үед устгагдана; аккаунт устгахад шууд устгагдана; та өмнө нь хүссэн үедээ устгаж болно.
- **AI ашиглалтын бүртгэл** (зөвхөн тоо) — квот болон зардлын хяналтад.
- **Биелэлтийн түүх, XP-ийн бүртгэл, аудитын бүртгэл** — гэр бүлийн статистик, XP-ийн тооцоо зөв байх, аюулгүй байдлын үүднээс аккаунт устгасны дараа ч **нэргүйжүүлсэн** хэлбэрээр хадгалагдана (11-р хэсэг).
- **Нөөц хуулбар ба серверийн лог** — хостинг үйлчилгээ үзүүлэгчийн хугацаагаар.

## 11. Аккаунт устгах
Та аккаунтаа **апп дотроос** (Профайл → «Бүртгэл устгах») нууц үгээ дахин оруулж устгаж болно. Апп-д хандах боломжгүй бол **[CONTACT_EMAIL]** хаягаар хүсэлт илгээнэ үү.

- Хэрэв та бусад гишүүнтэй гэр бүлийн **эзэмшигч (OWNER)** бол эхлээд эзэмшлийг өөр гишүүнд шилжүүлэх шаардлагатай.
- Хэрэв та гэр бүлдээ ганцаараа эзэмшигч бол гэр бүл устгагдана.

Устгах үед:
- Та гэр бүлээс гарч, хүлээгдэж буй шагналын хүсэлт цуцлагдана.
- Бүх төхөөрөмжийн нэвтрэлт хүчингүй болж, push token устгагдана.
- Профайл зураг, апп доторх мэдэгдэл, офлайн синкийн бүртгэл, нууц үг сэргээх код устгагдана.
- AI чат, мессеж болон AI-тай холбоотой хувийн мэдээлэл (тохиргоо, зорилго, санал, төлөвлөгөө, тайлбар, pet мессеж) устгагдана.
- Имэйл хаяг тань ашиглах боломжгүй утгаар солигдож, нэр "Устгагдсан хэрэглэгч" болж, аватар анхны төлөвт орж, нууц үг ашиглах боломжгүй болно.
- Таны үүсгэсэн **хувийн (PERSONAL) дадлууд** устгагдана. Түүхийн бүртгэл (биелэлт, XP) холбогдсоны улмаас шууд устгах боломжгүй дадал архивлагдаж, нэр нь «Устгагдсан дадал» болж, тайлбар ба сануулгын цаг устгагдана.
- Таны бичсэн **биелэлтийн тэмдэглэл** болон **шагналын хүсэлтийн тэмдэглэл** устгагдана. Эцэг эх/эзэмшигчийн бичсэн шагналын шийдвэрийн тэмдэглэл гэр бүлд үлдэнэ.
- Pet-ийн нэр анхны нэр рүү буцна.
- **Нэргүйжүүлж үлдээх зүйлс:** гэр бүлийн дадал (таны үүсгэсэн ч гэсэн), биелэлтийн мөр (огноо, тэмдэглэлгүй), XP-ийн бүртгэл гэр бүлийн статистик зөв байхын тулд үлдэх боловч зөвхөн "Устгагдсан хэрэглэгч" болсон аккаунттай холбогдоно.
- Утсан дээрх тань локал өгөгдөл устгагдана.

Устгасан аккаунтаар дахин нэвтрэх боломжгүй. Та хүсвэл ижил имэйлээр шинээр бүртгүүлж болно (хуучин өгөгдөл сэргэхгүй).

## 12. Аюулгүй байдал
- Бүх холболт HTTPS (TLS)-ээр шифрлэгдэнэ.
- Нууц үг Argon2id-оор hash хийгдэнэ; refresh token, урилгын код, нууц үг сэргээх код зөвхөн hash-аар хадгалагдана.
- Access token богино хугацаатай (15 минут), refresh token нэвтрэх бүрт солигдож, дахин ашиглалт илэрвэл session хаагдана.
- Гэр бүл бүрийн өгөгдөл тусгаарлагдсан; эрх нь үүргээр хязгаарлагдана.
- Нэвтрэх, нууц үг сэргээх, гэр бүлд нэгдэх, AI хүсэлтэд хурдны хязгаар тавьсан.
- Ямар ч систем 100% аюулгүй биш. Аюулгүй байдлын асуудал илрүүлбэл [CONTACT_EMAIL] хаягаар мэдэгдэнэ үү.

## 13. Таны эрх
Та дараах эрхтэй:
- **Харах, засах** — профайл, дадал, тохиргоогоо апп дотроос; бусад мэдээллийн хуулбарыг [CONTACT_EMAIL]-аар хүсэх.
- **Устгах** — 11-р хэсгийн дагуу.
- **AI-аас татгалзах** — 5-р хэсгийн дагуу.
- **Мэдэгдлээс татгалзах** — утасны тохиргооноос.
- Хүсэлтэд үндэслэлтэй хугацаанд хариу өгнө. Хүсэлт гаргагчийн хувийн байдлыг шалгахыг хүсэж болно.

## 14. Бодлогын өөрчлөлт
Бид энэ бодлогыг шинэчилж болно. Чухал өөрчлөлтийг апп дотор эсвэл энэ хуудсанд урьдчилан мэдэгдэж, дээрх огноог шинэчилнэ.

## 15. Холбоо барих
Нууцлалын асуулт, хүсэлтийг **[CONTACT_EMAIL]** хаягаар илгээнэ үү.
Үйлчилгээ үзүүлэгч: **[OPERATOR_NAME]**.

---

# English

**Effective date:** December 17, 2026

This policy explains what information the Family Habit mobile app and its server (the "Service") collect, how it is used, who it is shared with, how long it is kept and how it is deleted. The Service is operated by **[OPERATOR_NAME]** ("we").

## 1. Information we collect

### 1.1 Account information
- **Email address** — for sign-in and password reset (stored in lower case).
- **Password** — stored only as an Argon2id hash; we never know your password.
- **Display name** (up to 50 characters) and a **preset avatar** (e.g. "fox").
- **Profile photo** (optional) — when you choose one from the camera or photo library, it is resized and re-encoded on your phone into a JPEG under 64 KB and stored in our database.
- **Time zone** (e.g. Asia/Ulaanbaatar) and **language** — to count habits and streaks by your local day.
- **Notification settings**, onboarding completion date, last sign-in time.

We **do not collect age, date of birth, gender, phone number, postal address or location (GPS)**.

### 1.2 Family
- Family name, avatar, time zone, membership and **role** (OWNER, PARENT, MEMBER, CHILD).
- Invite codes (only a hash is stored, not the code itself), who created the invite, expiry.

### 1.3 Habit and game data
- Habit name, description, schedule, reminder time, difficulty, assignments.
- Completion history (date, optional note up to 280 characters, whether sent online or offline).
- Streaks, the XP ledger (append-only), level, achievements, quest progress.
- Reward requests and decisions (with optional notes).
- Pet name, species, level, mood, care actions and accessories.

### 1.4 Device and security information
- **Sign-in sessions** — one per device: a hash of the refresh token, the app/device `User-Agent` string, expiry.
- **Push notification token** (Expo push token) and platform (iOS/Android) — when you allow notifications.
- **IP address** — stored in the security audit log when you register; also used transiently for rate limiting.
- **Audit log** — a record of important actions on accounts, families, rewards and invites (who, what, when).
- **Offline sync records** — kept on the server so actions made offline are processed once and only once.
- **In-app notifications** — title, text, read status.

### 1.5 AI assistant information
- AI settings: whether AI is on, your goals (up to 500 characters), minutes per day, preferred difficulty.
- Chats with the AI Coach (your messages and the AI's), habit suggestions and your reasons for rejecting them, day plans, weekly/monthly insights, pet AI messages.
- AI usage log: only the feature, model, token counts, latency and status — **no prompts, responses or personal information**.

### 1.6 What we do not use
- **We use no analytics, advertising or crash-reporting SDK.** The app uses no third-party tracking and no advertising identifier (IDFA/AAID), and does not track you across other apps or websites.
- We **do not sell** your information.

## 2. How we use information
- To create your account, sign you in and reset your password.
- To calculate and show habits, completions, streaks, XP, levels, pets, quests and rewards.
- To share within your family (section 3).
- To send reminders and family activity notifications.
- To sync actions made while offline.
- For security: protecting against unauthorized access and request abuse, and investigating errors.
- When you use it, to produce AI suggestions, plans and insights.

## 3. What your family can see
Members of the same family can see each other's display name, avatar/profile photo, role, family habits and their completions, XP/level (when the family leaderboard is on) and reward requests. **Personal habits are visible only to the person who created them.** Your profile photo is visible only to you and your family. People outside your family cannot see your information.

## 4. Children
- A family may include members with the **CHILD** role. A child joins a family with an invite code given by a parent or the owner; the parent/owner sets the role.
- A child account is created like any other account, with an **email address, password and display name**. We **do not collect age or date of birth**, so we do not know a user's age.
- The CHILD role cannot manage the family. Parents/owners can remove a child from the family, change the role and manage family habits and rewards.
- For children, the AI assistant uses simple, age-appropriate language and suggests talking to a parent, teacher or doctor about health matters. A child's name and email are never sent to the AI.
- If you are a parent or guardian and want to see, correct or delete your child's information, contact **[CONTACT_EMAIL]**.
- Children should create and use an account only with the permission and supervision of a parent or guardian.

## 5. AI assistant (OpenAI)
The app has AI features: the AI Coach, Smart Planner, pet messages and weekly/monthly insights. They run on the OpenAI API and are called **only from our server** (the app never talks to OpenAI directly).

**What is sent to OpenAI** (the minimum each feature needs):
- Coach: your goals, minutes per day, preferred difficulty, names, difficulty and weekly frequency of your active habits, your completion rate over the last 30 days, current streak, names of recently rejected suggestions, and whether you are an adult or a child.
- Chat: the message you write (up to 1,000 characters) and the last 10 messages of that conversation.
- Planner: the date, time window, names, difficulty and reminder times of today's habits (habits are labelled `h1, h2…`).
- Pet: pet name, species, level, mood, streak and today's completion counts.
- Insights: habit names and numbers calculated by our server.

**Not sent:** your name, email, family name, profile photo, sign-in tokens or database IDs. However, **text you write yourself** (chat, goals, habit names, pet name) is sent as written — please do not put personal information there.

**Retention:**
- Requests are sent to OpenAI with `store: false`. Under OpenAI's API policy, API data is not used to train models, but may be kept for a limited time (typically up to 30 days) for abuse monitoring.
- We do not store the full prompts sent to OpenAI in our logs or usage records.
- Your **chat messages, AI suggestions, plans, insights and pet messages** are stored in our database so the app can show them. A chat conversation whose last message is more than 30 days old is deleted automatically the next time you open the AI chat. There is no separate scheduled clean-up, so if you do not open the AI chat, old conversations may be kept until you do. You can delete any conversation in the app at any time, and all chats are deleted immediately when you delete your account.

**Limits and choices:**
- AI requests are limited per user per day (currently 10).
- The AI only suggests — it never changes your XP, streaks or habits by itself; a suggestion takes effect only when you accept it.
- You can **turn the AI assistant off**, and back on, at any time with the **Profile → "AI туслах" (AI assistant)** switch in the app (or via [CONTACT_EMAIL] if you cannot use the app). While it is off, no AI requests are made for you and none of your data is sent to OpenAI; AI features show an "AI is off" state with a way to turn it back on; the pet uses preset messages; and the rest of the app works normally.
- Turning AI off does not delete chats, suggestions or plans already stored — you can delete them in the app or by deleting your account (section 11).

## 6. Notifications
- **Reminders (local notifications)** are scheduled directly on your phone (using habit names and times) and do not pass through our server. They are cancelled when you sign out.
- **Push notifications** (e.g. a family member joined, a family habit was completed, a reward request or decision) go from our server through the **Expo Push Service** to Apple (APNs) or Google (FCM). They may include a family member's display name and a habit or reward name.
- You can turn notifications off at any time in your phone's settings. When you sign out, that device's push token is removed from our server.

## 7. Information stored on your phone
- **Sign-in tokens** — in the phone's secure storage (iOS Keychain / Android Keystore, via `expo-secure-store`).
- **Offline cache (SQLite)** — the latest server responses, actions waiting to sync and sync errors, so the app works without internet. Every row is separated by user, so two accounts on one phone never see each other's data. Signing out clears the cache (unsynced actions stay to be sent when you sign in again); deleting your account removes all of that user's local data.
- The camera and photo library are accessed only when you pick a profile photo, with your permission.

## 8. Service providers we share information with
We share information only with these providers, as needed to run the Service:

| Provider | Purpose | Information | Location |
|---|---|---|---|
| Render | Server and PostgreSQL database hosting | All Service data | Singapore |
| OpenAI | AI assistant (when on) | As described in section 5 | USA |
| Resend | Password reset email | Email address, one-time code | USA |
| Expo (650 Industries) | Push notification delivery; app updates (EAS Update) | Push token, notification title/text; for update checks, device platform, app version, IP | USA |
| Apple / Google | Push delivery, app distribution | Notification content, device push token | USA |

We disclose information to others only when required by law or when needed to protect users and the security of the Service.

**International transfers:** your information is stored and processed outside Mongolia (Singapore, USA).

## 9. Email
We currently send only **password reset** emails (a 6-digit code valid for 15 minutes). Only an HMAC of the code is stored, and it is invalidated after 5 wrong attempts. We do not send marketing email.

## 10. Retention
- **Account information** — while your account is active.
- **Sign-in sessions** — refresh tokens are valid for 30 days and are revoked on sign-out, password reset or account deletion.
- **Password reset codes** — valid for 15 minutes.
- **AI chats** — a conversation whose last message is more than 30 days old is deleted the next time you open the AI chat; all chats are deleted immediately on account deletion; you can delete them earlier at any time.
- **AI usage log** (counts only) — for quota and cost control.
- **Completion history, XP ledger and audit log** — kept in **anonymized** form after account deletion so family statistics, XP accounting and security records stay correct (section 11).
- **Backups and server logs** — for the hosting provider's retention period.

## 11. Deleting your account
You can delete your account **in the app** (Profile → “Бүртгэл устгах” (Delete account)) by re-entering your password. If you cannot access the app, send a request to **[CONTACT_EMAIL]**.

- If you are the **OWNER** of a family that has other members, you must first transfer ownership to another member.
- If you are the only member of your family, the family is deleted.

When you delete your account:
- You leave your family and your pending reward requests are cancelled.
- All sign-ins on all devices are revoked and push tokens are deleted.
- Your profile photo, in-app notifications, offline sync records and password reset codes are deleted.
- Your AI chats, messages and AI-related personal data (settings, goals, suggestions, plans, insights, pet messages) are deleted.
- Your email address is replaced with an unusable value, your name becomes "Устгагдсан хэрэглэгч" ("Deleted user"), your avatar is reset and your password can no longer be used.
- **Personal habits** you created are deleted. A habit that cannot be removed outright because history records (completions, XP) point to it is archived: its title is replaced with “Устгагдсан дадал” (“Deleted habit”) and its description and reminder time are removed.
- **Completion notes** and **reward request notes** you wrote are deleted. Decision notes written by a parent/owner on your reward requests stay with the family.
- Your pet's name is reset to its default name.
- **Kept in anonymized form:** family habits (including ones you created), completion records (date only, without notes) and the XP ledger remain so family statistics stay correct, but are linked only to the anonymized "Deleted user" account.
- Local data on your phone is deleted.

A deleted account can never sign in again. You may register again with the same email if you wish (old data is not restored).

## 12. Security
- All connections are encrypted with HTTPS (TLS).
- Passwords are hashed with Argon2id; refresh tokens, invite codes and password reset codes are stored only as hashes.
- Access tokens are short-lived (15 minutes); refresh tokens rotate on every use, and reuse closes the session.
- Each family's data is isolated, and permissions are limited by role.
- Sign-in, password reset, joining a family and AI requests are rate-limited.
- No system is 100% secure. If you find a security problem, please tell us at [CONTACT_EMAIL].

## 13. Your rights
You can:
- **Access and correct** — your profile, habits and settings in the app; request a copy of other information via [CONTACT_EMAIL].
- **Delete** — as described in section 11.
- **Opt out of AI** — as described in section 5.
- **Opt out of notifications** — in your phone's settings.
- We respond to requests within a reasonable time and may ask you to verify your identity.

## 14. Changes to this policy
We may update this policy. We will announce important changes in the app or on this page in advance and update the date above.

## 15. Contact
Send privacy questions and requests to **[CONTACT_EMAIL]**.
Operator: **[OPERATOR_NAME]**.

---
---

# App Store "App Privacy" хариулт — store-д зориулсан, policy-ийн хэсэг биш

> Эзэмшигч App Store Connect → App Privacy-д бөглөнө. Google Play "Data safety" маягтад ижил утгаар (Collected = Yes, Shared = OpenAI/Resend/Expo нь "service provider" тул Shared гэж тооцогдохгүй — Google-ийн тодорхойлолтоор шалгах; Encrypted in transit = Yes; Deletion request = Yes) бөглөнө.

**Tracking:** **No** — апп болон гуравдагч этгээд хэрэглэгчийг бусад компанийн апп/вэбээр хянадаггүй; IDFA ашигладаггүй, ATT prompt хэрэггүй.
**Data used to track you:** None.

| Apple-ийн ангилал | Төрөл | Цуглуулдаг уу | Хэрэглэгчтэй холбоотой (Linked) | Tracking | Зорилго | Тайлбар |
|---|---|---|---|---|---|---|
| Contact Info | Email Address | Тийм | Тийм | Үгүй | App Functionality | Нэвтрэх, нууц үг сэргээх |
| Contact Info | Name | Тийм | Тийм | Үгүй | App Functionality | Харагдах нэр (`displayName`) |
| Contact Info | Phone, Physical Address, Other | Үгүй | — | — | — | |
| User Content | Photos or Videos | Тийм | Тийм | Үгүй | App Functionality | Сонголтоор профайл зураг |
| User Content | Customer Support | Үгүй | — | — | — | Апп-д support форм байхгүй (имэйлээр л) |
| User Content | Other User Content | Тийм | Тийм | Үгүй | App Functionality | Дадлын нэр/тайлбар, биелэлтийн тэмдэглэл, шагналын тэмдэглэл, pet нэр, AI чат, зорилго |
| Identifiers | User ID | Тийм | Тийм | Үгүй | App Functionality | Дотоод UUID |
| Identifiers | Device ID | Тийм (болгоомжтой хариулт) | Тийм | Үгүй | App Functionality | Expo push token. Apple push token-ыг заавал мэдүүлэх шаардлагагүй гэж үздэг тохиолдол бий — эзэмшигч шийднэ |
| Usage Data | Product Interaction | Тийм | Тийм | Үгүй | App Functionality | Биелэлт, XP, streak, pet асаргаа, quest (функцийн өгөгдөл; analytics биш) |
| Usage Data | Advertising Data, Other Usage Data | Үгүй | — | — | — | |
| Diagnostics | Crash, Performance, Other | Үгүй | — | — | — | Crash/analytics SDK байхгүй. Серверийн алдааны лог Render дээр — Apple-ийн тодорхойлолтоор "collected from the app" биш |
| Location | Precise / Coarse | Үгүй | — | — | — | Цагийн бүс нь байршил биш; IP-г байршил тодорхойлоход ашигладаггүй |
| Health & Fitness | Health, Fitness | Үгүй | — | — | — | Дадал эрүүл мэндийн сэдэвтэй байж болох ч HealthKit/эрүүл мэндийн өгөгдөл цуглуулдаггүй |
| Contacts, Financial Info, Sensitive Info, Browsing/Search History, Purchases | | Үгүй | — | — | — | |
| Other Data | Other Data Types | Тийм | Тийм | Үгүй | App Functionality | Цагийн бүс, гэр бүлийн үүрэг (CHILD г.м.), AI тохиргоо |

Privacy Policy URL: `https://family-habit-api.onrender.com/privacy`. Апп-ын Profile/Settings дэлгэцэнд мөн энэ холбоос байх ёстой (FH-Mobile даалгавар).

---

# Нээлттэй асуудал — хуульч / эзэмшигчийн шийдвэр (policy-ийн хэсэг биш)

**Нийтлэхээс өмнө заавал (blocking):**
1. **`[OPERATOR_NAME]`, `[CONTACT_EMAIL]`** — үйлчилгээ үзүүлэгч (хувь хүн/компани, хаяг) ба холбоо барих имэйл. Эзэмшигч.
2. ~~**AI opt-out UI байхгүй**~~ — ✅ **Шийдсэн** (эзэмшигч 2026-12-17, ROADMAP D19): Профайл табд "AI туслах" унтраалга (`GET`/`PATCH /ai/preferences`, `aiEnabled`), унтраалттай үед AI дуудлагагүй, AI хэсгүүд "AI унтраалттай" + дахин асаах. Policy §5 шинэчлэгдсэн. Хэрэгжүүлэлт: FH-AI-Game.
3. ~~**AI чатын 30 хоногийн retention cron-гүй**~~ — ✅ **Шийдсэн** (эзэмшигч 2026-12-17, D20): cron нэмэхгүй. Policy §5/§10 одоогийн үйлдлийг бичнэ — сүүлийн мессежээс 30+ хоног болсон яриа дараа AI чат (`GET /ai/conversations`) нээхэд устгагдана; аккаунт устгахад шууд.
4. ~~**Бүртгэл устгах endpoint**~~ — ✅ **Шийдсэн** (эзэмшигч 2026-12-17, D21): `DELETE /users/me` + "Профайл → Бүртгэл устгах" (UI-ийн товчны нэртэй тааруулсан). Чөлөөт текстийн цэвэрлэгээ (хувийн дадал устгах/архивлаж нэрийг "Устгагдсан дадал" болгох, биелэлтийн `note`, шагналын хүсэлтийн `note`, pet нэр анхны утга; `decisionNote` үлдэнэ) policy §11-д тусгагдсан. Хэрэгжүүлэлт: FH-Backend (+ pet хэсэг FH-AI-Game).

**Хуульчид:**
5. **Хүүхэд ба насны хязгаар.** Нас цуглуулдаггүй, хүүхэд **өөрийн имэйл + нууц үгээр** бүртгүүлдэг (managed child байхгүй — PRD "Deep link/QR урилга, managed child ❌"). Таскын брифэд "parents create/manage" гэсэн ч код ийм биш — policy-д бодит байдлаар бичсэн. Монгол Улсын Хүний хувийн мэдээлэл хамгаалах тухай хууль, App Store 5.1.4 (Kids), Google Play Families policy, гадаад хэрэглэгч байвал COPPA/GDPR-K-ийн дагуу: эцэг эхийн зөвшөөрөл шаардлагатай эсэх, насны доод хязгаар (жишээ нь 13), age gate хэрэгтэй эсэх. Апп-ыг "Kids" ангилалд оруулахгүй байх зөвлөмжтэй (Kids ангилал гуравдагч AI/үйлчилгээг хатуу хязгаарладаг).
6. **Хууль ёсны үндэслэл / зөвшөөрөл** — бүртгэлийн үед policy-г зөвшөөрөх checkbox хэрэгтэй эсэх; Монголын хуулийн "мэдээлэл цуглуулах зөвшөөрөл" шаардлага.
7. **Гадаад руу дамжуулалт** (Сингапур, АНУ) — Монголын хуулиар нэмэлт мэдэгдэл/зөвшөөрөл шаардлагатай эсэх.
8. **OpenAI-ийн retention/training өгүүлбэр** — OpenAI-ийн одоогийн API нөхцөлтэй тулгах (abuse monitoring хугацаа, ZDR байхгүй). Resend, Expo, Render-ийн DPA/нөхцөл.
9. **Мэдээлэл алдагдсан үед мэдэгдэх** журам, хариу өгөх хугацаа ("үндэслэлтэй хугацаа" → тодорхой хоног).

**Эзэмшигчийн шийдвэр (гэрээ/кодод нөлөөлнө):**
10. **Аудитын бүртгэлийн IP** — бүртгүүлэх үеийн IP `AuditLog`-д append-only, FK-гүй, хугацаагүй хадгалагдана; бүртгэл устгахад нэргүйжихгүй (гэрээнд ороогүй). Хадгалах хугацаа (жишээ нь 12 сар) тогтоох эсэх.
11. **Бүртгэл устгахад үлдэх чөлөөт текст** — хэсэгчлэн шийдсэн (#4 / D21: хувийн дадал, биелэлтийн `note`, шагналын хүсэлтийн `note`, pet нэр). **Үлдсэн:** хэрэглэгчийн үүсгэсэн гэр бүлийн дадлын нэр/тайлбар (гэр бүлийн өгөгдөл тул үлдэнэ гэж шийдсэн), бусад гишүүнд очсон `Notification` (устгагдсан хэрэглэгчийн хуучин нэр орсон), `AuditLog.metadata` (жишээ нь `habitTitle`) — цэвэрлэх эсэхийг эзэмшигч шийднэ.
12. **Хугацаагүй хадгалагддаг хүснэгтүүд** — `Notification`, `SyncOperation`, хуучирсан `AuthSession`, `PasswordReset` мөр автоматаар цэвэрлэгддэггүй. Retention хугацаа тогтоох (FH-Backend).
13. **Render free plan** — `render.yaml` free PostgreSQL (хугацаатай, нөөц хуулбаргүй). Бодит хэрэглэгч ирэхээс өмнө paid plan; "Нөөц хуулбар" өгүүлбэрийг бодит хугацаагаар солих.
14. **Хүүхдийн профайл зураг** — SECURITY §139.4: CHILD-д зураг зөвшөөрөх эсэх нээлттэй.
15. **Өгөгдөл экспорт** — апп-д data export байхгүй; хүсэлтийг имэйлээр гараар биелүүлнэ гэж бичсэн.
16. **Device ID (push token)**-ийг App Store-д мэдүүлэх эсэх; Google Play-д аккаунт устгах **вэб холбоос** шаардлагатай — энэ policy-ийн 11-р хэсэг (имэйлээр хүсэлт) хангалттай эсэх, эсвэл тусдаа вэб маягт.
17. **EAS Update (Expo)** production-д асаалттай тул Expo update шалгах хүсэлт IP авна — Expo-ийн нууцлалын нөхцлийг шалгах.
