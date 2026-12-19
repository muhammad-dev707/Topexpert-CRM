# Topex Platforma (LC-UP yangi nusxasi) — loyiha holati (2026-12-13)

## 1. Tarix
1. **Asl LC-UP**: topex-school.lc-up.com — markaz hozir ishlatayotgan pullik CRM (filial "Topex Texnikum", ~300 talaba). Hermes u yerda vault orqali kiradi (skill `lc-up-admin`): 300 talabaga parol qo'yilgan, talaba qo'shish sinalgan.
2. **topup** (`D:\topup`, ~noyabr): LC-UP ning o'quv markaz rejimidagi klon (Node + vanilla JS + SQLite). Port 3055.
3. **20-noyabr**: talab: "yo'nalish bo'yicha 2 guruh ochsam sinfday bo'lsin, unga fanlar biriktirilsin". Maktab/sinf rejimiga moslandi va GitHub'ga yuklandi: `topexoquvmarkaz/topex-school-crm` (private). 5 commit.
4. Vercel'ga ulashga urinilgan: Vercel doimiy Node server + SQLite faylni ko'tarmaydi (Render/Railway/VPS kerak).
5. Papka `D:\Hermes Agents\projects\topup` ga ko'chirilgan, keyin foydalanuvchi buyrug'i bilan diskdan o'chirilgan (kod GitHub'da qolgan).
6. **2026-12-13**: GitHub'dan `D:\Hermes Agents\projects\lcup-v2` ga qayta klonlandi, `localhost:3077` da ishga tushdi. TZ v0.1 yozildi.

## 2. Git tarixi
- d2486d9 Yo'nalish, sinf-guruh va fanlar tuzilmasi
- 64dcc89 start.bat va yo'riqnoma
- a5c97f2 Login: parolni ko'rsatish, autocomplete
- 92fc081 Parolsiz kirish (REQUIRE_PASSWORD=1 bilan yoqiladi)
- 9d3934f Fanlar: A/B bo'linish (Matematika, Ingliz tili)

## 3. Fayl tuzilmasi (~2100 qator kod)
```
lcup-v2/
  server.js      165  HTTP server, API, sessiya, SQLite
  seed.js        157  demo ma'lumot (haqiqiy shaxslar emas)
  start.bat           ikki marta bosib ishga tushirish
  README.md
  data/app.db         SQLite baza (git'da yo'q)
  docs/TZ.md, docs/LOYIHA_HOLATI.md
  public/
    index.html, style.css
    js/ core(186) groups(166) reports(166) finance(154) settings(123)
        main(104) students(104) misc(93) lids(92) actions(91)
        dashboard(80) teachers(78) directions(66) routes(59) crud(50)
```

## 4. Backend
- Node 22+, faqat o'rnatilgan modullar (`http`, `node:sqlite`, `crypto`); npm bog'liqlik yo'q.
- Baza: bitta `records(id, col, data JSON, archived, ...)` jadvali; ~55 kolleksiya.
- API: `POST /api/login`, `/api/logout`, `/api/me`, `/api/all` (hammasini bir yo'la), `POST /api/password`, `/api/export`, umumiy CRUD `GET/POST/PUT/DELETE /api/<kolleksiya>/<id>`, `POST .../<id>/restore`. O'chirish = arxivga (`?hard=1` butunlay).
- Parol: sha256 + salt. Sessiya xotirada (server qayta ishga tushsa chiqib ketadi).
- Hozir parolsiz rejim yoqilgan.

## 5. Asosiy tuzilma
Yo'nalish (oylik to'lov + o'quv rejasi: fan, o'qituvchi, soat) → Guruh/sinf (9-A, 9-B) → Fanlar avtomatik. A/B bo'linadigan fanlarda o'quvchilar teng taqsimlanadi, har yarmiga alohida o'qituvchi. Davomat sinf bo'yicha kunlik, baho fan bo'yicha. O'qituvchi ulushi = guruh to'lovlari × uning soatlari ulushi.

## 6. Menyu
Dashboard, Lidlar, Talabalar, Yo'nalishlar, Guruhlar, O'qituvchilar, Moliya (Kassa, Xarajatlar, Qarzdorlar), Sozlamalar (Fanlar, Xonalar, Xodimlar, Lavozimlar, Sabablar, Teglar, Shablonlar, SMS, Integratsiya, Billing, Modullar, Formalar), Hisobotlar (Retention), Xodimlar davomati, Arxiv, Market, Kutubxona, Tadbirlar, Yangiliklar, Takliflar.

## 7. Demo ma'lumot
Rollar 5 ta, xodimlar 4 ta (admin 998901234567 / admin123), 8 xona, 8 guruh, faol 54 / sinov 13 / muzlatilgan 23 o'quvchi, lidlar.

## 8. Ma'lum muammolar
- Parolsiz kirish: internetga chiqarishdan oldin o'chirish kerak.
- Demo parol GitHub'da ochiq yozilgan.
- Birinchi ishga tushishda seed ~1 daqiqa oladi.
- Dashboard'da moliya ko'rsatkichlari 0 (ehtimol sababi: seed sanasi 2026-10-17, to'lovlar dekabrga tushmaydi; tekshirilmagan).
- SMS, onlayn to'lov, Telegram bot faqat interfeys, real ulanish yo'q.
- Haqiqiy LC-UP ma'lumotlari hali import qilinmagan.

## 9. Bog'liq skill/agentlar
`platforma-tz-reja` (reja/TZ), `lcup-bosh-agent` (LC-UP jamoasi), `lc-up-admin` (asl saytga kirish), `bot-loyihalari`. Eski ota-ona bot (`@topexpert_nazoratchi_bot`) loyihasi o'chirilgan.
