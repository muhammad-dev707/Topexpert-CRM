# LC-UP (topex-school.lc-up.com) — to'liq sxema

Yig'ilgan sana: 2026-12-13. Manba: haqiqiy admin panel, filial «Tashkent Topexpert Technikum».
Yig'ish usuli: 88 sahifa (menyudagi 84 ta va 4 ta ichki sahifa) avtomatik o'qildi. Har bir tugma, uning bosilganda chaqiradigan amali (`server:` bu Livewire metodi, `js:` sahifa funksiyasi, `modal #id` ochiladigan oyna) va har bir modal oynaning maydonlari yozib olindi. **Hech narsa saqlanmadi va o'chirilmadi.** Shaxsiy ma'lumotlar (ism, telefon, summa) hujjatdan olib tashlandi.

Texnologiya (kuzatilgan): Laravel + Livewire (`wire:click`, `Livewire.emitTo`), Bootstrap modallar, CSRF `_token`. Har ro'yxatda filtr, Excel eksport, sahifalash (20/50/100) va arxivlash (o'chirilgan narsa arxivga tushadi, qaytariladi) bor.

## 1. Menyu xaritasi

```mermaid
mindmap
  root((LC-UP admin))
    Dashboard
      Davr filtri
      KPI kartalar
      Reytinglar
    Lidlar
      Kanban 8 bosqich
      Lid kartasi
      Zaxira guruhlar
      Formalar / Daraja testi
    Talabalar
      Ro'yxat + filtrlar
      Talaba profili
        Guruhlar
        Moliya
        Izohlar / Aloqa / Tarix
    Guruhlar
      Guruh ichi
        Davomat
        Baholash
        Chegirma
        Reyting / Imtihon / Tarix
    O'qituvchilar
      Profil / Ish haqi
    Moliya
      Kassa
      To'lovlar
      Qo'shimcha daromad
      Xarajatlar
      Ish haqi
      Qarzdorlar
      Ustama va KPI
      Bonus va jarima
    Sozlamalar
      Lavozimlar 199 ruxsat
      Xodimlar / Xonalar
      Kurslar / Sabablar / Teglar
      SMS / Shablon / Auto SMS
      Formalar / Billing / AI
    Hisobotlar 30+
      Moliya
      O'quvchi
      Lid / CRM
      O'qituvchi
      Kommunikatsiya / Xodim
    Xodimlar davomati
    Arxiv 10 tur
    Market integratsiyalar
```

**Menyu daraxti (to'liq):**
- **Dashboard**: Bugun / Haftalik / Oy / Dan–gacha; KPI kartalar (faol, sinov, muzlatilgan o'quvchilar, konversiya, lidlar, guruhlar, to'lov, daromad, xarajat, ish haqi, qarzdorlik); kurs bo'yicha guruh/o'quvchi statistikasi; o'qituvchilar reytingi (aktiv o'quvchi / kirim / sotuv konversiyasi); yillik grafik.
- **Lidlar** (Kanban): Неразобранное → Yangi lid → Qayta aloqa → Ma'lumot berildi → Guruh yig'ilmoqda → Uchrashuv belgilandi → Uchrashuvga kelmadi → Uchrashuvga keldi (ustunlarni qo'shish va sozlash mumkin).
- **Talabalar**: ro'yxat → talaba profili.
- **Guruhlar**: ro'yxat → guruh ichi.
- **O'qituvchilar**: ro'yxat → o'qituvchi profili.
- **Moliya**: Kassa · To'lovlar · Qo'shimcha daromadlar · Xarajatlar · Ish haqi · Qarzdorlar · Ustama va KPI · Bonus va jarima.
- **Sozlamalar**: Umumiy sozlamalar · Lavozimlar · Xodimlar · Xonalar · Bayram kunlari · Chek sozlama · To'lov turlari · Sabablar · Teglar · Chegirma turlari · Kurslar · Daraja testi · Ballar & Tangalar · Imtihon shablonlar · SMS sotib olish · Shablonlar · Auto SMS · Chat sozlamalari · Formalar (oddiy, lid, o'qituvchi, xodim, referral) · Hisob-kitoblar (billing) · AI integratsiyasi.
- **Hisobotlar**:
  - Moliya: Pul oqimi (reja-fakt) · Ish haqi ulushi · Xarajatlar tahlili · Qo'shimcha daromad tahlili · Chegirmalar · Kurs bo'yicha daromad.
  - O'quvchi: Ballar · Davomat · Xavfli o'quvchilar · Guruhdan chiqish sabablari · Retention · Imtihon · Tanga/Kristall.
  - Lid: CRM Funnel · Yo'qotilgan lidlar · Sezonal oqim · Lid forma statistikasi.
  - O'qituvchi: Samaradorlik reytingi · O'quvchi ushlab turish · Davomat sifati · Guruh dolzarbligi · Imtihon sifati.
  - Kommunikatsiya: SMS va xabarlar · Qo'ng'iroqlar · Telegram bot aktivligi · Student app aktivligi · Takliflar.
  - Xodimlar: Faollik · Davomat · Vazifalar bajarilishi.
- **Xodimlar davomati** (keldi/ketdi, kech qolish, Face ID).
- **Arxiv**: Lidlar · Talabalar · O'qituvchilar · Xodimlar · Guruhlar · To'lovlar · Xarajatlar · Qo'shimcha daromadlar · Bonuslar · Ish haqi.
- **Market**: integratsiyalar (Ota-ona bot, Students bot, Online PBX telefoniya, Face ID, Xodimlar davomati boti, SMS, AI).
- **Yuqori panel** (har sahifada): Ctrl+K qidiruv, filial tanlash, bildirishnomalar (ogohlantirish/shikoyat), vazifalar (doska/jadval/statistika), chat, dars jadvali, profil/parol.

## 2. Asosiy jarayonlar

### 2.1 O'quvchi hayot sikli
```mermaid
flowchart TD
  A[Lid: forma / qo'ng'iroq / qo'lda] --> B[Kanban: 8 bosqich<br/>Yangi → Qayta aloqa → Ma'lumot berildi<br/>→ Guruh yig'ilmoqda → Uchrashuv]
  B -->|Birinchi darsga yozish / Guruhga qo'shish| C[Sinov darsi]
  B -->|O'chirish + sabab| X[Arxiv: lidlar]
  C -->|Faollashtirish sanasi| D[Aktiv o'quvchi]
  D -->|Oylik yechish kuni| E[Balans manfiy = qarzdor]
  E -->|To'lov qilish: naqd/plastik/bank| F[To'lov → Kassa]
  E -->|To'lov va'dasi / SMS| E
  D -->|Muzlatish + sabab| G[Muzlatilgan]
  D -->|Boshqa guruhga o'tkazish| D
  D & C & G -->|Guruhdan o'chirish + sabab| H[Arxiv / Guruhdan chiqish hisobotida]
```

### 2.2 Kurs → Guruh → Dars
```mermaid
flowchart LR
  K[Kurs: nom, narx, darslar soni, rang] --> G[Guruh: kurs, narx, xona, kunlar, vaqt, boshlanish sanasi]
  T[O'qituvchi: maosh turi Foiz / Summa / O'quvchi soni / Oylik] --> G
  G --> D1[Davomat: keldi / kelmadi + sabab / kech qoldi]
  G --> D2[Baholash 1-5 + Ball/Tanga/Kristall]
  G --> D3[Imtihon shablon → imtihon → bal, chegirma/mukofot]
  G --> D4[Chegirma: summa/foiz, oylar oralig'i]
  D1 & D2 & D3 --> P[Ota-ona boti xabarnomalari]
  G -->|Talabalar to'lovi| U[O'qituvchi ulushi → Ish haqi]
```

### 2.3 Pul oqimi
```mermaid
flowchart LR
  S[To'lov: talaba] --> KS[Kassa: Naqd / Plastik / Bank]
  QD[Qo'shimcha daromad: mahsulot, buyurtma] --> KS
  KS --> XR[Xarajatlar: o'zgaruvchi / o'zgarmas, rejalashtirish]
  KS --> IH[Ish haqi + Bonus/Jarima + Ustama/KPI]
  KS -->|Pul olish / qo'yish / konvert| KS
  KS --> PO[Pul oqimi: reja-fakt]
```

## 3. Asosiy obyektlar va maydonlari
- **Lid**: ism, telefon, ota-ona/qo'shimcha raqam, bosqich, kurs, mas'ul xodim, teglar, bo'lim (manba), eslatmalar, SMS tarixi, daraja test natijasi.
- **Talaba**: FISH, telefon, tug'ilgan sana, jins, teglar, manzil, otasi, onasi, izoh, login (foydalanuvchi nomi, parol, email), guruh, balans, holat (sinov/aktiv/muzlatilgan), to'lov yechish kuni, chegirmalar.
- **Guruh**: nomi, kurs, narx, xona, dars kunlari (toq/juft/boshqa), boshlanish/tugash vaqti, boshlanish sanasi, o'qituvchi(lar) va maoshi (Foiz/Summa/O'quvchi soni), Telegram chat ID, offline/online, o'tilgan darslar soni.
- **O'qituvchi/xodim**: FISH, telefon, parol, tug'ilgan sana, ish haqi, maosh turi (Foiz/Summa/O'quvchi soni/Oylik), rasm, Telegram chat ID, lavozim.
- **Kurs**: nomi, narx, darslar soni, rang, modullar.
- **To'lov**: summa, sana, usul (naqd/plastik/bank), guruh, o'qituvchi, teglar, izoh, xodim.
- **Kassa harakati**: pul olish/qo'yish, konvert (naqd↔bank↔plastik), summa, sabab.
- **Xarajat**: sabab, tur, sana, summa, xodim, to'lov usuli, qayerdan olingan; o'zgaruvchi/o'zgarmas; reja.
- **Chegirma**: guruh, miqdor, summa/foiz, oylar oralig'i, o'qituvchi ulushiga ta'siri.
- **Imtihon shabloni**: nomi, o'tish bali, tangalar, umumiy bal, bo'limlar, chegirma/mukofot.
- **Sabablar**: o'quvchi kelmaganda, aktivdan/sinovdan/muzlatilgandan o'chirilganda, sinovga qaytarilganda, muzlatilganda, lid o'chirilganda, guruhdan o'chirishda.

## 4. Lavozim ruxsatlari (199 ta)
Har bir lavozim uchun checkbox. Ruxsatlar bo'lim bo'yicha «kira olsin / ko'ra olsin / qo'sha olsin / o'zgartira olsin / o'chira olsin» shaklida. To'liq ro'yxat 6-bo'limda.

## 5. Ilova A: sahifama-sahifa, har tugma
Belgilar: **Tugma** → nima bo'ladi. `modal #id` oyna ochiladi, `server:` serverda amal bajariladi, `js:` sahifada funksiya ishlaydi, `→ url` boshqa sahifaga o'tadi. «‹qatordagi element›» jadval qatoridagi (har talaba yoki lid uchun) tugmani bildiradi.

### Har sahifada bor (umumiy qism)
- Yuqori panel: bo'limlar bo'yicha qidiruv (Ctrl+K), filial tanlash, «Old version», Bildirishnomalar, Chat, profil (parolni o'zgartirish, chiqish). O'ng panel: Dars jadvali, Bildirishnomalar, Vazifalar.
- Global modal #sidebar_search_overlay «Esc Hech narsa topilmadi ↑↓ harakatlanis»: Bo'lim nomini yozing... (text)
- Global modal #bhCallModal «Bog'lanish holati Natijani tanlang Ko'ta»: Izoh / eslatma (textarea)
- Global modal #hisoNoteModal «? Izoh / vazifa qo'shish Izoh / matn Vaz»: Izoh / matn (textarea)
- Global modal #edit_kashalok_global «Narx Bekor qilish Saqlash»: Narx (number)
- Global modal #global_chegirma_create «Chegirma qilish»: Guruhni tanlang (select): Guruhni tanlang; Miqdori (text); Turi (select): Summa / Foiz; Foiz (text); Boshlanish sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Tugash sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Chegirma o'qituvchi ulushiga ta'sir qiladimi? (select): ‹ro'yxat bazadan›; Izoh (textarea)
- Global modal #jm «Dars jadvaliExcelga eksportYopishEscGori»: Guruh, kurs yoki o'qituvchi… (text); ? (select); ? (select); Kunlik darslar soni (number)

### Dashboard  `/admin`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - ? (select): Tashkent Topexpert Technikum / Face 1
- Tugmalar (bosilganda):
  - **Bugun** → server: setActiveRange('today')
  - **Haftalik** → server: setActiveRange('week')
  - **Oy** → server: setActiveRange('month')
  - **Dan - gacha** → server: setActiveRange('period')
  - **Keshni yangilash**
  - **Yangilangan: 21:45 (1 daqiqa avval)** → server: refreshCard
  - **Yangi lid**
  - **Yaratilgan vaqt** → server: setDateFilter('created_at')
  - **Tanlangan sana bo'yicha** → server: setDateFilter('sana')
  - **Batafsil** → modal #groups_count_by_course_statistics_modal
  - **Batafsil** → modal #students_count_by_course_statistics_modal
  - **Active o'quvchilar** → server: setRatingType('students')
  - **Kirim (tushum)** → server: setRatingType('income')
  - **Sotuv konversiyasi** → server: setRatingType('sales_conversion')
  - **Batafsil** → modal #teachers_rating_details_modal; server: $emitTo('v2.dashboard.teachers-rating-details-modal', 'openM
  - **Oldingi yil** → server: setYear(2025)
  - **Keyingi yil** → server: setYear(2027)

### Talabalar  `/admin/students`
- Sarlavhalar/bloklar: Talabalar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism (search)
  - Telefon (tel)
  - ? (select):  / 101-guruh | Ona tili / 1-guruh | Biologiya / 1-guruh | Ingliz tili / 1-guruh | Kimyo / 1-guruh | Matematika / 1-guruh | Rus tili / 1-guruh | Tarix
  - ? (select): Qarzdor talabalar / Chegirma berilgan talabalar / Sinov darsidagi talabalar / Aktiv talabalar / Muzlatilgan talabalar / Guruhi ko'p talabalar / Guruhi mavjud emas / Teg biriktirilmagan
  - Barcha talabalar (textarea)
  - ? (select): Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash / Marketing
  - Kurs bo'yicha (textarea)
  - ? (select): ‹ro'yxat bazadan›
  - Ota-ona raqami (tel)
  - pagination_count (select): 20 tadan / 50 tadan / 100 tadan
- Tugmalar (bosilganda):
  - **Aktiv talabalar hisoboti** → modal #show_statistics; js: show_statistika_for_students()
  - **Exceldan import qilish** → modal #importStudent; server: $emit('importStudentClear')
  - **Excel** → server: exportExcel
  - **Filterlarni sozlash** → js: filter_open()
  - **Yangi talaba qo'shish** → modal #add_student
  - **Filtrlar** → js: toggleStudentFilterPanel()
  - **Filtrlarni tozalash** → server: clearFilter()
  - **on** → js: checkAll(this)
  - **Talaba** → server: sortAz('az')
  - **Balansni yangilash** → js: window.livewire.emit('reCalculate')
  - **SMS** → modal #send_sms_students; js: send_sms_to_students()
  - **Botga xabar** → modal #send_sms_to_telegram; js: send_bot_sms_to_students()
  - **‹qatordagi element›** → js: globalCall(tel)
  - **‹qatordagi element›** → js: openStudentGroupDetails(id)
  - **Talaba amallari**
  - **Oldingi sahifa** → server: previousPage
  - **‹qatordagi element›** → server: gotoPage(2)
- Menyu «…»:
  - Tahrirlash → js: openEditModal(id)
  - SMS → js: sendSms(id)
  - O'chirish → js: deleteStudent(id)
- Modal #add_student «Yangi talaba qo'shish»: FISH (text); Telefon raqam (text); Tug'ilgan sana (text); Erkak (radio); Ayol (radio); Teglar (select); Teglar (textarea); Manzili (textarea); Otasi (text); Onasi (text); Izoh (textarea); Foydalanuvchi nomi (text); AA[id] (text); example@gmail.com (email); Guruhni tanlang (select): ; ******** (password) — [Yopish, Saqlash]
- Modal #edit_student «Talabani tahrirlash»: FISH (text); Telefon raqam (text); Tug'ilgan sana (text); Erkak (radio); Ayol (radio); Manzili (textarea); Otasi (text); Onasi (text); Izoh (textarea); Foydalanuvchi nomi (text); AA[id] (text); example@gmail.com (email); ******** (password) — [Yopish, Saqlash]
- Modal #send_sms «Sms jo'natish»: ? (select): talabaga / ota-onaga / qo'shimcha raqamiga; ? (textarea); Botga ham yuborilsin (checkbox) — [Yopish, Jo'natish]
- Modal #send_sms_students «Sms jo'natish»: ? (select): talabaga / ota-onaga / qo'shimcha raqamiga; ? (textarea) — [Yopish, Jo'natish]
- Modal #send_sms_to_telegram «Botga SMS yuborish»: ? (select): talabaga; Yuboruvchi: LC-UP (textarea) — [Jo'natish, Yopish]
- Modal #importStudent «Exceldan yuklash»: ? (select): LC-UP / Modme / EduTizim; ? (select): Group / Student / Tolovlar; ? (file) — [O'chirish, Bekor qilish, Saqlash]
- Modal #show_statistics «Aktiv talabalar hisoboti Yanvar Fevral Mart A»: ? (select): Yanvar / Fevral / Mart / Aprel / May / Iyun / Iyul / Avgust; ? (select): 2026 / 2025 / 2024

### Guruhlar  `/admin/groups`
- Sarlavhalar/bloklar: Guruhlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Guruh nomi (search)
  - ? (select): Bank ishi / Biologiya / Dasturlash / Ingliz tili / Kimyo / Kompyuter Grafikasi va Dizayn / Marketing / Matematika
  - Kurs bo'yicha (textarea)
  - ? (select): ‹ro'yxat bazadan›
  - dayFilter (select): Dars kunlari / Toq kunlar / Juft kunlar
  - ? (select):  / 2-qavat 4-xona / 2-qavat 1-xona / 2-qavat 1/10 / 2-qavat 10-xona / 2-qavat 11-xona / 2-qavat 14-xona / 2-qavat 15-xona
  - byDay (select): Dars vaqti / Tushlikkacha / Tushlikdan so'ng
  - ? (select): 101-guruh   [guruh] / 102-guruh   [guruh] / 103-guruh   [guruh] / 104-guruh   [guruh] / 105-guruh   [guruh] / 106-guruh   [guruh] / 107-guruh   [guruh] / 108-guruh   [guruh]
  - Teglar bo'yicha (textarea)
  - perPage (select): 20 tadan / 50 tadan / 100 tadan
- Tugmalar (bosilganda):
  - **Filtr va ustunlarni sozlash** → js: openGroupIndexSettings()
  - **Yangi guruh qo'shish** → modal #add_guruh; js: clear5()
  - **Filtrlar** → js: toggleGroupFilterPanel()
  - **Filtrlarni tozalash** → server: clearFilter()
  - **Guruh amallari**
  - **Oldingi sahifa** → server: previousPage
  - **‹qatordagi element›** → server: gotoPage(2)
  - **Keyingi sahifa** → server: nextPage
- Menyu «…»:
  - Tahrirlash → server: openEditModal(25401)
  - O'chirish → js: deleteGroup(25401)
- Modal #add_guruh «Yangi guruh qo'shish»: Guruh nomi (text); Kurs (select): Kursni tanlang / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash; Guruh narxi (text); Xona (select): Xonani tanlang / 2-qavat 4-xona / 2-qavat 8-xona / 2-qavat 11-xona / 2-qavat 14-xona / 2-qavat 15-xona / 2-qavat 16-xona / 2-qavat 9-xona; Dushanba (checkbox); Seshanba (checkbox); Chorshanba (checkbox); Payshanba (checkbox); Juma (checkbox); Shanba (checkbox); Yakshanba (checkbox); Toq kunlar (radio); Juft kunlar (radio); Boshqa (radio); Boshlanish vaqti (select): __:__ / 08:30 / 08:35 / 08:40 / 08:45 / 08:50 / 08:55 / 09:00; Tugash vaqti (select): __:__ / 08:30 / 08:35 / 08:40 / 08:45 / 08:50 / 08:55 / 09:00; Boshlanish sanasi (text); O'qituvchi (select): ‹ro'yxat bazadan›; O'qituvchi maoshi (text); Maosh turi (select): Maosh turini tanlang / Foiz / Summa / O'quvchi soni; Telegram Chat ID (text); offline (radio) — [Yopish, Saqlash]
- Modal #edit_guruh «Tahrirlash»: Guruh nomi (text); Kurs (select): Kursni tanlang; Guruh narxi (text); Yangi kurs boshlanish sanasi (text); Xona (select): Xonani tanlang; Dushanba (checkbox); Seshanba (checkbox); Chorshanba (checkbox); Payshanba (checkbox); Juma (checkbox); Shanba (checkbox); Yakshanba (checkbox); Boshlanish vaqti (select): __:__ / 08:30 / 08:35 / 08:40 / 08:45 / 08:50 / 08:55 / 09:00; Tugash vaqti (select): __:__ / 08:30 / 08:35 / 08:40 / 08:45 / 08:50 / 08:55 / 09:00; Boshlanish sanasi (text); O'tilgan darslar soni (number); Telegram Chat ID (text); offline (radio); online (radio); Izoh (textarea) — [O'qituvchi qo'shish, Yopish, Tahrirlash]
- Modal #delete_teacher «O'qituvchini guruhdan o'chirish»: ? (select); yil/oy/kun (text) — [Yopish, Saqlash]
- Modal #remove_teacher «O'qituvchini guruhdan o'chirish»: yil/oy/kun (text) — [Yopish, Saqlash Saqlash...]
- Modal #add_teacher_to_group «O'qituvchi qo'shish»: O'qituvchi (select): O'qituvchini tanlang — [Bekor qilish, Saqlash]
- Modal #edit_teacher_in_group «Maoshni tahrirlash»: O'qituvchi maoshi (number); Maosh turi (select): Maosh turini tanlang / Foiz / Summa / O'quvchi soni — [Bekor qilish, Saqlash]

### O'qituvchilar  `/admin/teachers`
- Sarlavhalar/bloklar: O'qituvchilar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism orqali qidirish (text)
  - Telefon raqam orqali qidirish (number)
  - ? (select): Maosh turi bo'yicha / Foiz / Summa / O'quvchi soni
  - ? (select):  / Biriktirilmagan / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅
  - T/R (checkbox)
- Jadval ustunlari: T/R | O'QITUVCHI ▲ | TELEFON | GURUH | O'QUVCHI | ISH HAQI
- Tugmalar (bosilganda):
  - **Filtr va ustunlar** → js: openTeacherIndexSettings()
  - **Sms jo'natish** → modal #send_sms_teachers; js: send_sms_to_teachers()
  - **+ Yangi o'qituvchi qo'shish** → modal #add_worker
  - **Tozalash** → js: clearTeacherFilter()
  - **on** → js: checkAll(this)
  - **O'QITUVCHI ▲** → server: sort('name')
  - **O'QUVCHI** → server: sort('students')
  - **ISH HAQI** → server: sort('sallary')
  - **‹qatordagi element›** → js: globalCall(tel)
  - **[ikon fa fa-chevron-left]** → server: previousPage
  - **‹qatordagi element›** → server: gotoPage(1)
  - **[ikon fa fa-chevron-right]** → server: nextPage
- Modal #add_worker «Yangi o'qituvchi qo'shish»: FISH * (text); Telefon raqam * (text); •••••••• (password); Tug'ilgan sana (text); Ish haqi * (text); Maosh turi * (select): Foiz / Summa / O'quvchi soni / Oylik maosh; ? (file); Telegram chat ID (text); Izoh (textarea) — [O'chirish, Yopish, Saqlash]
- Modal #edit_worker «Tahrirlash»: FISH * (text); Telefon Raqam * (text); Tug'ilgan Sana (text); ? (file); Ish Haqi * (text); Maosh Turi * (select): Foiz / Summa / O'quvchi soni / Oylik maosh; Telegram chat ID (text); Izoh (textarea); Yangi parol qo'shish (password) — [+ Parolni Tahrirlash, Yopish, Saqlash]
- Modal #send_sms_teachers «Sms jo'natish»: ? (textarea) — [Yopish, Jo'natish]
- Modal #add_supporter «Fanga o'qituvchi biriktirish»: O'qituvchilar (select): O'qituvchini tanlang — [Bekor qilish, Saqlash]
- Modal #edit_supporter «Tahrirlash»: O'qituvchi (text) — [Bekor qilish, Saqlash]
- Modal #register_student «Ro'yxatdan o'tgan talabalar»: Dan - gacha (text)
- Modal #exclude_times_modal «Istisno vaqtlarini belgilash»: O'qituvchi (text); Sana (select): Tanlang...; Dan (text); gacha (text) — [Bekor qilish, Saqlash]

### Kassa  `/admin/kassa`
- Sarlavhalar/bloklar: O'tkazmalar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan (text)
  - Gacha (text)
  - byType (select): Tur bo'yicha / Pul olish / Pul qo'yish / Kassadagi pulni hisobga o'tkazish / Konvert
- Jadval ustunlari: T/R | SANA | NARX | XODIM | TURI | SABAB
- Tugmalar (bosilganda):
  - **[ikon fa-solid fa-eye]** → js: toggleKassaSums('left')
  - **↗ batafsil** → js: batafsil('kirim')
  - **‹qatordagi element›** → js: kassadan_pulni_otkaz(id)
  - **Tozalash** → server: clearFilter
- Modal #create_kassa «Pul olish yoki qo'yish»: Tanlang... (select): Pul olish / Pul qo'yish; Tanlang... (select): Naqd / Bank / Plastik; Narx (text); Sabab (textarea) — [Bekor qilish, Saqlash]
- Modal #create_konvert «Pul olish yoki qo'yish»: Qaysidan (select): Naqd / Bank / Plastik; Qayerga (select): Naqd / Bank / Plastik; Narx (text); Sabab (textarea) — [Bekor qilish, Saqlash]
- Modal #edit_kassa «Tahrirlash»: Tanlang... (select): Pul olish / Pul qo'yish; Narx (text); Sabab (textarea) — [Bekor qilish, Saqlash]
- Modal #chiqim_create «Yangi xarajat qo'shish»: Sabab (textarea); Bo'limni tanlang (select): Bo'limni tanlang / Bank xarajatlari / Texnik bo'lim / HR bo'limi / Marketting bo'limi / O'quv bo'limi / Moliya bo'limi / Sotuv bo'limi; Narx (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Sana (text); Xodimni tanlang (select): ‹ro'yxat bazadan› — [Bekor qilish, Saqlash]

### To'lovlar  `/admin/tolovlars`
- Sarlavhalar/bloklar: To'lovlar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism orqali qidirish (search)
  - Dan - gacha (text)
  - byTeacher (select): ‹ro'yxat›
  - byWorker (select): ‹ro'yxat›
  - byCourse (select): Kurs bo'yicha / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash
  - ? (select):  / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅ / 103-guruh | Kimyo ✅
  - ? (select): ‹ro'yxat bazadan›
  - To'lov turi  bo'yicha (textarea)
  - byTolovType (select): To'lov turi: Barchasi / To'lov / Qaytarish / Qo'shimcha to'lov
  - byCount (select): Sotuv holati bo'yicha / Yangi sotuv / Qayta sotuv
  - byDay (select): Kun bo'yicha / Tushlikkacha / Tushlikdan so'ng
  - filter_time_type (select): To'lov yaratilgan vaqt bo'yicha / Sana bo'yicha filterlash
  - Teglar bo'yicha (textarea)
  - Chegirma berilgan talabalar (checkbox)
- Tugmalar (bosilganda):
  - **To`lovlar hisoboti** → modal #show_statistics; js: show_statistika_for_tolovlars('created_at')
  - **Excelga olish** → server: openExportModal
  - **To'lov qilish** → modal #payment; js: clearModalPayment()
  - **Filtrlar** → js: tlToggleFilters()
  - **Sana** → server: sortBy('sana')
  - **FISH** → server: sortBy('name')
  - **Narx** → server: sortBy('summa')
- Modal #payments_export_modal «Eksport ustunlari»: Hammasini tanlash (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox); FISH (checkbox) — [Bekor qilish, Eksport]
- Modal #payment_edit «Tahrirlash»: Guruhni tanlang * (select): ‹ro'yxat bazadan›; Talaba * (select): Avval guruhni tanlang; Naqd pul (radio); Plastik karta (radio); Bank hisobi (radio); Narx * (text); Sana * (text); Izoh (textarea) — [Bekor qilish, Saqlash]

### Qo'shimcha daromadlar  `/admin/daromadlar`
- Sarlavhalar/bloklar: Daromadlar · Daromadlar ro'yhati
- Tablar: Daromadlar · Mahsulotlar · Mahsulot turi · Buyurtmalar · Xaridorlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - yil/oy/kun (text)
  - ? (select): 
  - ? (select): Naqd pul / Plastik karta / Bank hisobi
  - To'lov usuli (textarea)
  - ? (select): 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅ / 103-guruh | Kimyo ✅ / 103-guruh | Bio✅
  - ? (select): ‹ro'yxat bazadan›
  - Ism orqali qidirish (text)
  - Sahifada (number)
- Tugmalar (bosilganda):
  - **Daromadlar** → → #daromad
  - **Mahsulotlar** → js: openProductPane()
  - **Mahsulotlar** → → #bolimlar
  - **Mahsulot turi** → js: openProductCategoryPane()
  - **Mahsulot turi** → → #product_category
  - **Buyurtmalar** → js: openOrderPane()
  - **Buyurtmalar** → → #orders
  - **Xaridorlar** → → #xaridorlar
  - **Tozalash** → js: clearFilter()
  - **Yangi daromad qo'shish** → modal #daromad_create; js: const_clearModal()
  - **Excelga eksport qilish** → server: exportExcel
- Modal #order_create «Yangi buyurtma berish»: ? (select); Mahsulotni tanlang (textarea); Izoh (textarea); ? (checkbox) — [Bekor qilish, Saqlash]
- Modal #order_edit «Tahrirlash»: ? (select); Mahsulotni tanlang (textarea); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #order_accept «Buyurtmani qabul qilish»: Kirim sanasi (text) — [Bekor qilish, Qabul qilish]
- Modal #daromad_create «Yangi daromad qo'shish»: Mahsulotlar (select): Mahsulotni tanlang; Narx (text); Qidirish (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi; Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #daromad_edit «Tahrirlash»: Mahsulotlar (select); Narx (text); Maosh turini tanlang (select): Naqd pul / Plastik karta / Bank hisobi; Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #bolim_create «Yangi mahsulot qo'shish»: Nomi (text); Narx (text); Tangalar (number); Holati (select): Sotuvga chiqarish / Sotuvda ko'rinmaydi; Yaratilgan vaqti (text); Soni (number); Dona tannarxi (text); Kurslar (select): Kursni tanlang / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash; Mahsulot turi (select): Tanlang...; ? (file); Face 1 (checkbox); Izoh (textarea) — [O'chirish, Bekor qilish, Saqlash]
- Modal #bolim_edit «Tahrirlash»: Nomi (text); Narx (text); Tangalar (number); Holati (select): Sotuvga chiqarish / Sotuvda ko'rinmaydi; Yaratilgan vaqti (text); Kurslar (select): Kursni tanlang; Mahsulot turi (select): Tanlang...; ? (file); Izoh (textarea) — [O'chirish, Bekor qilish, Saqlash]
- Modal #daromad_type_create_edit «Mahsulot turi qo'shish»: Nomi (text); Face 1 (checkbox) — [Bekor qilish, Saqlash]

### Xarajatlar  `/admin/qoshima-chiqimlars`
- Sarlavhalar/bloklar: O'zgaruvchi xarajatlar · O'zgaruvchi xarajatlar
- Tablar: O'zgaruvchi xarajatlar · O'zgarmas xarajatlar · Xarajat turlari · Xarajatlarni rejalashtirish · Boshqa xodimlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Sabab bo'yicha (text)
  - ? (select): ‹ro'yxat bazadan›
  - ? (select): Qayerdan olinganligi / kassa / hisob
- Jadval ustunlari: T/R | SABAB | XARAJAT TURLARI | Sana | NARX | Xodim | To'lov usuli | Qayerdan olinganligi
- Tugmalar (bosilganda):
  - **O'zgaruvchi xarajatlar** → → #contact_all
  - **O'zgarmas xarajatlar** → → #contact_groups
  - **Xarajat turlari** → → #category_expenses
  - **Xarajatlarni rejalashtirish** → → #plan_expenses
  - **Boshqa xodimlar** → → #boshqa_hodimlar
  - **Yangi xarajat qo'shish** → modal #chiqim_create; js: window.livewire.emitTo('chiqimlar.chiqim-create-livewire','c
  - **Tozalash** → js: clearFilter()
  - **Excelga eksport qilish** → → https://topex-school.lc-up.com/admin/excel/export_from_expenses?byWork
  - **Tozalash** → js: clearFilterForPlanned()
- Modal #const_chiqim_create «Yangi xarajat qo'shish»: Sabab (textarea); Bo'limni tanlang (select): Bo'limni tanlang / Bank xarajatlari / Texnik bo'lim / HR bo'limi / Marketting bo'limi / O'quv bo'limi / Moliya bo'limi / Sotuv bo'limi; Narx (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi — [Bekor qilish, Saqlash]
- Modal #chiqimlar_edit «Tahrirlash»: Sabab (textarea); Bo'limni tanlang (select): Bo'limni tanlang / Bank xarajatlari / Texnik bo'lim / HR bo'limi / Marketting bo'limi / O'quv bo'limi / Moliya bo'limi / Sotuv bo'limi; Xodimni tanlang (select): ‹ro'yxat bazadan›; Narx (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Sana (text) — [Bekor qilish, Saqlash]
- Modal #const_chiqimlar_edit «Tahrirlash»: Sabab (textarea); Bo'limni tanlang (select): Bo'limni tanlang / Bank xarajatlari / Texnik bo'lim / HR bo'limi / Marketting bo'limi / O'quv bo'limi / Moliya bo'limi / Sotuv bo'limi; Narx (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi — [Bekor qilish, Saqlash]
- Modal #create_room «Bo'lim qo'shish»: Nomi (text); Barcha filiallarda ko'rinsin (checkbox) — [Bekor qilish, Saqlash]

### Ish haqi  `/admin/boshqa-ishchilar-maoshlaris`
- Sarlavhalar/bloklar: Ish haqi ro'yhati
- Tablar: Ish haqi · Bonuslar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - ? (select): ‹ro'yxat bazadan›
- Jadval ustunlari: T/R | XODIM | Sana | Yaratilgan vaqt | NARX | TO'LOV USULI | Qayerdan olinganligi | Yaratgan foydalanuvchi | Izoh
- Tugmalar (bosilganda):
  - **Ish haqi hisoboti** → modal #show_statistics; js: window.livewire.emitTo('hisobotlar.teachers.ish-haqi-livewir
  - **Ish haqi qo'shish** → modal #ish_haqi_create; js: clearFromishhaqi()
  - **Tozalash** → js: clearFilter()
  - **Excelga eksport qilish** → → https://topex-school.lc-up.com/admin/excel/export_from_salary?byWorker
- Modal #ish_haqi_create «Ish haqi to'lash»: Qidirish (text); Narx (text); Maosh turini tanlang (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #ish_haqi_edit «Tahrirlash»: Xodimni tanlang (text); Narx (text); Maosh turini tanlang (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #create_bonus «Yangi bonus qo'shish»: Xodim (select): ‹ro'yxat bazadan›; Narx (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #edit_bonus «Tahrirlash»: Xodim (select): ‹ro'yxat bazadan›; Narx (text); To'lov usuli (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]

### Qarzdorlar  `/admin/qarzdorlar`
- Sarlavhalar/bloklar: Qarzdorlar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism yoki telefon raqam (search)
  - searchDate (select): Dan / Dekabr 2025 / Yanvar 2026 / Fevral 2026 / Mart 2026 / Aprel 2026 / May 2026 / Iyun 2026
  - searchDate2 (select): Gacha / Dekabr 2025 / Yanvar 2026 / Fevral 2026 / Mart 2026 / Aprel 2026 / May 2026 / Iyun 2026
  - qcls (select): Qarz sifati bo'yicha / Joriy / Muddati o'tgan / Shubhali / Umidsiz
  - holat (select): Holat bo'yicha / Bog'lanilmagan / Ko'tardi / Ko'tarmadi / Va'da bergan / Bugunga va'da bergan
  - ? (select): ‹ro'yxat bazadan›
  - O'qituvchi bo'yicha (textarea)
  - ? (select):  / Biriktirilmagan / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅
  - byGroupStatus (select): Barcha statuslar / faol / sinov darsida / muzlatilgan / Biriktirilmagan
- Tugmalar (bosilganda):
  - **Tahlil** → server: openAnalytics
  - **Excelga eksport** → server: export
  - **SMS yuborish** → modal #send_sms_students; js: send_sms_to_students()
  - **Filtrlar** → js: qdToggleFilters()
  - **Filtrlarni tozalash** → server: clearFilter()
  - **‹qatordagi element›** → server: setType('all')
  - **on** → js: checkAll(this)
  - **Talaba** → server: sortBy('name')
  - **Balans** → server: sortBy('debt')
  - **Balanslarni qayta hisoblash** → js: window.livewire.emit('reCalculate')
  - **‹qatordagi element›** → js: globalCall(tel)
  - **‹qatordagi element›** → js: openPaymentPromise(id)
  - **Izoh qo'shish** → js: openNoteModal('student', this.dataset.sid, this.dataset.snam
  - **Amallar**
- Menyu «Amallar»:
  - SMS → js: sendSms(id)
  - Qarz to'lash → js: qarzPay(id)
  - Qo'ng'iroq qilish → js: openBhCallFromEl(this)
  - Talaba sahifasi → → https://topex-school.lc-up.com/admin/students/[id]
- Modal #qarz_pay «To'lov qilish»: Guruhni tanlang (select): ‹ro'yxat bazadan›; O'qituvchi (select): Avval guruhni tanlang; Naqd pul (radio); Plastik karta (radio); Bank hisobi (radio); so'm (text); Sana (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #payment_promise «To'lov va'dasi»: Boshqa sana (text); Boshqa sana (textarea) — [Bekor qilish, Bugun 13.12, Ertaga 14.12, 3 kundan keyin 16.12, 1 haftadan keyin 20.12, Va'dani saqlash]
- Modal #qarz_return «Qarzdorlikdan qaytarish»: Sana (text) — [Bekor qilish, Saqlash]

### Ustama va KPI  `/admin/ustama-sozlamalari`
- Sarlavhalar/bloklar: Ustama va KPI
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Ustozlar** → server: setTarget('teacher')
  - **Xodimlar** → server: setTarget('worker')
  - **Support o'qituvchilar** → server: setTarget('support')

### Bonus va jarima  `/admin/bonus-jarima`
- Sarlavhalar/bloklar: Bonus va jarimalar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - ? (select): ‹ro'yxat bazadan›
  - ? (select): Barcha turlar / Faqat bonuslar / Faqat jarimalar
- Tugmalar (bosilganda):
  - **+ Yangi qo'shish** → js: openBonusJarimaAssign('bonus')
  - **Biriktirilganlar (0)** → server: setTab('list')
  - **Turlar (0)** → server: setTab('types')
  - **Tozalash** → server: clearFilters
- Modal #bonus_jarima_assign «Bonus biriktirish × Bonus Jarima Turni tanlan»: ‹ro'yxat bazadan›; ? (text); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #bonus_jarima_type «Yangi tur qo'shish × Bonus Jarima Nomi * Qiym»: Nomi * (text); Qiymat turi (select): Summa (so'm) / Oylikdan %; Summa (so'm) * (text) — [Bekor qilish, Saqlash]

### Umumiy sozlamalar  `/admin/sozlamalars`
- Tablar: Tizim sozlamalari · Ma'lumotlar · Logotip
- Filtrlar/maydonlar:
  - Qidirish (text)
  - chegirma_for_teacher (checkbox)
  - print_after_payment (checkbox)
  - tolovda_sana_tanlansin (checkbox)
  - tolovda_chegirma_berish (checkbox)
  - chegirma_category_required (checkbox)
  - hasAccessMaosh (checkbox)
  - teacher_oz_hisobotini_kora_olsin (checkbox)
  - progol_is_notifiable (checkbox)
  - teacher_view_student_info (checkbox)
  - confirm_lid_by_sms (checkbox)
  - new_debtor_davomat_block_time_show (checkbox)
  - debtor_davomat_block_time_show (checkbox)
  - debtor_baho_block_time_show (checkbox)
  - debtor_student_app_block_time_show (checkbox)
  - min (number)
  - time_table_start_time (select): 06:00 / 06:30 / 07:00 / 07:30 / 08:00 / 08:30 / 09:00 / 09:30
  - time_table_end_time (select): 06:00 / 06:30 / 07:00 / 07:30 / 08:00 / 08:30 / 09:00 / 09:30
- Tugmalar (bosilganda):
  - **Tizim sozlamalari** → modal #tab-settings
  - **Ma'lumotlar** → modal #tab-info
  - **Logotip** → modal #tab-logo

### Lavozimlar  `/admin/roles`
- Sarlavhalar/bloklar: Lavozimlar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Lavozim qo'shish** → modal #add_role; js: emitToCreate()
  - **Y Yordamchi ustoz** → server: openDiv(442, 'local')
  - **M Matematika metadis** → server: openDiv(440, 'local')
  - **K Kasbiy ta'lim mutahasisi** → server: openDiv(415, 'local')
  - **X Xo'jalik mudiri** → server: openDiv(414, 'local')
  - **S Securitty** → server: openDiv(413, 'local')
  - **O O'quv ishlari bo'yicha dilektor o'rin bosari** → server: openDiv(412, 'local')
  - **I Ijrochi dilektor(CEO)** → server: openDiv(411, 'local')
  - **S Sotuv bo'lim boshlig'i** → server: openDiv(408, 'local')
  - **M Moliya bo'lim boshlig'i** → server: openDiv(407, 'local')
  - **H HR** → server: openDiv(405, 'local')
  - **T Tyuror** → server: openDiv(404, 'local')
  - **O O'quv bo'lim boshlig'i** → server: openDiv(403, 'local')
  - **D Direktor** → server: openDiv(402, 'local')
  - **E Exerciser global** → server: openDiv(385, 'global')
  - **D developer global** → server: openDiv(237, 'global')
  - **K Kassir global** → server: openDiv(157, 'global')
  - **C Chop etuvchi global** → server: openDiv(97, 'global')
  - **M Marketolog global** → server: openDiv(28, 'global')
  - **A Adminstrator global** → server: openDiv(10, 'global')
  - **B Buxgalter global** → server: openDiv(9, 'global')
  - **T Teacher global** → server: openDiv(4, 'global')
- Modal #add_role «Lavozim qo'shish»: Lavozim nomi* (text); Ruhsatlarni qidirish (text); Lavozim Qo'sha Olsin (checkbox); Lavozimni O'zgartira Olsin (checkbox); Lavozimni O'chira Olsin (checkbox); Lavozimlar Bo'limiga Kira Olsin (checkbox); Kurs Yarata Olsin (checkbox); Kurslarni O'zgartira Olsin (checkbox); Kurslarni O'chira Olsin (checkbox); Kurslar Bo'limiga Kira Olsin (checkbox); Guruh Qo'sha Olsin (checkbox); Guruh Ma'lumotlarini O'zgartira Olsin (checkbox); Guruh Ichiga Kira Olsin (checkbox); Guruhni O'chira Olsin (checkbox); Guruhlar Bo'limiga Kira Olsin (checkbox); Guruhlarda Imtixon Tashkil Qila Olsin (checkbox); Ma'lum Dars Kunini Boshqa Kunga O'zgartira Olsin (checkbox); Ma'lum Dars Kuniga O'qituvchini Almashtira Olsin (checkbox); Xona Qo'sha Olsin (checkbox); Xona Ma'lumotini O'zgartira Olsin (checkbox); Xonalar Jadvalini Ko'ra Olsin (checkbox); Xona O'chira Olsin (checkbox) — [Hammasini tanlash, Hammasini o'chirish, Bekor qilish, Saqlash]
- Modal #edit_role «Tahrirlash»: Lavozim nomi* (text); Ruhsatlarni qidirish (text); Lavozim Qo'sha Olsin (checkbox); Lavozimni O'zgartira Olsin (checkbox); Lavozimni O'chira Olsin (checkbox); Lavozimlar Bo'limiga Kira Olsin (checkbox); Kurs Yarata Olsin (checkbox); Kurslarni O'zgartira Olsin (checkbox); Kurslarni O'chira Olsin (checkbox); Kurslar Bo'limiga Kira Olsin (checkbox); Guruh Qo'sha Olsin (checkbox); Guruh Ma'lumotlarini O'zgartira Olsin (checkbox); Guruh Ichiga Kira Olsin (checkbox); Guruhni O'chira Olsin (checkbox); Guruhlar Bo'limiga Kira Olsin (checkbox); Guruhlarda Imtixon Tashkil Qila Olsin (checkbox); Ma'lum Dars Kunini Boshqa Kunga O'zgartira Olsin (checkbox); Ma'lum Dars Kuniga O'qituvchini Almashtira Olsin (checkbox); Xona Qo'sha Olsin (checkbox); Xona Ma'lumotini O'zgartira Olsin (checkbox); Xonalar Jadvalini Ko'ra Olsin (checkbox); Xona O'chira Olsin (checkbox) — [Hammasini tanlash, Hammasini o'chirish, Bekor qilish, Saqlash]

### Xodimlar  `/admin/workers`
- Sarlavhalar/bloklar: Xodimlar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism orqali qidirish (text)
  - Telefon raqam orqali qidirish (number)
  - byRole (select): Lavozim / Buxgalter / Adminstrator / Marketolog / Chop etuvchi / Kassir / developer / Exerciser
- Jadval ustunlari: T/R | XODIM ▲ | LAVOZIM | ISH HAQI | FORMA | QO'SHIMCHA MA'LUMOTLAR
- Tugmalar (bosilganda):
  - **+ Xodim qo'shish** → modal #add_worker; js: Livewire.emit('clear')
  - **Tozalash** → js: clearWorkerFilter()
  - **XODIM ▲** → server: sort('name')
  - **ISH HAQI** → server: sort('sallary')
  - **QO'SHIMCHA MA'LUMOTLAR** → server: sort('filled')
  - **‹qatordagi element›** → js: globalCall(tel)

### Xonalar  `/admin/rooms`
- Sarlavhalar/bloklar: Xonalar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | NOMI | Guruhlar | Vaqt
- Tugmalar (bosilganda):
  - **Xona qo'shish** → modal #create_room; js: clearCreateRoom()
- Modal #edit_room «Tahrirlash»: Nomi (text); Xona sig'imi (number) — [Bekor qilish, Saqlash]

### Bayram kunlari  `/admin/bayramlar`
- Sarlavhalar/bloklar: Eslatma: · Bayram kunlari ro'yxati
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Bayram kuni qo'shish** → modal #add_bayram; server: $emit('bayram_creating')
  - **Dashboardga qaytish** → → https://topex-school.lc-up.com/admin
- Modal #add_bayram «Bayram kuni qo'shish»: Nomi* (text); Sana* (text); Balansga ga ta'sir qilsinmi (select): Ha / Yo'q; Tashkent Topexpert Technikum (checkbox); Face 1 (checkbox) — [Bekor qilish, Saqlash]
- Modal #edit_bayram «Tahrirlash»: Nomi* (text); Sana* (text); Balansga ga ta'sir qilsinmi (select): Ha / Yo'q; Tashkent Topexpert Technikum (checkbox); Face 1 (checkbox) — [Bekor qilish, Saqlash]

### Chek sozlama  `/admin/print`
- Sarlavhalar/bloklar: Chek sozlamalari · Chek ko'rinishi · Topex school
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | NOMI
- Tugmalar (bosilganda):
  - **Tahrirlash** → js: createEditCheck()

### To'lov turlari  `/admin/payment_types`
- Sarlavhalar/bloklar: Mavjud To'lov turlari
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | NOMI | TURI | HOLATI | HARAKATLAR
- Tugmalar (bosilganda):
  - **To'lov turi qo'shish** → js: openPaymentTypeCreateModal()
  - **To'lov turi qo'shish**
- Modal #create_tag_form «To'lov turi qo'shish»: Nomi* (text) — [Yopish, Saqlash]

### Sabablar  `/admin/sabab`
- Sarlavhalar/bloklar: Sabab sozlamalari
- Tablar: Sozlamalar · O'quvchi kelmaganda · Activedan o'chirilganda · Sinovdan o'chirilganda · Muzlatilgandan o'chirilganda · Sinovga qaytarilganda · Muzlatilganda · Lid o'chirilganda · Guruhdan o'chirish
- Filtrlar/maydonlar:
  - Qidirish (text)
  - O'quvchi kelmaganda (kelmaganlik) sababini belgila (checkbox)
  - O'qituvchi davomat qilganda sabab qo'sha olsin (checkbox)
  - Active talaba o'chirilganda sabab belgilash (checkbox)
  - Sinovdagi talaba o'chirilganda sabab belgilash (checkbox)
  - Muzlatilgan talaba o'chirilganda sabab belgilash (checkbox)
  - Talaba sinov darsiga qaytarilganda sabab belgilash (checkbox)
  - Talaba muzlatilganda sabab belgilash (checkbox)
  - Lid o'chirilganda sabab belgilash (checkbox)
  - Guruh o'chirilganda sabab belgilash (checkbox)
- Tugmalar (bosilganda):
  - **Sozlamalar** → → #settingSabab
  - **O'quvchi kelmaganda** → → #oquvchiKelmaganda
  - **Activedan o'chirilganda** → → #active_sabab
  - **Sinovdan o'chirilganda** → → #sinov_sabab
  - **Muzlatilgandan o'chirilganda** → → #muzlatilgan_sabab
  - **Sinovga qaytarilganda** → → #return_sinov_sabab
  - **Muzlatilganda** → → #return_muzlatilgan_sabab
  - **Lid o'chirilganda** → → #lid_deleted_sabab
  - **Guruhdan o'chirish** → → #group_deleted_sabab
- Modal #group_sabab_create «Yangi sabab kiritish»: Sabab (textarea); Rang (color); O'qituvchi aybdorligi (number); Administrator aybdorligi (number) — [Bekor qilish, Saqlash]
- Modal #group_sabab_edit «Tahrirlash»: Sabab (textarea); Rang (color); O'qituvchi aybdorligi (number); Administrator aybdorligi (number) — [Bekor qilish, Saqlash]
- Modal #davomat_sabab_create «Yangi sabab kiritish»: Sabab (textarea); Rang (color); Talaba balansiga ta'sir qilsinmi? (checkbox); O'qituvchi ulushini cheklash (checkbox) — [Bekor qilish, Saqlash]
- Modal #davomat_sabab_edit «Tahrirlash»: Sabab (textarea); Rang (color); Talaba balansiga ta'sir qilsinmi? (checkbox); O'qituvchi ulushini cheklash (checkbox) — [Bekor qilish, Saqlash]

### Teglar  `/admin/tags`
- Sarlavhalar/bloklar: Mavjud Teglar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - ? (select): Barchasi / Guruhlar / Talabalar / Kurslar / Lidlar / Mashqlar / Eslatma && Vazifa / To'lovlar
- Jadval ustunlari: T/R | NOMI | TURI | HARAKATLAR
- Tugmalar (bosilganda):
  - **Teg qo'shish** → js: openTagCreateModal()
  - **Teg qo'shish**
  - **Tahrirlash** → js: editTag(1262)
  - **O'chirish** → js: deleteTag(1262)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Chegirma turlari  `/admin/chegirma-categories`
- Sarlavhalar/bloklar: Chegirma kategoriyalari
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | NOMI | SUMMA | CHEGIRMA O'QITUVCHI ULUSHIGA TA'SIR QILADIMI? | Sana
- Tugmalar (bosilganda):
  - **Qo'shish** → js: chegirmaCategoryCreate()
- Modal #chegirma_category_create «Qo'shish - Chegirma kategoriyasi»: Nomi (text); Summa (number); Chegirma o'qituvchi ulushiga ta'sir qiladimi? (select): ‹ro'yxat bazadan› — [Bekor qilish, Saqlash]
- Modal #chegirma_category_edit «Tahrirlash - Chegirma kategoriyasi»: Nomi (text); Summa (number); Chegirma o'qituvchi ulushiga ta'sir qiladimi? (select): ‹ro'yxat bazadan› — [Bekor qilish, Saqlash]

### Kurslar  `/admin/fans`
- Sarlavhalar/bloklar: Kurslar ro'yhati
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Kurs qo'shish** → modal #add_course; server: $emit('course_createing')
- Modal #add_modul «Modullar biriktirish»: Ingliz tili (checkbox); Rus tili | словосочетание (checkbox); Matematika AST (checkbox); Tarix | DTM (checkbox); Dizayn va Dasturlash |Photoshop dasturi (checkbox); Matematika | IDC (checkbox); Ingliz tili | Beginner (checkbox); 2. Kimyo |Organika 1-qism (checkbox); Ona tili | Morfologiya (checkbox); Ona tili | Fonetika (checkbox); Ona tili | Leksikologiya (checkbox); Ona tili | Sintaksis (checkbox); Ona tili | Tinish belgilari (checkbox); Ona tili | Morfemika (checkbox); Biologiya | Botanika (checkbox); Biologiya | Zoologiya (checkbox); Biologiya | Odam va uning salomatligi (checkbox); Biologiya | Sitologiya va Genetika asoslari (checkbox); Biologiya | Biosfera (checkbox); Ingliz tili | Elementary (checkbox); 4.Kimyo|Organika 2-qism (checkbox); 3.Kimyo|Anorganika 2 -qism (checkbox) — [Yopish, Saqlash]
- Modal #add_course «Kurs qo'shish»: Nomi (text); Narx (text); O'tilgan darslar soni (number); Rang (color) — [Bekor qilish, Saqlash]

### Daraja testi  `/admin/level-test`
- Sarlavhalar/bloklar: Daraja imtihoni yo'nalishlari
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Yangi yo'nalish qo'shish** → modal #direction_create_edit_modal
- Modal #direction_create_edit_modal «Yangi yo'nalish qo'shish»: Nomi (text) — [Yopish, Saqlash]
- Modal #level_link_modal «Havolani nusxalash —»: Lid formani tanlang (select): Lid formani tanlang; Havola amal qilish muddati (select): 1 kun / 1 hafta / 15 kun / 20 kun / 1 oy / Cheksiz — [Yopish, Havolani nusxalash]

### Ballar & Tangalar  `/admin/davomatlar`
- Sarlavhalar/bloklar: Baholash tizimi · Har bir baho uchun tangalar soni · Darsda ishtiroki uchun tangalar soni
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Minimum ball (number)
  - Maximum ball (number)
  - Faqat raqamda (number)
  - O'qituvchi tanga bera olsin (checkbox)
  - teacher_give_coin_count (number)
  - Soni (number)
  - Oy kuni (number)
  - Tangalar (number)
- Jadval ustunlari: SABAB | TANGALAR | KRISTALL
- Jadval ustunlari: # | SONI
- Tugmalar (bosilganda):
  - **Saqlash** → js: saveMaxMinPoint()
  - **Saqlash** → server: saveCoins
  - **Saqlash** → server: saveAttandanceCoins
  - **O'chirish** → server: deleteAttandanceCoins
  - **Yangi sabab kiritish** → modal #reason_create_edit_modal
  - **Saqlash** → server: coinSettingSave
  - **Qo'shish** → server: addCoinCounter
  - **Saqlash** → server: save
- Modal #reason_create_edit_modal «Yangi sabab kiritish»: Nomi (text); Tangalar (number); Kristall (number) — [Yopish, Jo'natish]

### Imtihon shablonlar  `/admin/imtixons/shablons`
- Sarlavhalar/bloklar: Imtihon shablonlar ro'yxati
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/r | Nomi | Holati | Baho | O'tish bali | Tangalar | Bo'limlar/Bal | Chegirmalar
- Tugmalar (bosilganda):
  - **Imtihon shablon yaratish** → js: createShablon()
- Modal #add_shablon «Imtihon shablon yaratish»: Nomi (text); O'tish bali (number); Tangalar (number); Umumiy bal (number); Biriktirilgan oydagi baholar inobatga olinsin (checkbox) — [Bekor qilish, Saqlash]
- Modal #edit_shablon «Tahrirlash»: Nomi (text); O'tish bali (number); Coins (number); Umumiy bal (number); Biriktirilgan oydagi baholar inobatga olinsin (checkbox) — [Bekor qilish, Saqlash]

### Sms sotib olish  `/admin/buysms`
- Sarlavhalar/bloklar: Smslarni eskiz.uz saytidan ham sotib olishinigiz mumkin.
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Smsni ishlatish bo'yicha yo'riqnoma** → modal #sms_yoriqnoma
  - **‹qatordagi element›** → → https://my.eskiz.uz/invite/c62760b5-3dbf-424f-b006-[id]b5982b
  - **Sms sotib olish** → modal #buy_sms_modal
  - **Hozircha sms sotib olinmagan. Xizmatdan foydalanish uchun sm**
- Modal #buy_sms_modal «25,000 so'm Click»: Sms sonini kiriting (number) — [Click]

### Shablonlar  `/admin/shablons`
- Sarlavhalar/bloklar: SMS shablonlar ro'yxati · Tavsif
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | Nomi | IZOH | HOLATI
- Tugmalar (bosilganda):
  - **Shablon yaratish** → js: createShablon()
- Modal #create_shablon «Shablon yaratish»: Nomi* (text); SMS* (textarea) — [Bekor qilish, Saqlash]

### Auto sms  `/admin/auto-sms`
- Sarlavhalar/bloklar: SMS turi · SMS matni: · Yuborilgan sms misoli · Tavsif
- Filtrlar/maydonlar:
  - Qidirish (text)
  - description. (textarea)
- Tugmalar (bosilganda):
  - **Auto sms qo'shish** → js: createAutoSms()
- Modal #create_sms «Yangi avto sms qo'shish»: Turi * (select): Tanlang... / To'lov amalga oshirildi / Talaba guruhga qo'shildi / Talaba darsda ishtirok etmadi / Qarzdorlarga / Birinchi darsga yozilganda / Ish haqi berilganda; Jo'natilish sanasi* (text); SMS xabarnoma* (textarea) — [Bekor qilish, Saqlash]

### Chat sozlamalari  `/admin/student-app/chat-settings`
- Filtrlar/maydonlar:
  - Qidirish (text)

### Oddiy forma  `/admin/forms_simple`
- Sarlavhalar/bloklar: Oddiy forma
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Tahrirlash** → server: startEdit

### Lid formalar  `/admin/forms`
- Sarlavhalar/bloklar: Mavjud formalar
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | NOMI | HARAKATLAR
- Tugmalar (bosilganda):
  - **Forma qo'shish** → js: openFormCreateModal()
  - **Forma qo'shish**
  - **Tahrirlash** → js: openFormCreateModal(745)
  - **O'chirish** → js: deleteForm(745)
  - **Havolani nusxalash** → js: document.getElementById('lid_category_copy_input').value='ht
- Modal #create_lid_form «Formani sozlash»: Sarlavha * (text); ? (file); Forma nomi * (text); * (text); To'ldirish majburiy (checkbox); * (text); To'ldirish majburiy (checkbox); ? (select): Qisqa matn / Telefon raqam / Ota-ona raqami / Qo'shimcha raqam / Uzun matn / Bitta variant tanlash / Bir nechta variant tanlash / Ochiladigan ro'yxat; ? (text); To'ldirish majburiy (checkbox); Tasdiqlash matni * (text); Tasdiqlash matniga qo'shimcha * (textarea); Telegram (text); Instagram (text); Youtube (text); Facebook (text) — [O'chirish, Yangi blok qo'shish, Telegram, Instagram, Youtube, Facebook, Oldingi, Keyingi, Tugatish]

### O'qituvchi formasi  `/admin/forms_teacher`
- Sarlavhalar/bloklar: O'qituvchi formasi
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Tahrirlash** → server: startEdit

### Xodim formalari  `/admin/forms_worker`
- Sarlavhalar/bloklar: Xodim formalari
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **+ Forma qo'shish** → server: createForm

### Referral formalar  `/admin/referral`
- Sarlavhalar/bloklar: Taqiqlangan
- Tugmalar (bosilganda):
  - **Ortga qaytish** → → javascript:history.back()

### Hisob-kitoblar  `/admin/billing`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Sms sonini kiriting (number)
- Tugmalar (bosilganda):
  - **Price List** → modal #price_list_image
  - **To'lovlar tarixi** → modal #center_payment_history
  - **Click** → js: window.livewire.emit( 'setProviderType','click')
- Modal #payme_or_click «LC-UP Xizmatlari va Obuna Rejangizni Tanlang»: Platforma Asosiy Narxi (text); ? (checkbox); Talaba Ilovasi Asosiy Narxi (text); 1 Oylik Reja Standart variant, chegirmasiz. 344 40 (radio); 3 Oylik Reja 3 oyga to'lov qilish orqali 5% chegir (radio); 6 Oylik Reja 6 oyga to'lov qilish orqali 10% chegi (radio); 1 Yillik Reja 12 oyga to'lov qilish orqali 15% che (radio) — [To'lovga O'tish]

### AI integratsiyasi  `/admin/ai-integration`
- Sarlavhalar/bloklar: AI integratsiyasi
- Tablar: Ulanish · Barcha ulanishlar · So'rovlar jurnali
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: ILOVA | RUXSAT | ULANGAN | OXIRGI FOYDALANISH
- Tugmalar (bosilganda):
  - **Nusxalash** → js: navigator.clipboard.writeText(document.getElementById('mcp-u

### Pul oqimi  `/admin/reja-fakt`
- Sarlavhalar/bloklar: Pul oqimi — reja va fakt
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2025 / 2026
- Tugmalar (bosilganda):
  - **Pul oqimi** → server: setSection(1)
  - **Operatsion ko'rsatkichlar** → server: setSection(3)
  - **Faktni yangilash** → server: refreshFacts
  - **‹qatordagi element›** → server: toggleGroup('tolovlar')
  - **Daromadlar ▸ 0 ta** → server: toggleGroup('daromadlar')
  - **Xarajatlar ▸ 8 ta** → server: toggleGroup('xarajatlar')

### Ish haqi ulushi tahlili  `/admin/hisobot/ish_haqi`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - O'qituvchi bo'yicha (text)
- Jadval ustunlari: T/R | O'QITUVCHI BO'YICHA | To'lov miqdori: | O'qituvchi uchun ulush | oylik | Qoldiq
- Jadval ustunlari: T/R | XODIMLAR BO'YICHA | Xodim uchun ulush | oylik | Qoldiq
- Tugmalar (bosilganda):
  - **Tozalash** → server: clear
  - **[ikon fa fa-cloud-download]** → server: export_excel
  - **[ikon fa-solid fa-calculator fa-2x ml-5 ]** → server: $toggle('calc')
  - **Jami tushum: 0**
  - **O'qituvchilar maoshi: 0**
  - **Qoldiq : 0**
  - **Batafsil** → modal #show_statistics; server: $emit('teacher_id_mount',10003,2)
  - **Xodim uchun ulush : 15 500 023**
  - **oylik : 0**

### Xarajatlar tahlili (kategoriya)  `/admin/expense-analysis`
- Sarlavhalar/bloklar: Xarajatlar tahlili
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2022 / 2023 / 2024 / 2025 / 2026 / 2027
  - month (select): Yanvar / Fevral / Mart / Aprel / May / Iyun / Iyul / Avgust
  - filial_id (select): Barcha filiallar / Face 1 / Tashkent Topexpert Technikum
- Tugmalar (bosilganda):
  - **Reja kiritish** → server: openPlan
  - **Solishtirish** → server: openCompare
  - **Eksport** → server: export

### Qo'shimcha daromadlar tahlili  `/admin/additional-income-analysis`
- Sarlavhalar/bloklar: Qo'shimcha daromadlar tahlili
- Filtrlar/maydonlar:
  - Qidirish (text)
  - yil/oy/kun (text)
  - filial_id (select): Barcha filiallar / Face 1 / Tashkent Topexpert Technikum
- Tugmalar (bosilganda):
  - **Reja kiritish** → server: openPlan
  - **Solishtirish** → server: openCompare
  - **Eksport** → server: export

### Chegirmalar tahlili  `/admin/discount-report`
- Sarlavhalar/bloklar: Chegirmalar hisoboti
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2022 / 2023 / 2024 / 2025 / 2026 / 2027
  - month (select): Yanvar / Fevral / Mart / Aprel / May / Iyun / Iyul / Avgust
  - filial_id (select): Barcha filiallar / Face 1 / Tashkent Topexpert Technikum
- Tugmalar (bosilganda):
  - **Solishtirish** → server: openCompare
  - **Eksport** → server: export

### Kurs bo'yicha daromad tahlili  `/admin/course-efficiency`
- Sarlavhalar/bloklar: Kurs bo'yicha daromad tahlili · Kurslar ulushi · Oxirgi 6 oy · Kurslar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2022 / 2023 / 2024 / 2025 / 2026 / 2027
  - month (select): Yanvar / Fevral / Mart / Aprel / May / Iyun / Iyul / Avgust
  - filial_id (select): Barcha filiallar / Face 1 / Tashkent Topexpert Technikum
- Jadval ustunlari: KURS ↕ | GURUHLAR ↕ | O'QUVCHILAR ↕ | O'RTACHA TO'LOV ↕ | DAROMAD ↓ | REJA ↕ | FARQ ↕ | ULUSH ↕
- Tugmalar (bosilganda):
  - **Reja kiritish** → server: openPlan
  - **Solishtirish** → server: openCompare
  - **Eksport** → server: excelExport
  - **KURS ↕** → server: sortBy('name')
  - **GURUHLAR ↕** → server: sortBy('groups')
  - **O'QUVCHILAR ↕** → server: sortBy('students')
  - **O'RTACHA TO'LOV ↕** → server: sortBy('avg')
  - **DAROMAD ↓** → server: sortBy('income')
  - **REJA ↕** → server: sortBy('plan')
  - **FARQ ↕** → server: sortBy('diff')
  - **ULUSH ↕** → server: sortBy('share')

### Ballar hisoboti  `/admin/score-report`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - date_dan (text)
  - date_gacha (text)
  - ? (select):  / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅ / 103-guruh | Kimyo ✅
  - ? (select): Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash / Marketing
  - ? (select): ‹ro'yxat bazadan›
  - ball_range (select): Hammasi / Past ball (1–2) / Baholanmaganlar / 5 ball / 4 ball / 3 ball
  - Ism yoki telefon... (text)
- Jadval ustunlari: T/R | O'QUVCHI | GURUH / USTOZ | OXIRGI BAHO | O'RTACHA | SO'NGGI BAHOLAR | BOG'LANILMAGAN | AMALLAR
- Tugmalar (bosilganda):
  - **−** → server: changeCount('decrease')
  - **‹qatordagi element›** → server: changeCount('increase')
  - **Tozalash** → server: clearFilter
  - **Tahlil grafiklari** → js: bhToggleCharts()
  - **Hammasi** → server: setBallRange('all')
  - **Past ball (1–2)** → server: setBallRange('low')
  - **Baholanmaganlar** → server: setBallRange('ungraded')
  - **Bog'lanilmagan** → server: toggleUncontacted
  - **Bog'lanilmagan** → js: openBhCallFromEl(this)
  - **‹qatordagi element›** → js: openStudentGroupDetails(id)
  - **‹qatordagi element›** → js: openHisoNote(id)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Davomat umumiy hisobot  `/admin/attendance-report`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - date_dan (text)
  - date_gacha (text)
  - ? (select):  / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅ / 103-guruh | Kimyo ✅
  - sabab_id (select): Sababni tanlang / Sababli / Darsga qatnashmadi / 2-paraga keldi / ⚙️ Texnik / tizimiy xato / 📝 Oldindan ogohlantirgan / Sababsiz / 🕒 Kech qolib keldi.
  - group_status (select): Tanlang... / faol / sinov darsida / muzlatish
  - course_id (select): Tanlang... / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash
  - davomat_status (select): Kelmaganlar (1+) / Kelganlar / Belgilanmagan
  - vaqt_status (select): Tanlang... / Tushlikkacha / Tushlikdan so'ng
  - Ism yoki telefon... (text)
- Jadval ustunlari: # | O'QUVCHI | GURUH / USTOZ | AVVALGI DARS | BU OYDA | SABAB | GAPLASHILDIMI | AMALLAR
- Tugmalar (bosilganda):
  - **−** → server: changeCount('decrease')
  - **‹qatordagi element›** → server: changeCount('increase')
  - **Tozalash** → server: clearFilter
  - **Tahlil grafiklari** → server: toggleAnalysis
  - **Bog'lanilmagan** → server: toggleUncontacted
  - **Tahrirlash**
  - **Bog'lanilmagan** → js: openBhCallFromEl(this)
  - **‹qatordagi element›** → js: openStudentGroupDetails(id)
  - **‹qatordagi element›** → js: openHisoNote(id)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Xavfli o'quvchilar  `/admin/risky-students`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - ? (select):  / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅ / 103-guruh | Kimyo ✅
  - ? (select): ‹ro'yxat bazadan›
  - ? (select):  / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash
  - contact_status (select): Hammasi / Gaplashildi / Ko'tarmadi / Bog'lanilmagan
  - date_dan (text)
  - date_gacha (text)
  - Qidirish — ism yoki telefon... (text)
- Jadval ustunlari: # | O'QUVCHI | GURUH / USTOZ | XAVF SABABLARI | DAVOMAT / BALL | GAPLASHILDIMI | AMALLAR
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilter
  - **Tahlil grafiklari** → server: toggleAnalysis
  - **Sozlamalar**
  - **Bog'lanilmagan** → js: openBhCallFromEl(this)
  - **‹qatordagi element›** → js: openStudentGroupDetails(id)
  - **‹qatordagi element›** → js: openHisoNote(id)
  - **‹** → js: window.livewire.find('o4VLCHfhwHIVHFZS7gDE').call('setPage',
  - **‹qatordagi element›** → js: window.livewire.find('o4VLCHfhwHIVHFZS7gDE').call('setPage',
  - **›** → js: window.livewire.find('o4VLCHfhwHIVHFZS7gDE').call('setPage',

### Guruhdan chiqish sabablari  `/admin/group-leavers`
- Sarlavhalar/bloklar: Guruhdan o'chirilgan talabalar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Sana oralig'i (text)
  - ? (select):  / Guruhi mavjud emas / 1-guruh | Biologiya / 2 - A guruh yevro | Ingliz tili (rus) / 102-guruh | Bio✅ / 101-guruh | Biologiya ✅ / 102-guruh | Kimyo ✅ / 101-guruh | kimyo ✅
  - ? (select): ‹ro'yxat bazadan›
  - ? (select): Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash / Marketing
  - Kurs bo'yicha (textarea)
  - last_status (select): Sabab turlari bo'yicha / Faol talaba guruhdan o'chirilganda / Sinovdagi talaba guruhdan o'chirilganda / Muzlatilgan talaba guruhdan o'chirilganda / Guruh arxividan o'chirilgan
  - reason_id (select): Sababi bo'yicha / Guruh o'zgartirdi / 🚶‍♂️‍➡️Ketdi / 📉 Qiziqish yo‘qoldi / 🕒 Vaqti mos kelmadi / 🏥 Sog‘liq sabab tiklanmadi / 🏫 Boshqa markazga o‘tdi / ❌ Davom ettirmaslikka qaror qildi
  - Qidirish — ism yoki guruh... (text)
- Jadval ustunlari: T/R | O'QUVCHI | GURUH / USTOZ | O'CHIRILGAN SANA | SO'NGGI HOLATI | SABAB | KIM O'CHIRGAN | AMALLAR
- Tugmalar (bosilganda):
  - **Excelga eksport qilish** → server: excelExport
  - **Sozlamalar** → js: openHisoSettings()
  - **Tozalash** → server: clearSearch
  - **Tahlil grafiklari** → js: hisoToggleCharts()
  - **Hammasi** → server: $set('last_status', '')
  - **Aktiv** → server: $set('last_status', '3')
  - **Sinov** → server: $set('last_status', '1')
  - **Muzlatilgan** → server: $set('last_status', '5')
  - **‹qatordagi element›** → js: openHisoNote(id)
  - **‹qatordagi element›** → js: openHisoBatafsil(id)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### O'quvchi ushlab turish (Retention)  `/admin/student-retention`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - date_dan (text)
  - date_gacha (text)
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilter
  - **Sozlamalar** → js: openHisoSettings()

### Imtihon hisoboti  `/admin/exam-report`
- Sarlavhalar/bloklar: Guruhlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - date_start (text)
  - date_end (text)
  - ? (select): ‹ro'yxat bazadan›
  - ? (select):  / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash
- Jadval ustunlari: T/r | Nomi | Umumiy bal | Imtihon nomi | Hisoblash | Sana | Chegirma / Mukofot
- Tugmalar (bosilganda):
  - **Guruhlar bo'yicha** → server: setTab('groups')
  - **Talabalar bo'yicha** → server: setTab('students')
  - **Ustozlar bo'yicha** → server: setTab('teachers')
  - **Yiqilganlar** → server: setTab('failed')
  - **Tozalash** → server: clearFilter

### Tanga/Kristal hisoboti  `/admin/coins-crystal-report`
- Sarlavhalar/bloklar: Tanga/Kristall hisoboti
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan - gacha (text)
  - filial_id (select): Barcha filiallar / Tashkent Topexpert Technikum / Face 1
  - point_type (select): Barchasi / Tangalar / Kristall
  - pointable_type (select): Barchasi / Exercise / Scores / Edited / Exam / Referral / Old / Daromad
  - reason_id (select): Barcha sabablar
  - creator_id (select): ‹ro'yxat bazadan›
- Jadval ustunlari: T/R | TALABA | TURI | SONI ⇅ | SABAB | KIM TOMONIDAN | VAQT ▼
- Tugmalar (bosilganda):
  - **Tanga/Kristall hisoboti** → server: setTab('report')
  - **Tangalar reytingi** → server: setTab('coins')
  - **Kristallar reytingi** → server: setTab('crystal')
  - **Tozalash** → server: clearFilter
  - **Excelga eksport qilish** → server: excelExport
  - **SONI ⇅** → server: sortBy('point')
  - **VAQT ▼** → server: sortBy('created_at')
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### CRM Funnel tahlili  `/admin/lid-hisobotlari`
- Sarlavhalar/bloklar: Lid hisobotlari · Lidlar
- Tablar: Mas'ul xodimlar · Lidning yo'l xaritasi
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan - gacha (text)
  - Ism yoki telefon raqam (search)
  - filter_responsible_user_id (select): Mas'ul xodim
  - filter_group_deleted (select): Barchasi / Faol lid / Guruhda o'qiyapti / O'chirilgan lid / O'chirilgan talaba / Guruhdan chiqqan / Barcha yo'qotilganlar
  - filter_category_id_for_lids (select): ‹ro'yxat›
- Jadval ustunlari: Mas'ul xodimlar | Неразобранное | Yangi lid | Qayta aloqa | Ma`lumot berildi | Guruh yig`ilmoqda | Uchrashuv belgilandi | Uchrashuvga kelmadi | Uchrashuvga keldi | Sinov darsga kirdi | Qisman to`lov qildi | To`liq to`lov | Riestordan chiqgan | Rad qildi
- Tugmalar (bosilganda):
  - **Filtrlar** → js: toggleSalesFunnelFilters()
  - **Filtrlarni tozalash** → js: clearFilterDate()
  - **Voronkada ko'rinadigan bosqichlar**
  - **Shu bosqichgacha yo'qotilgan lidlar 0 Voronkadan bosqichni t** → server: openLostModal(1)
  - **Mas'ul xodimlar** → server: showResponsibleTab
  - **Lidning yo'l xaritasi** → server: showRoadMapTab
  - **Konversiyani ko'rsatish** → server: toggleResponsibleConversion
  - **Неразобранное 0 0% — —** → server: lid_table('5700', 1)
  - **‹qatordagi element›** → server: lid_table('5716', 1, 0)
  - **Qayta aloqa 0 0% 100% 100%** → server: lid_table('5717', 1, 0)
  - **Sinovga o'tdi 0 0% 100% 100%** → server: lid_table('sinov', 1, 0)
  - **Aktivga o'tdi 0 0% 100% 100%** → server: lid_table('active', 1, 0)
  - **To'lov qildi 0 0% 100% 100%** → server: lid_table('tolov', 1, 0)

### Yo'qotilgan lidlar tahlili  `/admin/lost-lids`
- Sarlavhalar/bloklar: Yo'qotish sabablari · Qaysi bosqichda yo'qolgan · Yo'qotilgan lidlar ro'yxati 1 ta
- Filtrlar/maydonlar:
  - Qidirish (text)
  - basis (select): Yo'qotilgan sana / Kelgan sana (kogorta)
  - year (select): 2026 / 2025
  - course_id (select): Barcha kurslar / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash
  - responsible_user_id (select): Barcha xodimlar
  - reason_id (select): Sabab: barchasi / 🗑 Hudud mos emas / 🗑 Yosh mos kelmadi / 🗑 Sinov darsiga kelmadi / 🗑 Narx mos kelmadi / 🗑 Vaqti mos kelmadi / 🗑 Boshqa o‘quv joyni tanladi / 🗑 Mijoz qiziqmagan
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilters
  - **yan** → server: selectMonth(1)
  - **fev** → server: selectMonth(2)
  - **mar** → server: selectMonth(3)
  - **apr** → server: selectMonth(4)
  - **may** → server: selectMonth(5)
  - **iyn** → server: selectMonth(6)
  - **iyl** → server: selectMonth(7)
  - **avg** → server: selectMonth(8)
  - **sen** → server: selectMonth(9)
  - **okt** → server: selectMonth(10)
  - **noy** → server: selectMonth(11)
  - **dek** → server: selectMonth(12)

### Sezonal talaba oqimi  `/admin/seasonal-flow`
- Sarlavhalar/bloklar: Oylik oqim: lidlar va sifatli lidlar · Marketing byudjeti bo'yicha tavsiya
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2026 / 2025
  - course_id (select): Barcha kurslar / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilters

### Lid ma'lumotlari statistikasi  `/admin/lid-form-stats`
- Sarlavhalar/bloklar: Ota-onasininig Ism Familiyasi
- Filtrlar/maydonlar:
  - Qidirish (text)
  - form_id (select): Oddiy forma / Test 1
  - yil/oy/kun (text)
- Tugmalar (bosilganda):
  - **Ota-onasininig Ism Familiyasi** → server: selectBlok(4386)
  - **Ota-onasining telefon raqami** → server: selectBlok(4133)
  - **Fan 1** → server: selectBlok(4134)
  - **Fan 2** → server: selectBlok(4135)
  - **Operator** → server: selectBlok(4136)
  - **Admin** → server: selectBlok(4137)
  - **Bizni qayerdan eshitdi?** → server: selectBlok(4139)
  - **Maktabi** → server: selectBlok(4384)
  - **Sinifi** → server: selectBlok(4385)

### O'qituvchi samaradorlik reytingi  `/admin/teacher-rating`
- Sarlavhalar/bloklar: O'quvchilar soni
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: O'rin | Ustoz | O'quvchilar soni | Guruhlar
- Tugmalar (bosilganda):
  - **O'quvchilar** → server: setTab('students')
  - **Imtihon** → server: setTab('exam')
  - **Mashqlar** → server: setTab('app')
  - **Ushlab qolish** → server: setTab('retention')
  - **O'quvchi davomati** → server: setTab('davomat')
  - **Ustoz davomati** → server: setTab('teacher_davomat')
  - **To'ldirilganlik** → server: setTab('occupancy')
  - **Umumiy** → server: setTab('umumiy')

### O'quvchi ushlab turish  `/admin/teacher_samaradorlik`
- Sarlavhalar/bloklar: O'qituvchilar samaradorligi
- Filtrlar/maydonlar:
  - Qidirish (text)
  - O'qituvchi ismi bo'yicha qidirish (text)
  - year_id (select): 2026 / 2025 / 2024
  - month_id (select): Yanvar / Fevral / Mart / Aprel / May / Iyun / Iyul / Avgust
- Jadval ustunlari: O'QITUVCHI | GURUHLAR SONI | YANGI O'QUVCHILAR | DOIMIY O'QUVCHILAR | UMUMIY RETENTION (%) | YANGI O'QUVCHILAR | FAOLLASHTIRILGAN | CHIQIB KETDI | KONVERSIYA (%) | O'QUVCHILAR SONI | NECHTA CHIQIB KETDI | USHLAB QOLISH (%)
- Tugmalar (bosilganda):
  - **Moliyaviy hisobotlar** → js: openTeacherStatsModal()
  - **Sozlamalar** → js: openHisoSettings()
  - **‹qatordagi element›** → server: $emitTo('moliya.teacher-hisobot-student-details', 'openTeach

### Davomat sifati  `/admin/attendance-quality`
- Sarlavhalar/bloklar: Davomat sifati (o'qituvchi) · O'z vaqtida belgilash
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2026
  - month (select): Iyul / Avgust / Sentabr / Oktabr / Noyabr / Dekabr
  - Qidirish — o'qituvchi ismi... (text)
- Jadval ustunlari: # | O'QITUVCHI | BELGILANGAN | O'Z VAQTIDA | O'RTACHA KECHIKISH | HOLAT
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilter
  - **Batafsil** → js: openDavSifatiBatafsil(10169, 2026, 12)

### Guruh dolzarbligi  `/admin/group-relevance`
- Sarlavhalar/bloklar: Guruh dolzarbligi · O'qituvchilar bo'yicha to'ldirilganlik · Kurslar bo'yicha to'ldirilganlik
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Qidirish — o'qituvchi ismi... (text)
- Jadval ustunlari: # | O'QITUVCHI | O'QUVCHILAR | TO'LDIRILGANLIK | GURUH HOLATI
- Tugmalar (bosilganda):
  - **Batafsil** → js: openGuruhDolzarbligiBatafsil(8690)

### Imtihon va baholar sifati  `/admin/exam-quality`
- Sarlavhalar/bloklar: Imtihon sifati (o'qituvchi)
- Filtrlar/maydonlar:
  - Qidirish (text)
  - date_start (text)
  - date_end (text)
  - Qidirish — o'qituvchi ismi... (text)
- Jadval ustunlari: # | O'QITUVCHI | IMTIHON BALI | HOLAT
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilter

### SMS va xabarlar  `/admin/sms-list`
- Sarlavhalar/bloklar: Yuborilgan smslar ro'yxati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan - gacha (text)
  - Ism orqali qidirish (text)
  - status_filter (select): Barchasi / Yuborilgan / Yuborilmagan
  - template_filter (select): Barchasi / Shablon bo'yicha / Shablonsiz
- Tugmalar (bosilganda):
  - **Tozalash** → server: resetFilters
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Qo'ng'iroqlar tahlili  `/admin/call`
- Sarlavhalar/bloklar: Qo'ng'iroqlar tarixi
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan (text)
  - status (select): ‹ro'yxat bazadan›
- Jadval ustunlari: T/R | NOMI | TELEFON RAQAM | XODIM | SANA | Vaqt
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilter
  - **‹qatordagi element›** → js: this.parentElement.style.display='none'

### Telegram bot aktivligi  `/admin/telegram-bot-activity`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - O'quvchi ismi bo'yicha qidirish... (text)
- Jadval ustunlari: T/R | OTA-ONA (TELEGRAM) | BOG'LANGAN O'QUVCHI(LAR) | KANAL A'ZOLIGI | /START BOSGAN SANA
- Tugmalar (bosilganda):
  - **Bugun 0 /start bosgan ota-onalar** → server: setFilter('today')
  - **So'nggi 3 kun 0 /start bosgan ota-onalar** → server: setFilter('3days')
  - **So'nggi 7 kun 1 /start bosgan ota-onalar** → server: setFilter('7days')
  - **‹qatordagi element›** → server: setFilter('all')
  - **Hammasi** → server: setFilter('all')
  - **Bugun** → server: setFilter('today')
  - **So'nggi 3 kun** → server: setFilter('3days')
  - **So'nggi 7 kun** → server: setFilter('7days')

### Student app aktivligi  `/admin/student-app-activity`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - O'quvchi ismi yoki raqami bo'yicha qidirish... (text)
- Jadval ustunlari: T/R | O'QUVCHI | RAQAMI | OXIRGI ONLINE | BOG'LANILMAGAN | AMALLAR
- Tugmalar (bosilganda):
  - **Bugun 0 online o'quvchilar** → server: setFilter('today')
  - **So'nggi 3 kun 2 online o'quvchilar** → server: setFilter('3days')
  - **So'nggi 7 kun 10 online o'quvchilar** → server: setFilter('7days')
  - **Jami 47 ilovadan foydalanganlar** → server: setFilter('all')
  - **Hammasi** → server: setFilter('all')
  - **Bugun** → server: setFilter('today')
  - **So'nggi 3 kun** → server: setFilter('3days')
  - **So'nggi 7 kun** → server: setFilter('7days')

### Takliflar  `/admin/feedback`
- Sarlavhalar/bloklar: Taqiqlangan
- Tugmalar (bosilganda):
  - **Ortga qaytish** → → javascript:history.back()

### Xodimlar faollik hisoboti  `/admin/worker_reports`
- Sarlavhalar/bloklar: Xodimlar faoliyati · Xodimni tanlang
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Sana oralig'i (text)
- Tugmalar (bosilganda):
  - **Bugun** → server: setPreset('today')
  - **7 kun** → server: setPreset('7')
  - **‹qatordagi element›** → server: setPreset('30')

### Xodimlar davomati  `/admin/working_time`
- Sarlavhalar/bloklar: Xodimlar davomati
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Sanadan (text)
  - Sanagacha (text)
  - Lavozim (select): Barchasi / Ustozlar / Xodimlar
  - Saralash (select): Ism bo'yicha / Ko'p kechikkan / Ko'p kelmagan / Ko'p jarima / Past intizom / Eng katta minus
- Jadval ustunlari: # | XODIM | KELGAN KUN | KELMAGAN | KECHIKISH | ERTA KETISH | JARIMA | ISHDA BO'LGAN | INTIZOM | SOF FARQ
- Tugmalar (bosilganda):
  - **Excel** → server: export
  - **Tozalash** → server: clear

### Vazifalar bajarish hisoboti  `/admin/coming-soon/tasks_completion`
- Sarlavhalar/bloklar: Tez orada
- Filtrlar/maydonlar:
  - Qidirish (text)

### Xodimlar davomati  `/admin/worker-progol`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - date (text)
  - Xodim qidirish... (text)
- Jadval ustunlari: F.I.SH | KELDI | KETTI | HARAKAT
- Tugmalar (bosilganda):
  - **Barchasi** → server: setFilter('all')
  - **Ustozlar** → server: setFilter('teachers')
  - **Xodimlar** → server: setFilter('workers')
  - **Sozlamalar** → js: openProgolSettingsModal()
  - **‹qatordagi element›** → server: setAttendanceFilter('all')
  - **O'z vaqtida 0** → server: setAttendanceFilter('ontime')
  - **Kech qolgan 0** → server: setAttendanceFilter('late')
  - **Kelmagan 0** → server: setAttendanceFilter('absent')
  - **Hozir ishda 0** → server: setAttendanceFilter('present_now')
  - **Keldi** → js: openKeldiKettiModal(9673, 'in', '2026-12-13')
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Lidlar  `/admin/archive/lids`
- Sarlavhalar/bloklar: Arxivlangan lidlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan - gacha (text)
  - Yaratilgan vaqti (text)
  - Ism orqali qidirish (text)
  - Telefon raqam orqali qidirish (number)
- Jadval ustunlari: T/R | FISH | TELEFON RAQAM | KURS | BO'LIM | O'chirilgan sana | Yaratilgan vaqti | Izoh
- Tugmalar (bosilganda):
  - **[ikon fas fa-remove]** → js: clearFilter()
  - **Excelga eksport qilish** → → https://topex-school.lc-up.com/admin/excel/archive/lids?searchName=&se
- Modal #send_sms_to_lid «Sms jo'natish»: ? (select): lidga / ota-onaga / qo'shimcha raqamiga; ? (textarea) — [Yopish, Jo'natish]

### Talabalar  `/admin/archive/student`
- Sarlavhalar/bloklar: Arxivlangan talabalar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - paginationCount (number)
  - Dan - gacha (text)
  - Ism orqali qidirish (text)
  - Telefon raqam orqali qidirish (number)
- Jadval ustunlari: T/R | FISH | Telefon raqam | Guruhlar / Boshlanish sanasi | balans | O'chirilgan sana | HARAKATLAR
- Tugmalar (bosilganda):
  - **Tozalash** → server: clearFilter
  - **[ikon fa fa-cloud-download]** → server: export_excel
  - **[ikon fa fa-envelope text-warning]** → modal #send_sms_students; js: send_sms_to_students()
  - **‹qatordagi element›** → js: refresh(id)
  - **‹qatordagi element›** → js: sendSms(id)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### O'qituvchilar  `/admin/archive/teachers`
- Sarlavhalar/bloklar: Arxivlangan xodimlar
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | FISH | TELEFON RAQAM | Ish haqi | To'lov usuli | Lavozim | O'chirilgan sana | HARAKATLAR
- Tugmalar (bosilganda):
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Xodimlar  `/admin/archive/worker`
- Sarlavhalar/bloklar: Arxivlangan xodimlar
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | FISH | Ish haqi | To'lov usuli | Lavozim | O'chirilgan sana | HARAKATLAR

### Guruhlar  `/admin/archive/groups`
- Sarlavhalar/bloklar: Arxivlangan guruhlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism orqali qidirish (text)
  - Narx bo'yicha (number)
  - Vaqt bo'yicha (text)
- Jadval ustunlari: T/R | NOMI | NARX | Dars vaqti | Kurs | O'qituvchilar | Dars kunlari | O'chirilgan sana
- Tugmalar (bosilganda):
  - **Tozalash** → js: clearFilter()
  - **[ikon fa fa-rotate-left text-success me-2]** → js: refresh(23841)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### To'lovlar  `/admin/archive/tolovlars`
- Sarlavhalar/bloklar: Arxivlangan to'lovlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan (text)
  - Gacha (text)
  - Ism orqali qidirish (text)
  - Sababi bo'yicha (text)
- Jadval ustunlari: T/R | SANA | FISH | NARX | To'lov usuli | O'qituvchi bo'yicha | guruh | Xodim | O'chirilgan sana | IZOH
- Tugmalar (bosilganda):
  - **Tozalash** → js: clearFilter()
  - **‹qatordagi element›** → js: refresh(id)
  - **‹qatordagi element›** → server: gotoPage(2, 'page')
  - **›** → server: nextPage('page')

### Xarajatlar  `/admin/archive/xarajatlar`
- Sarlavhalar/bloklar: Arxivlangan xarajatlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan (text)
  - Gacha (text)
- Jadval ustunlari: T/R | SABAB | XARAJAT TURLARI | TURI | Sana | NARX | Xodim | O'chirilgan sana
- Tugmalar (bosilganda):
  - **Tozalash** → js: clearFilter()
  - **[ikon fa fa-rotate-left text-success me-2]** → js: refresh(26797)

### Qo'shimcha daromadlar  `/admin/archive/daromadlar`
- Sarlavhalar/bloklar: Arxivlangan daromadlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan (text)
  - Gacha (text)
  - Ism orqali qidirish (text)
- Jadval ustunlari: T/R | NARX | Sana | DAROMAD TURI | XARIDOR FISH | Izoh | O'chirilgan sana
- Tugmalar (bosilganda):
  - **Tozalash** → js: clearFilter()

### Bonuslar  `/admin/archive/bonuslar`
- Sarlavhalar/bloklar: Arxivlangan bonuslar
- Filtrlar/maydonlar:
  - Qidirish (text)
- Jadval ustunlari: T/R | SANA | NARX | XODIM | Izoh | O'chirilgan sana

### Ish haqi  `/admin/archive/ish-haqi`
- Sarlavhalar/bloklar: Arxivlangan guruhlar
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Dan (text)
  - Gacha (text)
- Jadval ustunlari: T/R | XODIM | Sana | NARX | TO'LOV USULI | Izoh | O'chirilgan sana
- Tugmalar (bosilganda):
  - **Tozalash** → js: clearFilter()

### Market  `/admin/market`
- Sarlavhalar/bloklar: Market
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Integratsiya yoki modulni qidirish (search)
- Tugmalar (bosilganda):
  - **Ulanganlar 9**
  - **AI 3**
  - **Barcha turkumlar**
  - **Botlar**
  - **SMS xabarnomalar**
  - **Telefoniya**
  - **Davomat**
  - **Ilovalar**
  - **Moliya**
  - **Integratsiyalar**
  - **Sun'iy intellekt**
  - **LC-UP Students Bot** → server: openDetail('lcupbot')
  - **O'chirish** → js: mkConfirmRemove(1, 'LC-UP Students Bot')
  - **Eskiz** → server: openDetail('eskiz')
  - **O'rnatish** → server: installProd(2)
  - **Moizvonki** → server: openDetail('moizvonki')
  - **Hodimlar davomati** → server: openSettings('jadval')
  - **Sozlash** → server: openSettings('jadval')
  - **Hisobot bot** → server: openSettings('hisobot-bot')
  - **LC-UP Student app** → server: openDetail('student-app')
  - **Playmobile** → server: openDetail('play-mobile')
  - **Kassa** → server: openDetail('kassa')
  - **AmoCrm** → server: openSettings('amo_crm')
  - **Parents Bot** → server: openSettings('parents-bot')
  - **Online PBX** → server: openSettings('online_pbx')
  - **Face Id** → server: openSettings('face_id')
  - **LC-UP Teacher app** → server: openDetail('teacher-app')
  - **LC-UP Parents app** → server: openDetail('parent-app')
  - **Lid webhook** → server: openSettings('webhook')
  - **Uy vazifalarini AI bilan tekshirish** → server: openSettings('aicheck')
  - **Support AI** → server: openSettings('aisupport')
- Modal #setting_parent_bot_modal «Ota-ona bot sozlamalari»: Telegram bot token * (text); Xush kelibsiz xabari (textarea); ? (file); Yo'q (checkbox); 1 baho uchun xabarnoma (textarea); 2 baho uchun xabarnoma (textarea); 3 baho uchun xabarnoma (textarea); 4 baho uchun xabarnoma (textarea); 5 baho uchun xabarnoma (textarea); Davomat (Keldi) uchun xabarnoma (textarea); Davomat (Kelmadi) uchun xabarnoma (textarea); Imtihon uchun xabarnoma (textarea); Davomat (Kech qolib keldi) uchun xabarnoma (textarea) — [O'chirish, Bekor qilish, Saqlash]
- Modal #setting_pbx_modal «Online PBX»: Domain * (text); Api Key * (text) — [Online Pbx dan yuklash, Bekor qilish, Saqlash]
- Modal #add_new_students «Xodimni biriktirish»: Qidirish (text) — [Bekor qilish, Saqlash]
- Modal #setting_face_id_modal «Face ID Sozlamalari»: Qurilma nomi (text); Qurilma turi (select): ↔️ Universal (Kirish/Chiqish) / 🚪 Kirish (Entrance) / ➡ Running Man (Chiqish); IP manzil (text); Port (number); Foydalanuvchi (text); Parol (text) — [Saqlash]
- Modal #setting_jadval_modal «Xodimlar Davomati Bot Sozlamalar va biriktiri»: [id]:AAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (text); Luxand API token (text); O'qituvchi davomat turi (select): Bir marta davomat qilish / Har darsda davomat qilish; Latitude (text); Longitude (text); Radius (metr) (number) — [Saqlash, Yangi biriktirish]

### /admin/notification  `/admin/notification`
- Tablar: Ogohlantirish · Shikoyatlar
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Ogohlantirish** → js: clearNotificationActive(3)
  - **Ogohlantirish** → → #ogohlantirishlar
  - **Shikoyatlar** → js: clearNotificationActive(2)
  - **Shikoyatlar** → → #shikoyatlar
  - **Barcha xabarlarni o'chirish** → js: deleteNotifications()
  - **Barcha xabarlarni o'qilgan qilib belgilash** → js: markAsReadAll()
  - **[ikon fas fa-trash cursor-pointer p-0]** → server: deleteNotification('62cd9cfc-8198-4519-a7e5-38ffebc89420')
  - **[ikon fas fa-check cursor-pointer p-0]** → server: readAt('62cd9cfc-8198-4519-a7e5-38ffebc89420')
  - **‹qatordagi element›** → server: deleteNotification('[id]-a14f-44d2-8ef7-88cfce2973de')
  - **‹qatordagi element›** → server: readAt('[id]-a14f-44d2-8ef7-88cfce2973de')

### /admin/tasks  `/admin/tasks`
- Filtrlar/maydonlar:
  - Qidirish (text)
  - filter_type (select): Deadline bo'yicha / Created Time bo'yicha
  - Dan - gacha (text)
  - user_id (select): ‹ro'yxat bazadan›
  - repeat_type (select): Budilnik / Bir marta / Har kuni / Haftada / Oyda bir
  - task_type (select): Turi bo'yicha / Lid / Talaba / Guruh / Auto vazifa
  - Taglar (textarea)
- Tugmalar (bosilganda):
  - **Barchasi** → server: setGroup('all')
  - **Doska** → server: setView('board')
  - **Jadval** → server: setView('table')
  - **Statistika** → server: toggleStats
  - **Bekor qilish** → js: clearFilter()
  - **Vazifa qo'shish**
- Modal #comment_create «Bajarganligingiz haqida ma'lumot»: Izoh (textarea) — [Yopish, Bekor qilish, Saqlash]
- Modal # «Izoh / vazifa qo'shish Guruhsiz (umumiy) Izoh»: Masalan: to'lov bo'yicha aloqaga chiqish kerak... (textarea); Ism bo'yicha qidirish... (text); ? (text); ? (select): December; ? (number); __:__ (text) — [Belgilanmagan, Tozalash, Bekor qilish, Saqlash]

### /profile/password  `/profile/password`
- Sarlavhalar/bloklar: Profil va hisob · Parolni o'zgartirish
- Filtrlar/maydonlar:
  - Qidirish (text)
  - name (text)
  - mobile_number (text)
  - ? (select): Uzbek / Rus / Ingliz / Qirg'iz / Qozoq / Yapon
  - file (file)
  - Joriy Parol (password)
  - Yangi parol qo'shish (password)
  - Parolni tasdiqlang (password)
- Tugmalar (bosilganda):
  - **Saqlash** → server: save

### Talaba profili (ichki sahifa)  `/admin/students/{id}`
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **Guruhlar** → modal #guruhlar
  - **Moliya** → modal #ts-moliya
  - **Izohlar** → modal #izoh
  - **O'qish** → modal #ts-oqish
  - **Aloqa** → modal #ts-aloqa
  - **Tarix** → modal #history
  - **Sozlamalar** → modal #student_setting
  - **‹qatordagi element›** → js: openBatafsilModal(id)
  - **Davomat & Baho** → js: davomatBahoOchil('22531')
- Menyu «Amallar»:
  - To'lov qilish → js: document.getElementById('gsearchd').click()
  - Guruhga qo'shish → js: addToNewGroup()
  - Sms jo'natish → js: send_sms_to_student(id)
  - Tahrirlash → js: openEditModal(id)
  - Talaba balansini tahrirlash → modal #edit_kashalok_global; server: $emit("edit_kashalok_global", "App\\Models\\Student",[id])
  - To'lovni qaytarish → modal #pay_back; js: window.livewire.emitTo('students.pay-back','init_pay_back')
  - Boshqa filialga o'tkazish → js: changeFilialModal()
  - O'chirish → js: deleteStudent(id)
- Menyu «…»:
  - Faollashtirish → modal #active_student_student_show; server: $emit('activate',[id],22531)
  - Boshqa guruhga o'tkazish → modal #change_group; server: $emit('clear_and_student_id_students_show',[id],22531,'sinov
  - O'chirish → js: deleteStudentFromGroup(id)
- Modal #ball_batafsil «ning guruhlardagi davomatlari»: ? (select)
- Modal #add_new_chegirma «Chegirma qilish»: Guruhni tanlang (select): Guruhni tanlang; Miqdori (text); Turi (select): Summa / Foiz; Foiz (text); Boshlanish sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Tugash sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Chegirma o'qituvchi ulushiga ta'sir qiladimi? (select): ‹ro'yxat bazadan›; Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #edit_chegirma «Chegirma qilish»: Miqdori (text); Boshlanish sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Tugash sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #add_to_group «Guruhga qo'shish»: Qidirish (text) — [Bekor qilish, Saqlash]
- Modal #paymentCreate «To'lov qilish»: Narx* (text); Sana* (text); Teglar (select); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #minus_edit «Tahrirlash»: ? (text); Narx (number); Izoh (textarea) — [Yopish, Saqlash]
- Modal #active_student «Faollashtirish sanasi»: Faollashtirish sanasi (text) — [Bekor qilish, Saqlash]
- Modal #edit_tolov_yechish_kuni «Faollashtirish sanasi»: To'lov yechish kuni (text) — [Bekor qilish, Saqlash]
- Modal #send_sms_from_show «Sms jo'natish»: ? (select): talabaga / ota-onaga / qo'shimcha raqamiga; ? (textarea); Botga ham yuborilsin (checkbox) — [Yopish, Jo'natish]
- Modal #support_tolov «To'lov qilish»: To'lov summasi (number) — [Yopish, Saqlash]
- Modal #pay_back «To'lovni qaytarish»: Talaba (text); Guruhni tanlang (select): Guruhni tanlang; Narx (number); Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #pay_for_some_days «Faollashtirishni yakunlash sanasi»: Faollashtirishni yakunlash sanasi (text); ? (text); Yangi guruhda aktivlashtirish sanasi (text); ? (text) — [Saqlash]
- Modal #change_group «Boshqa guruhga o'tkazish»: Guruhni tanlang* (select): ‹ro'yxat bazadan›; Guruhda saqlab qolish (checkbox) — [Yopish, Saqlash]
- Modal #sabab_create «Kelmaganlik sababi»: ? (select): Sababni tanlang — [Bekor qilish, Saqlash]
- Modal #active_student_student_show «Faollashtirish sanasi»: Faollashtirish sanasi (text) — [Bekor qilish, Saqlash]
- Modal #edit_frozen_date «Muzlatilgan kunni tahrirlash»: Sana (text) — [Bekor qilish, Saqlash]
- Modal #group_delete_sabab_create_from_muzlatilgan «Guruhdan talabani o'chirishga ishonchingiz ko»: Faollashtirishni yakunlash sanasi (text); ? (text) — [Bekor qilish, Ha, Roziman!]

### Guruh ichki sahifasi  `/admin/groups/{id}`
- Tablar: Davomat · Baholash · Chegirma · Reyting · Imtihonlar · Tarix
- Filtrlar/maydonlar:
  - Qidirish (text)
  - year (select): 2026
- Jadval ustunlari: TALABALAR
- Tugmalar (bosilganda):
  - **‹qatordagi element›** → js: copyElement(this,[id])
  - **Excelga eksport qilish** → → https://topex-school.lc-up.com/admin/excel/export_from_inside_group/22
  - **Birinchi darsga yozilganlar** → server: first_lesson_lidlarini_ochish
  - **arxivlanganlar** → js: openArchive(this)
  - **Davomat** → → #davomat
  - **Baholash** → js: renderBaholashIndexPage()
  - **Baholash** → → #baholash
  - **Chegirma** → js: renderChegirmaIndexPage()
  - **Chegirma** → → #chegirmas
  - **Reyting** → js: renderNewRating()
  - **Reyting** → → #new_rating
  - **Imtihonlar** → js: renderAndOpenImtixon()
  - **Imtihonlar** → → #guruh_imtixon
  - **Tarix** → js: renderGroupHistory()
  - **Tarix** → → #guruh_history
  - **Avg** → server: change_month('8')
  - **Sen** → server: change_month('9')
  - **Okt** → server: change_month('10')
  - **Noy** → server: change_month('11')
  - **Dek** → server: change_month('12')
- Menyu «…»:
  - sinov darsiga qaytarish → js: returnSinov(id)
  - sinov darsiga qaytarish
  - Boshqa guruhga o'tkazish → modal #change_group; server: $emit('clear_and_student_id',[id])
  - Boshqa guruhga o'tkazish
  - arxivdan o'chirish → js: deleteStudentFromGroupPermanently(id)
  - arxivdan o'chirish
- Modal #create_zoom «Zoom»: Mavzu (text); Hosts (select): Choose host — [Yopish, Uchrashuvni boshlash]
- Modal #activateAllStudents «Faollashtirish sanasi»: Faollashtirish sanasi (text) — [Bekor qilish, Saqlash]
- Modal #add_imtixon «Yangi imtihon birlashtirish»: Imtihon shablonlar (select): Imtihonni tanlang; Imtihon kunini tanlang (text) — [Bekor qilish, Saqlash]
- Modal #chegirma_create «Chegirma qilish»: Miqdori (text); Boshlanish sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Tugash sanasi (select): Tanlang... / Dekabr 2026 / Yanvar 2027 / Fevral 2027 / Mart 2027 / Aprel 2027 / May 2027 / Iyun 2027; Chegirma o'qituvchi ulushiga ta'sir qiladimi? (select): ‹ro'yxat bazadan›; Izoh (textarea) — [Bekor qilish, Saqlash]
- Modal #darsni_qoldirish «Darsni qoldirish»: Ha, Roziman! (radio); Yo'q (radio); Dars belgilanadigan sana (text); Talabalar va o'qituvchi balansiga ta'sir qilsin (checkbox) — [Bekor qilish, Saqlash]
- Modal #add_unit_or_lesson «Guruhga dars biriktirish»: Sana (text); Takrorlash sifatida belgilash (checkbox) — [Bekor qilish, Saqlash]

### O'qituvchi profili (ichki)  `/admin/teachers/show/{id}`
- Filtrlar/maydonlar:
  - Qidirish (text)
- Tugmalar (bosilganda):
  - **‹qatordagi element›** → js: globalCall(tel)
  - **Kartochkalarni yangilash** → server: refreshCache
  - **Hisobotlar** → js: tcOpenIshHaqi('2026-12-01','2026-12-13')
  - **Guruhga qo'shish** → modal #change_group; server: $emitTo('teachers.add-group-livewire','clear',9673)
  - **Boshqa filialga o'tkazish** → modal #change_teacher_filial; server: $emitTo('teachers.pass-to-filial','clear',9673)
  - **O'qituvchi balansini tahrirlash** → modal #edit_kashalok_global; server: $emit("edit_kashalok_global",   "App\\Models\\Worker",9673)
  - **Ish haqi to'lash** → modal #payment_teacher; server: $emitTo('teachers.tolov-livewire','clear',9673)
  - **Asosiy** → server: selectTab('asosiy')
  - **Guruhlar** → server: selectTab('guruhlar')
  - **Moliya** → server: selectTab('moliya')
- Modal #payment_teacher «Ish haqi to'lash»: O'qituvchi * (text); Narx * (text); Sana* (text); Maosh turini tanlang (select): Naqd pul / Plastik karta / Bank hisobi; kassa (radio); hisob (radio); Izoh (textarea) — [Bekor qilish, Saqlash]

### Lidlar — Kanban doska  `/admin/lids_new`
- Sarlavhalar/bloklar: Неразобранное · Yangi Lid · Qayta Aloqa · Ma`lumot Berildi · Guruh Yig`ilmoqda · Uchrashuv Belgilandi · Uchrashuvga Kelmadi · Uchrashuvga Keldi
- Filtrlar/maydonlar:
  - Qidirish (text)
  - Ism yoki telefon raqam (search)
- Tugmalar (bosilganda):
  - **Filtrlar** → js: toggleLidFilterPanel()
  - **Filtrlarni tozalash** → js: clearFilter()
  - **Zaxira guruhlar** → js: zaxira_groups()
  - **Sozlash**
  - **Qo'shish** → server: $emit('change_lid_status','sorov','Sorov'); js: lid_create_modal()
  - **‹qatordagi element›** → js: openShowEdit(id)
  - **Lid amallari**
  - **‹qatordagi element›** → js: globalCall(id)
  - **‹qatordagi element›** → js: createNote(id)
- Menyu «Sozlash»:
  - Ustun qo'shish → js: add_super_lid_category()
  - Ustunlarni sozlash → js: ustun_open()
  - Filterlarni sozlash → js: filter_open()
  - Excelga eksport qilish → js: export_open()
  - Barchaga sms jo'natish → server: $emitTo('lidspro.index-livewire', 'setLidToSms')
  - Auto vazifa → → https://topex-school.lc-up.com/admin/autotask/index
  - Masul xodim qo'shish → js: open_add_responsible_user_modal()
- Menyu «Lid amallari»:
  - SMS → modal #send_sms_to_lid; server: $emit('send_sms_to_lid','[id]')
  - O'chirish → js: deleteLidWithSabab(id)
  - Guruhga qo'shish → js: lidMoveToGroup(id)
  - Test olish → js: getTest(id)
  - Ko'chirish → js: lid_transfer_to_filial(id)
  - Birinchi darsga yozish → js: writeFirstLesson(id)
- Modal #send_sms_lids «Sms jo'natish»: ? (select): lidga / ota-onaga / qo'shimcha raqamiga; ? (select): Barchasi; ? (textarea) — [Yopish, Jo'natish]
- Modal #bolim_create_modal «Yangi bo'lim qo'shish»: Nomi (text) — [Yopish, Saqlash]
- Modal #delete_lid_reason «Lidni o'chirish sababini belgilash va o'chiri»: Sabablar (select): Tanlang... — [Yopish, Saqlash]
- Modal #openFilterModal «.search_wrapper{ margin-top: 5px; } Formalar »: Formalar (select): Test 1
- Modal #export_setting_modal «Eksport ustunlari»: Ism (checkbox); Telefon raqam (checkbox); Kurs (checkbox) — [Bekor qilish, Eksport]
- Modal #zaxira_groups_modal «Zaxira guruhlar»: Guruh nomi (text); Ism-Familiya (text) — [Zaxira guruh qo'shish]
- Modal #activate_zaxira_guruh «Tahrirlash»: Guruh nomi (text); Kurs (select): Kursni tanlang / Matematika / Ingliz tili / Tarix / Ona tili / Kimyo / Biologiya / Dasturlash; Guruh narxi (text); Xona (select): Xonani tanlang / 2-qavat 4-xona / 2-qavat 8-xona / 2-qavat 11-xona / 2-qavat 14-xona / 2-qavat 15-xona / 2-qavat 16-xona / 2-qavat 9-xona; Dushanba (checkbox); Seshanba (checkbox); Chorshanba (checkbox); Payshanba (checkbox); Juma (checkbox); Shanba (checkbox); Yakshanba (checkbox); Boshlanish vaqti (select): __:__ / 08:30 / 08:35 / 08:40 / 08:45 / 08:50 / 08:55 / 09:00; Tugash vaqti (select): __:__ / 08:30 / 08:35 / 08:40 / 08:45 / 08:50 / 08:55 / 09:00; Boshlanish sanasi (text); O'qituvchi (select): ‹ro'yxat bazadan›; O'qituvchi maoshi * (text); Maosh turi * (select): Maosh Turini Tanlang / Foiz / Summa / O'quvchi soni; Izoh (textarea) — [Yopish, Saqlash]
- Modal #lidresponsible_user_biriktirish «Masul xodim qo'shish»: Qidirish (text) — [Bekor qilish, Saqlash]
- Modal #edit_lidresponsible_user_biriktirish «Masul xodimni tahrirlash»: ? (select): Tanlang... — [Bekor qilish, Saqlash]
- Modal #send_sms_to_lid_category «Sms jo'natish»: ? (select): lidga / ota-onaga / qo'shimcha raqamiga; ? (textarea) — [Yopish, Jo'natish]

## 6. Ilova B: lavozim ruxsatlari to'liq ro'yxati
- Lavozim Qo'sha Olsin
- Lavozimni O'zgartira Olsin
- Lavozimni O'chira Olsin
- Lavozimlar Bo'limiga Kira Olsin
- Kurs Yarata Olsin
- Kurslarni O'zgartira Olsin
- Kurslarni O'chira Olsin
- Kurslar Bo'limiga Kira Olsin
- Guruh Qo'sha Olsin
- Guruh Ma'lumotlarini O'zgartira Olsin
- Guruh Ichiga Kira Olsin
- Guruhni O'chira Olsin
- Guruhlar Bo'limiga Kira Olsin
- Guruhlarda Imtixon Tashkil Qila Olsin
- Ma'lum Dars Kunini Boshqa Kunga O'zgartira Olsin
- Ma'lum Dars Kuniga O'qituvchini Almashtira Olsin
- Xona Qo'sha Olsin
- Xona Ma'lumotini O'zgartira Olsin
- Xonalar Jadvalini Ko'ra Olsin
- Xona O'chira Olsin
- Xonalar Bo'limiga Kira Olsin
- Hodim Qo'sha Olsin
- Hodim Ma'lumotlarini O'zgartira Olsin
- Hodimlar Jadvalini Ko'ra Olsin
- Hodimlarni O'chira Olsin
- Hodimlar Sahifasiga Kira Olsin
- To'lov Chekini Sozlay Olsin
- O'quvchi Qo'sha Olsin
- O'quvchining Ma'lumotlarini O'zgartira Olsin
- O'quvchilar Jadvalini Ko'ra Olsin
- O'quvchini O'chira Olsin
- O'quvchi Sahifasiga Kira Olsin
- O'quvchiga Ball Qo'sha Olsin
- Moliya Bo'limi Ko'rinsin
- Qarzdorlar Bo'limiga Kira Olsin
- O'quvchilar Balansini O'zgartira Olsin
- O'qituvchilar Balansini O'zgartira Olsin
- Kassa Bo'limiga Kira Olsin
- Hisobdagi Pulni Ola Olsin
- O'quvchidan Yechib Olingan Barcha Qarzdorlik Summasini O'zgartira Olsin
- O'qituvchilar Bilan Kelsihuvni Ko'ra Olsin ( Ustozlarni Oyligini Ko'ra Olsin )
- Moliya - Hisobga Pul O'tkaza Olsin
- Moliya - Hisobdagi Summani Ko'ra Olsin
- Moliya - Hisobga O'tkazilgan Summani O'chira Olsin
- Moliya - Kassadagi Summani Tahrirlay Olsin
- Moliya - Kassadagi Pulni Hisobga O'tkaza Olsin
- Moliya - Kassa Bo'limida Pulni Ayir Boshlay Olsin
- Moliya - Bonus Bo'limiga Kira Olsin
- O'qituvchi Ulushini Tahrirlash
- To'lovlar Qo'sha Olsin
- To'lovlarni O'zgartira Olsin
- To'lovlar Ro'yxatini Ko'ra Olsin
- To'lovlarni O'chira Olsin
- To'lovlar Bo'limiga Kira Olsin
- Xarajatlar Qo'sha Olsin
- Xarajatlarni O'zgartira Olsin
- Xarajatlarni Ko'ra Olsin
- Xarajatlarni O'chira Olsin
- Xarajatlar Bo'limiga Kira Olsin
- Xarajat Turlari Yaratish
- Hodimlarning Maoshlarini Qo'sha Olsin
- Hodimlarning Maoshlarini O'zgartira Olsin
- Hodimlarning Maoshlarini Ochira Olsin
- Hodimlarning Maoshlari Bo'limiga Kira Olsin
- O'quvchilarning Davomatini Belgilay Olsin
- O'quvchilarning  Davomatini O'zgartira Olsin
- O'quvchilarning Davomatini Ko'ra Olsin
- O'quvchilarning Davomati O'chira Olsin
- O'quvchilarning Davomati Bo'limiga Kira Olsin
- Hodimlar Faoliyatini Ko'rish
- Hodimlar Faoliyati Kirish
- Profile Ma'lumotlarini O'zgartira Olsin
- SMS Yubora Olsin
- Ball Bo'limiga Kira Olsin
- Sozlamalar Bo'limiga Kira Olsin
- Dars Jadavalini Ko'ra Olsin
- Hisob Kitob Bo'limiga Kira Olsin
- Bayram Kunlarini Yarata Olsin
- SMS Lar Hisobotini Ko'ra Olsin
- Qoshimcha Daromadlar Bo'limiga Kira Olsin
- Teglar Bo'limiga Kira Olsin
- Jurnal Bo'limiga Kirish
- SMS Bo'limiga Kira Olsin
- Xabarlar Bo'limga Kira Olsin
- Ma'lumotlarni Excelga  Ola Olsin
- Izoh Qosha Olsin
- Market Kirish
- Filial Yarata Olsin
- Filiallarni O'zgartira Olsin
- Filiallar Ro'yxatini Ko'ra Olsin
- Filiallarga Kira Olsin
- Zahira Guruh Yaratish
- Lid Qo'sha Olsin
- Lid Ma'lumotlarini O'zgartira Olsin
- Lidlarni Ko'ra Olsin
- Lidni O'chira Olsin
- Lidlar Bo'limiga Kira Olsin
- Chegirma Qo'sha Olsin
- Chegirmalarni O'zgartira Olsin
- Chegirmalarni Ko'ra Olsin
- Chegirmani O'chira Olsin
- Chegirmalar Bo'limiga Kira Olsin
- O'qituvchi Sahifasiga Kira Olsin
- O'qituvchi Qo'sha Olsin
- O'qituvchi Ma'lumotlarini O'zgartira Olsin
- O'qituvchilarni Ko'ra Olsin
- O'qituvchini O'chira Olsin
- Arxiv Bo'limiga Kira Olsin
- Arxiv Ma'lumotlarini O'chira Olsin
- Arxiv Ma'lumotlarini Qaytara Olsin
- Xonalar Samaradorligini Ko'ra Olsin
- Qo'ng'iroqlar Hisobotini Ko'ra Olsin
- Lidlar Hisobotini Ko'ra Olsin
- Guruhdan O'chirilgan O'quvchilar Hisobotini Ko'ra Olsin
- O'quvchilarning Yo'qlama Hisobotini Ko'ra Olsin
- Hisobotlar Bo'limiga Kira Olsin
- Hodimlar Davomatining Hisobotlarini Ko'ra Olsin
- Ish Haqi Hisobotini Ko'ra Olsin
- Moliyaviy Hisobotlarni Ko'ra Olsin
- Mashq Qo'sha Olsin ( Student App )
- Mashqlar Bo'limiga Kira Olsin ( Student App )
- Mashqlarni Ko'ra Olsin ( Student App )
- Mashqlarni O'chira Olsin ( Student App )
- Mashqlarni O'zgartira Olsin ( Student App )
- Daraja Testini Qo'sha Olsin
- Daraja Testini O'zgartira Olsin
- Daraja Testini O'chira Olsin
- Daraja Testiga Kira Olsin
- Imtixon Bo'limiga Kira Olsin
- Imtixon Qo'sha Olsin
- Imtixonni O'zgartira Olsin
- Imtixonlarni O'chirla Olsin
- Imtixonlarni Ko'ra Olsin
- Mahsulot Yarata Olsin
- Mahsulotlarni O'chira Olsin
- Mahsulotlarni O'zgartira Olsin
- Buyurtmalar Bo'limiga Kira Olsin
- Buyurtmani O'chira Olsin
- Buyurtmani O'zgartira Olsin
- Buyurtma Qo'sha Olsin
- Formalar Bo'limiga Kira Olsin
- Forma Qo'sha Olsin
- Formani O'zgartira Olsin
- Formani O'chira Olsin
- Hodimlarni Ish Vaqtini Sozlay Olsin
- Hodimlar Davomatini Belgilay Olsin
- Asosiy Sahifadagi Moliyaviy Ko'rsatkichlarni Ko'ra Olsin
- Barcha Filiallarni Ko'ra Olsin
- Dashboard Hisobotlarini Ko'rish ( Eski Verisya )
- Qoshimcha Daromadlar Qoshish
- Faol O'quvchilarni Sonini Korish
- Sinovdagi O'quvchilar Sonini Ko'rish
- Muzlatilgan O'quvchilar Sonini Ko'rish
- Faollashtirilgan O'quvchilarni Ko'rish
- Birinchi To'lov Qilgan O'quvchilarni Ko'rish
- Sotuv Konversiyasini Ko'rish
- Eng Katta Yo'qotish Bosqichini Ko'rish
- Ro'yxatdan O'tgan Lidlarni Ko'rish
- Birinchi To'lov Qilgan Lidlarni Ko'rish
- Guruhlar Sonini Ko'rish
- Kurs To'lo'vlarining Umumiy Miqdorini Ko'rish
- Qoshimcha Daromadlarning Umumiy Miqdorini Korish
- Barcha Kirimlarning Jami Miqdorini Ko'rish
- Xarajatlarning Umumiy Miqdorini Ko'rish
- Ish Xqqini Umumiy Miqdorini Ko'rish
- Xarajatlar Va Oyliklarni Ko'rish
- Qarzdorlik Summasini Ko'rish
- Qarzdorlar Sonini Ko'rish
- Kurslar Bo'yicha O'quvchilar Reytingi
- Kurslar Bo'yicha O'quvchilarni Ko'rish
- Filiallar Aro Faol O'quvchilar Reytingini Ko'rish
- O'qituvchilar Reytingini Ko'rish
- Vazifalar Bo'limiga Kira Olsin
- Vazifa Qo'sha Olsin
- Vazifani O'zgartira Olsin
- Vazifani O'chira Olsin
- Qarzdorlik Summasini O'zgartira Olsin
- Eski Davomatlarni O'zgartira Olsin
- Ustama Va KPI Sozlamalarini Ko'rish
- Ustama Va KPI Sozlamalarini Tahrirlash
- Ustama Va KPI Hisob-kitobini Yuritish
- KPI Faktini Qo'lda Kiritish
- Reja Va Fakt Jadvalida Rejani Kiritish
- To'lo'v Turlari Bo'limiga Kira Olsin
- To'lo'v Turini O'zgartira Olsin
- To'lov Turini O'chira Olsin
- Yordamchi O'qituvchilar Bo'limiga Kira Olsin
- Modullar Bo'limiga Kira Olsin
- Lug'atlar Bo'limiga Kira Olsin
- Yangiliklar Bo'limiga Kirish
- Taklif Va Shikoyatlar Bo'limiga Kira Olisin
- Kutubxona Bo'limiga Kira Olsin ( Student App )
- Student App Sozlamalariga Kira Olsin
- Bonus Va Jarimalarni Ko'rish
- Bonus Va Jarimalarni Tahrirlash
- Bonus Va Jarima Turlariga Kirish
- Bonus Va Jarima Turlari Yaratish & Tahrirlash
- Bonus Va Jarima Berish
- AI Yordamchi (Claude, ChatGPT) Orqali CRM Ma'lumotlariga Ulanish
