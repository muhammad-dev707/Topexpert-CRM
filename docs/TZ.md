# Topex Platforma (LC-UP yangi nusxasi) — Texnik topshiriq (TZ) v0.2

Holat belgilari: ✅ asosda bor · 🔧 qayta ishlash kerak · ➕ yangi · ❓ qaror kerak

## 1. Maqsad va doira
- Topex o'quv markazi / texnikum uchun o'z CRM platformasi: topex-school.lc-up.com (LC-UP) o'rnini bosuvchi yoki to'ldiruvchi.
- Asos: `topex-school-crm` (maktab/sinf rejimi), papka `D:\Hermes Agents\projects\lcup-v2`.
- ❓ Maqsad: LC-UP dan to'liq ko'chish yoki LC-UP yonida qo'shimcha tizim?

## 2. Foydalanuvchilar va rollar
- ✅ Administrator, Buxgalter, Kassir, Marketolog, Operator (ruxsatlar: students, groups, teachers, finance, lids, reports, settings, archive).
- ➕ O'qituvchi kabineti (davomat, baho, o'z guruhlari).
- ➕ Ota-ona / o'quvchi kabineti (baho, davomat, qarz) — ❓ veb yoki Telegram bot.

## 3. Modullar
| Modul | Holat | Izoh |
|---|---|---|
| Dashboard (faol/sinov/muzlatilgan o'quvchi, konversiya, moliya) | ✅ | |
| Lidlar (bosqichlar, sabablar, teglar) | ✅ | |
| Talabalar | ✅ | ✅ EMIS ID, LC-UP guruh, JSHSHIR (14 raqam, takrorlanmaydi), passport (AA1234567), ota-ona telefoni · ➕ Excel/LC-UP dan import |
| Yo'nalishlar → Guruh (sinf) → Fanlar, A/B bo'linish | ✅ | ✅ guruhlar 101, 102... · A/B bilim darajasi (ball) bo'yicha |
| Guruhlar: davomat, baholash | ✅ | ✅ fan ichida olinadi · 🔧 o'qituvchi kabinetiga ulash |
| O'qituvchilar, ish haqi ulushi | ✅ | |
| Moliya: to'lovlar, kassa, xarajat, qarzdorlar | ✅ | 🔧 Payme/Click ❓ |
| Hisobotlar, Retention | ✅ | ➕ Excel/PDF eksport |
| Xodimlar davomati, Arxiv, Market, Kutubxona, Tadbirlar | ✅ | ❓ kerakmi |
| SMS / Kommunikatsiya | 🔧 | ➕ real SMS provayder (Eskiz.uz ❓) |
| Telegram ota-onalar boti | ➕ | |
| Dars jadvali (xona, vaqt) | ➕ ❓ | |

## 2.1 Asosiy menyu (tasdiqlangan, 2026-12-14, 2-tahrir)
Chap menyuda faqat 7 ta bo'lim:
1. **Dashboard**
2. **Boshqaruv** — barcha Hisobotlar.
2a. **Moliya** — alohida bo'lim: dashboard, to'lovlar, xarajatlar, qarzdorlik, ish haqi, KPI, bonus/jarima, Payme/Click.
3. **Sotuv bo'limi** — Lidlar.
4. **Marketing bo'limi** — SMS (sotib olish, shablonlar, auto sms), Lid va Referral formalar, Yangiliklar, Tadbirlar.
5. **O'quv bo'limi** — Yo'nalishlar, Guruhlar, Fanlar, Xonalar, Talabalar.
6. **HR bo'limi** — O'qituvchilar, Xodimlar davomati, Xodimlar, Lavozimlar.
7. **Texnik bo'lim** — Sozlamalar, O'quv sozlamalari, Formalar va chat, Integratsiya va botlar, Arxiv, Market.
✅ Bajarildi. ❓ Marketing ichi va Xodimlar/Lavozimlar HR'ga — agent taklifi, tasdiq kutilmoqda.

## 3.0 Menyu: «O'quv bo'limi» (foydalanuvchi talabi, 2026-12-14)
Chap menyuda bitta **O'quv bo'limi** bandi, ichida 4 ta bo'lim (shu tartibda):
1. **Yo'nalishlar** — yo'nalish yaratish, oylik to'lov, o'quv reja.
2. **Guruhlar** — yo'nalish ichidagi guruhlar (101, 102...), ichida fanlar, davomat, baho, A/B.
3. **Fanlar** — fanlar ro'yxati (nomi, davomiyligi, qaysi guruhlarda, o'qituvchilari).
4. **Xonalar** — xona nomi, sig'imi, qaysi guruhlar va vaqtlar band.
5. **Talabalar** — o'quvchilar ro'yxati va kartasi (EMIS ID, JSHSHIR, passport...). Alohida menyu bandidan shu yerga ko'chirildi.
✅ Bajarildi: Yo'nalishlar/Guruhlar alohida bandlardan, Fanlar/Xonalar Sozlamalardan shu menyuga ko'chirildi. Sozlamalardagi qolgan o'quv sozlamalari (daraja testi, imtihon shablonlari...) «O'quv sozlamalari» deb nomlandi.

### 3.0.1 Yo'nalishlar — «Yangi yo'nalish» oynasi (tasdiqlangan)
Maydonlar shu tartibda, hammasi majburiy:
1. **Yo'nalish nomi**
2. **O'qish boshlanish va tugash sanasi** (tugash > boshlanish)
3. **Yo'nalish to'lov summasi** (so'm, > 0)
Ro'yxat ustunlari: T/r, Yo'nalish, O'qish muddati (kk.oo.yyyy — kk.oo.yyyy), To'lov summasi, Fanlar, Guruhlar, O'quvchilar, «Guruh ochish».
✅ Bajarildi. Tavsif va o'quv reja (fanlar) oynadan olib tashlandi — fanlar guruh ichida biriktiriladi.
❓ To'lov summasi oylikmi yoki butun o'qish davri uchunmi?

## 3.0.2 Menyu: «Moliya» (foydalanuvchi talabi, 2026-12-14)
1. **Dashboard** — davr tanlanadi (standart: joriy oy). Kartalar: to'lovlar, xarajatlar, ish haqi, sof foyda (kirim − xarajat − ish haqi), qarzdorlik, Payme/Click, bonus/jarima, kassa qoldig'i (usullar bo'yicha). Oxirgi 6 oy kirim/chiqim grafigi, xarajat turlari, oxirgi to'lovlar, eng katta qarzdorlar. Har karta o'z bo'limiga olib boradi.
2. **To'lovlar** 3. **Xarajatlar** 4. **Qarzdorlik** 5. **Ish haqi** 6. **Ustama va KPI** 7. **Bonus va jarima** — mavjud sahifalar.
8. **Payme/Click to'lovlar** — Payme va Click bo'yicha jami, tizim/davr filtri, tranzaksiya ID, eksport, «Ulangan/Ulanmagan» holati.
✅ Bajarildi. Kassa va Qo'shimcha daromadlar menyudan olindi (sahifalar saqlangan, Dashboard'dagi «Kassa qoldig'i» kartasidan ochiladi).
➕ Payme/Click avtomatik integratsiyasi (merchant ID + kalit, webhook) — 3-bosqich. ❓ Kassa va Qo'shimcha daromadlar butunlay kerak emasmi?

## 3.1 Guruh qismi: MAKTAB rejimi (LC-UP'dagi o'quv markaz rejimi o'rniga)
LC-UP'da: kurs (masalan Ingliz tili to'garagi) → guruh → o'quvchi; har guruh alohida to'lanadi.
Yangi platformada:
1. **Yo'nalish** ochiladi (Aniq fanlar, IT, Iqtisod...): nomi, oylik to'lov, o'quv reja (fan + o'qituvchi + haftalik soat).
2. Yo'nalish ichida **guruh (sinf)** ochiladi: 9-A, 9-B. O'quvchi sinfga biriktiriladi.
3. **Fanlar** reja bo'yicha sinfga avtomatik biriktiriladi; sinf ichida fan/o'qituvchini o'zgartirish mumkin.
4. Oddiy fanlarni (Ona tili, Tarix, Fizika...) **butun sinf birga** o'qiydi.
5. **Matematika va Ingliz tili** bilim darajasiga qarab **A (kuchli)** va **B (boshlang'ich)** guruhga bo'linadi:
   - asos: daraja testi bali yoki o'qituvchi bahosi; chegara ball sozlamada belgilanadi (masalan ≥60 → A);
   - test topshirmagan o'quvchi "taqsimlanmagan" ro'yxatida turadi, admin qo'lda joylaydi;
   - A va B ning o'z o'qituvchisi va xonasi bo'ladi, darslar parallel;
   - har chorakda natija bo'yicha A↔B o'tkazish (tarixi saqlanadi).
6. **Davomat va baho FAN ICHIDA olinadi** (foydalanuvchi aniqlashtirgan): guruh → fan → ichiga kiriladi → davomat, baho, imtihon, mavzular shu fan bo'yicha. Sinf bo'yicha umumiy kunlik davomat yo'q. A/B fanlarda faqat o'sha kichik guruh o'quvchilari ko'rinadi.
6a. Guruhlar raqam bilan nomlanadi: 101, 102, 103... (bitta guruh = bitta sinf). Har sinf-fanning o'z o'qituvchisi bor.
6b. Guruhga qo'shilgan o'quvchi avtomatik shu guruhning hamma fanlariga o'tadi (A/B fanlarda darajasiga qarab A yoki B ga).
7. To'lov: o'quvchi yo'nalish uchun bitta oylik to'laydi (fanlar alohida emas). O'qituvchi maoshi o'tgan soatlari bo'yicha.

✅ Bajarildi (commit `acef737`): A/B daraja bali bo'yicha (chegara 60, «Taqsimlanmagan», qo'lda → o'tkazish, «Ball bo'yicha qayta bo'lish»); davomat va baho har fan ichida («Kirish» tugmasi).
➕ Qoldi: A↔B o'tkazish tarixi, har chorak qayta ko'rib chiqish eslatmasi.
Sxema: `docs/maktab_rejimi.png`.

## 4. Ma'lumotlar modeli
- Hozir: bitta `records(col, data JSON)` jadvali, ~55 kolleksiya (students, groups, enrollments, attendance, payments, grades, directions, classSubjects ...).
- 🔧 Asosiy obyektlar uchun alohida jadval va indekslar (students, payments, attendance) — tezlik va hisobotlar uchun.

## 5. Texnik talablar
- Backend: Node 22+, `node:sqlite`, tashqi bog'liqliksiz (tasdiqlangan).
- Frontend: vanilla JS SPA (`public/js/*`).
- ✅ Lokal: `localhost:3077`, Windows Startup orqali avtomatik ishga tushadi.
- ✅ Demo: https://topex-school-crm.vercel.app (GitHub push → avtomatik deploy). ⚠️ Baza `/tmp` da — ma'lumot saqlanmaydi.
- ❓ Doimiy joylashuv: Vercel + bulut baza (Turso) / VPS / Render.
- Kod: GitHub (private), har bosqich alohida branch.

## 6. Nofunksional talablar
- Xavfsizlik: parol bilan kirish majburiy (hozir parolsiz rejim o'chiriladi), sessiya muddati, rol bo'yicha cheklov.
- Zaxira: kunlik `app.db` nusxasi, 30 kun saqlash.
- Tezlik: 500 talaba ro'yxati 1 s ichida ochiladi.
- Mobil: telefonda (360 px) barcha asosiy sahifalar ishlaydi.

## 7. Bosqichlar
- **0-bosqich: asos.** Klon ishga tushgan ✅, Vercel demo ✅, Vercel'da parol majburiy ✅, doimiy baza ❓, zaxira nusxa ➕. Qabul: login + backup fayl paydo bo'ladi.
- **1-bosqich: MVP.** Talabalar/guruhlar/to'lovlar real ma'lumot bilan; LC-UP dan import. Qabul: 300 talaba va guruhlar ko'rinadi, to'lov qo'shilsa qarzdorlik o'zgaradi.
- **2-bosqich:** O'qituvchi kabineti, davomat/baho, hisobot eksporti.
- **3-bosqich:** Telegram ota-ona boti, SMS, onlayn to'lov.

## 8. Ochiq savollar
1. LC-UP dan to'liq ko'chamizmi yoki yonida ishlaydimi?
2. Platforma qayerda ishlaydi (lokal / VPS / domen)?
3. Qaysi modullar ortiqcha (Market, Kutubxona, Tadbirlar ...)?
4. Ota-onalar uchun: Telegram bot yoki veb kabinet?
5. Onlayn to'lov va SMS kerakmi (Payme/Click, Eskiz)?

## 9. O'zgarishlar tarixi
- v0.1 (2026-12-13): asos tahlili bo'yicha birinchi qoralama.
- v0.2 (2026-12-14): maktab rejimi (3.1) kodda bajarildi, o'quvchi kartasi maydonlari, lokal avtostart, Vercel demo.

## 3.0.3 Dars jadvali (O'quv bo'limi, 2026-12-14)
Haftalik jadval: Dushanba–Shanba x 6 para (08:30–17:50). Ko'rinish: guruh / o'qituvchi / xona. Katakka dars: fan, A/B, o'qituvchi (fan biriktiruvidan avtomatik), xona. To'qnashuv: o'qituvchi yoki xona shu vaqtda boshqa guruhda band bo'lsa saqlanmaydi. «Avtomatik to'ldirish» fan soatlari bo'yicha, B guruh bo'sh xonaga. Chop etish. Kolleksiya: timetable.

### 3.0.3a Dars jadvali: semestrlar
4 ta semestr (sanalari Semestr sanalari oynasida). Dars semestrga, hafta kuni va paraga qo'yiladi. Haftalik ko'rinish aniq sanalar bilan. Darsni o'zgartirishda so'raladi: faqat shu kunga (bir kunlik yozuv, date+baseId) yoki shu kundan semestr oxirigacha (eski dars to=kun-1, yangisi from=kun). Bir kunlik bekor qilish. Semestr jadvalini boshqa semestrga o'tkazish (bitta yoki barcha guruh).

## 3.2 Shartnoma (2026-12-16)
Guruhga «O'qimoqda» qo'shilganda yoki «Sinov darsida» dan «O'qimoqda» ga o'tkazilganda shartnoma oynasi chiqadi (Sinov darsida — so'ralmaydi). Maydonlar: shartnoma raqami* (takrorlanmaydi), sana*, qog'ozdagi summa*, holati: chegirmasiz / 5 / 10 / 15 / 20 / 25 / 50% / grant / qo'lda summa; yakuniy summa hisoblanadi. Saqlangach shablondan shartnoma chiqariladi (chop etish). O'quvchi kartasida «Shartnomalar» tabi. Texnik bo'lim → Shartnoma shabloni: namuna (rasm/PDF) yuklash, HTML matn, {o'zgaruvchilar}. Kolleksiya: contracts. ❓ Shartnoma summasi balansga yozilsinmi (hozir yozilmaydi).

## 3.3 Xodim/O'qituvchi formasi (2026-12-17)
Umumiy forma (staff.js): Shaxsiy ma'lumotlar - PINFL (14 raqam), passport, tug'ilgan sana, Familiya*, Ism*, Otasining ismi, millati, fuqarolik, viloyat, tuman, mahalla, jinsi, manzil. Xodim ma'lumotlari - telefon*, bo'lim*, lavozim*, mehnat shakli*, mehnat stavkasi* (0.25-1.5), rollar (xodimda majburiy). fullname = Familiya Ism Otasining ismi. Talaba kartasida 'Sinov darsiga' tugmasi.
