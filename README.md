# Topex School CRM

O'quv markaz (maktab/sinf rejimi) boshqaruv tizimi. Nol bog'liqlik: faqat Node 22+ (`node:sqlite`).

## Ishga tushirish
```
node server.js        # http://localhost:8080 (start.bat — 3000-portda ochadi)
```
Parolsiz kirish yoqilgan: sahifa ochilganda tizimga avtomatik kirasiz. Parolni qaytarish: `REQUIRE_PASSWORD=1 node server.js`. Bo'sh baza bilan demo kerak bo'lsa: `SEED_DEMO=true node server.js`.
(Haqiqiy ishlatishdan oldin parolni Sozlamalar → Xodimlar da almashtiring.)

## Tuzilma: Yo'nalish → Guruh (sinf) → Fanlar
1. **Sozlamalar → Fanlar** — fanlar ro'yxati (Matematika, Fizika, ...).
2. **Yo'nalishlar** — yo'nalish (masalan «Aniq fanlar»), oylik to'lov va **o'quv rejasi** (fan + o'qituvchi + haftasiga soat).
3. **Guruhlar** — yo'nalish ichida guruh (sinf) ochiladi va raqam bilan nomlanadi: 101, 102, 103... Yangi guruhga yo'nalish rejasidagi fanlar avtomatik biriktiriladi; har fanning o'z o'qituvchisi bor.
4. Guruhga qo'shilgan o'quvchi guruhning **barcha fanlariga avtomatik** kiradi.
5. **Davomat va baho FAN ICHIDA olinadi**: guruh → «Fanlar» tabi → fan qatoridagi «Kirish» tugmasi → «Davomat (fan)» / «Baholash (fan)».
6. **A/B bo'linish (bilim darajasi bo'yicha).** Fanni biriktirishda «bilimiga qarab A va B ga bo'linadi» belgilanadi (masalan Matematika, Ingliz tili) va chegara ball kiritiladi (standart 60). «Daraja ballarini kiritish» tugmasi orqali har o'quvchiga 0-100 ball yoziladi: chegara va undan yuqori — **A (kuchli)**, past — **B (boshlang'ich)**, ball yo'q — **Taqsimlanmagan**. A va B ning o'z o'qituvchisi bor; → tugmasi bilan qo'lda o'tkazish, «Ball bo'yicha qayta bo'lish» bilan qayta taqsimlash mumkin.

O'qituvchi ulushi: guruh to'lovlarining shu o'qituvchi fanlari soatlariga nisbati bo'yicha hisoblanadi.

Ma'lumotlar `data/app.db` (SQLite) da saqlanadi va git'ga tushmaydi.

## Oson ishga tushirish (Windows)
`start.bat` ni ikki marta bosing — server ishga tushadi va brauzer `http://localhost:3000` ni ochadi.
Sahifani `index.html` ni to'g'ridan-to'g'ri ochib emas, aynan shu manzildan oching (frontend va backend bitta serverda ishlaydi).
Serverni doimiy ishlatish (to'xtasa o'zi qayta yonadi): `start-server.bat`, log — `data\server.log`.

## Front va backend qanday bo'lingan
- **Backend (`server.js`)** — ma'lumotlarni saqlaydi va **pul bilan bog'liq hamma hisobni o'zi bajaradi**, har biri bitta tranzaksiyada:
  `POST /api/ops/pay` (to'lov + balans), `/api/ops/revertPayment` (to'lovni bekor qilish, ikki marta bo'lmaydi),
  `/api/ops/discount` (chegirma), `/api/ops/enroll` (guruhga qo'shish: takror va xona sig'imi tekshiriladi, oylik narx yechiladi),
  `/api/ops/billMonth` (oylik hisob-kitob), `/api/ops/coins` (tanga/kristall).
  Qolgan bo'limlar uchun umumiy CRUD: `GET/POST/PUT/DELETE /api/<kolleksiya>/<id>`.
  Xodim/o'qituvchi parol xeshlari hech qaysi javobda klientga chiqmaydi (`hasPassword` belgisi chiqadi).
- **Frontend (`public/js`)** — faqat ko'rsatadi va so'rov yuboradi. Kirishda butun baza bir marta (`/api/all`) olinadi,
  keyin har saqlashda faqat o'zgargan yozuv keshga qo'yiladi; boshqa xodimlar o'zgarishlarini ko'rish uchun kesh har 60 soniyada yangilanadi.

## Joylashtirish (hosting)
SQLite fayl bazasi bo'lgani uchun doimiy disk kerak: lokal kompyuter, VPS, Render (disk bilan) yoki Railway (volume bilan).
**Vercel mos emas**: u yerda baza `/tmp` da turadi va har qayta ishga tushishda o'chib, demo ma'lumot qaytadan yaratiladi.

### Railway uchun o'zgaruvchilar (Variables)
Railway'da **Volume** ulang (masalan mount path `/data`) — aks holda baza har deployda o'chadi.

| O'zgaruvchi | Majburiy | Tavsif |
|---|---|---|
| `DB_PATH` | ha | Baza fayli yo'li, volume ichida: `/data/app.db`. Berilmasa — `data/app.db` (deployda o'chib ketadi). Papka bo'lmasa o'zi yaratiladi. |
| `ADMIN_PHONE` | ha (bo'sh bazada) | Birinchi foydalanuvchi — **CEO** telefoni, masalan `998901234567`. Faqat baza bo'sh bo'lganda ishlatiladi. |
| `ADMIN_PASSWORD` | ha (bo'sh bazada) | CEO paroli (bazada xesh holida saqlanadi). Production'da (`NODE_ENV=production`) bo'sh baza bilan bu ikkisi berilmasa, server xato bilan to'xtaydi. |
| `SEED_DEMO` | yo'q | `true` bo'lsa, bo'sh bazaga demo ma'lumotlar yoziladi. Haqiqiy ishda bermang. |
| `PORT` | yo'q | Server porti, standart `8080` (Railway o'zi beradi). |
| `NODE_ENV` | tavsiya | `production` — parolsiz kirish o'chadi va admin o'zgaruvchilari tekshiriladi. |
| `SESSION_SECRET` | tavsiya (amalda shart) | Sessiya cookie imzosi uchun uzun tasodifiy satr. Berilmasa standart kalit ishlatiladi — u kodda ochiq turgani uchun xavfli. |

**Ruxsatlar:** eng yuqori huquq — **CEO** (lavozimida «CEO» ruxsati). Boshqa xodimlar parolini almashtirish, xodimlar/lavozimlar/sozlamalarni o'zgartirish, zaxira nusxa va butunlay o'chirish faqat CEO'da; Administrator bularni qila olmaydi. Bazada hali CEO tayinlanmagan bo'lsa, «Sozlamalar» ruxsatli xodim vaqtincha CEO huquqida bo'ladi — u «CEO» lavozimini kerakli xodimga biriktiradi.

Lokal bazani Railway'ga ko'chirish: volume'ga `data/app.db` faylini `DB_PATH` dagi nomi bilan yuklang (baza bo'sh bo'lmagani uchun admin/demo yaratilmaydi).

## Excel'dan o'quvchilarni yuklash (TOPEX-9 2026-2027)

- `import/topex9.json` — Excel'dagi «baza» varag'idan olingan o'quvchilar (FISH, JSHSHIR, telefon, guruh, kurs, yo'nalish, kontrakt, chegirma, oyma-oy reja va tushum).
- Server birinchi marta (bo'sh baza bilan) ishga tushganda shu fayl avtomatik yuklanadi: 303 o'quvchi, 25 guruh, 10 yo'nalish, 1137 to'lov.
- Balans = to'langan − joriy oygacha bo'lgan reja, ya'ni Excel'dagi «bugungi qarzdorlik» bilan bir xil.
- «Ketganlar» ro'yxatidagilar arxivga tushadi.
- Yangi Excel bilan yangilash:
  1. `python import/xl2json.py "TOPEX TEXNIKUMI-9 2026-2027.xlsx" import/topex9.json`
  2. Serverni to'xtating va `node import-excel.js` ni ishga tushiring (oldin `data/app.before-import.db` zaxirasi olinadi).
- Moliya → **Kontrakt dashboard**: guruhlar bo'yicha kontrakt, tushum, qoldiq, bugungi qarz va to'lov % (Excel'dagi «Dashboard» varag'i kabi). Guruhni bossangiz, o'quvchilari ochiladi.

## Dars jadvali moduli (TZ 22.12.2026)
Menyu: **O'quv bo'limi → Dars jadvali** (`#/timetable`). Eski jadval (davomat bog'langan) — «Dars jadvali (eski)».

### Bitta buyruq bilan ishga tushirish
```
cp .env.example .env     # kerak bo'lsa qiymatlarni to'ldiring (parol/kalit faqat .env da)
npm run setup            # B-ilova CSV'larini yuklaydi, sonlarni tekshiradi va serverni yoqadi
```
Alohida: `npm run tt:import` (faqat import; qayta ishga tushsa takror yozuv yaratmaydi), `npm test` (avtotestlar).
Import natijasi TZ sonlari bilan solishtiriladi: 74 yozuv, haftasiga 218 dars (Du 35, Se 38, Chor 41, Pay 34, Ju 32, Sha 38),
kesishgan juftlar o'qituvchi 23 / xona 5 / guruh 14, sig'imdan oshgan 34. Mos kelmasa skript xato bilan tugaydi.

### Tuzilma
- `lib/tt/core.js` — ziddiyat qoidalari Z-01…Z-07 (alohida sof funksiya), vaqt va sana hisobi (Asia/Tashkent).
- `lib/tt/store.js` — jadvallar: `tt_rooms, tt_teachers, tt_subjects, tt_groups, tt_periods, tt_lessons, tt_lesson_groups, tt_lesson_days, tt_lesson_overrides, tt_audit_log` (+ `tt_tolerated`, `tt_settings`).
- `lib/tt/importer.js` — CSV import (`import/schedule/rooms.csv`, `lessons.csv`).
- `lib/tt/api.js` — API: `GET /api/schedule?date=|mode=odd|even`, `GET /api/schedule/week?group=&teacher=&room=`, `POST /api/lessons`, `PATCH /api/lessons/{id}`, `DELETE /api/lessons/{id}`, `POST /api/lessons/{id}/overrides`, `POST /api/lessons/check`, `GET /api/conflicts`, `GET /api/rooms/free`, `GET /api/rooms/efficiency`, `GET /api/schedule/export?format=xlsx`, `GET /api/schedule/history`. Ziddiyatda — 409.
- `lib/tt/xlsx.js` — Excel (.xlsx) yozuvchi, tashqi kutubxonasiz.
- `public/js/timetable.js` — sahifa.

### Qoidalar
- Ikki dars bir kunda bo'lib, biri ikkinchisi tugashidan oldin boshlansa — kesishadi; tugagan daqiqada boshlansa — ziddiyat yo'q.
- Z-01/Z-02/Z-03 — saqlanmaydi (qo'shma dars — bitta yozuv; A va B kichik guruh — ziddiyat emas). Z-04 — sabab yozilsa saqlanadi. Z-05/Z-06/Z-07 — ogohlantirish.
- Importdagi kesishgan darslar o'chirilmaydi, «tekshirilsin» holatida qoladi; ularni tuzatish mumkin, lekin yangi ziddiyat yaratib bo'lmaydi. Ctrl+Z ularni avvalgi holatiga qaytara oladi.
- «Faqat shu kun» — dars yozuvi ikkiga ajraladi, tanlangan kun yangi yozuvga o'tadi. Aniq sana uchun almashtirish — «Bir martalik almashtirish».
- Pastki qatordagi o'rtacha bandlik = dars daqiqalari ÷ (faol xonalar × ish vaqti 08:30–18:00) — LC-UP raqamlari (33/36/41/32/31/36%) bilan bir xil chiqadi.
- Rollar: CEO yoki «Sozlamalar» ruxsati — administrator; «O'quv bo'limi» xodimi — tahrirlaydi; boshqa xodimlar — ko'radi, Excel, tarix; o'qituvchi — faqat o'z darslari (F.I.O. yoki Sozlamalardagi «CRM hisobi» bo'yicha), tahrirlay olmaydi.
- Kunlik zaxira: `<baza papkasi>/backups/app-YYYY-MM-DD.db`, 30 kun saqlanadi.
