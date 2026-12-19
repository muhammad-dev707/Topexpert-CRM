# LC-UP Miro: 2-bosqich (har qism ichi) Mermaid kodlari

Miro: + → Diagram → doskaga bosing → Build with code → kodni qo'ying.

## 1. LIDLAR
```mermaid
flowchart LR
  R["1. LIDLAR"]
  style R fill:#e53935,color:#ffffff,stroke:#e53935,font-weight:bold
  S0["Lidlar Kanban"]
  R --> S0
  style S0 fill:#fadbda,stroke:#e53935,stroke-width:2px
  D0_0["Bosqichlar: Неразобранное, Yangi lid, Qayta aloqa, Ma'lumot berildi"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_1["Guruh yig'ilmoqda, Uchrashuv belgilandi/kelmadi/keldi"]
  S0 --- D0_1
  style D0_1 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_2["Lid amallari: SMS, Guruhga qo'shish, Test olish, Birinchi darsga yozish"]
  S0 --- D0_2
  style D0_2 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_3["Filialga ko'chirish, O'chirish+sabab"]
  S0 --- D0_3
  style D0_3 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_4["Lid kartasi: bosqich, kurs, mas'ul xodim, teglar; tablar Eslatmalar, SMS, Daraja test"]
  S0 --- D0_4
  style D0_4 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_5["Filtrlar: Ism yoki telefon raqam"]
  S0 --- D0_5
  style D0_5 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_6["Oynalar: Sms jo'natish, Yangi bo'lim qo'shish"]
  S0 --- D0_6
  style D0_6 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_7["Lidni o'chirish sababini belgilash va o', Form, Eksport ustunlari"]
  S0 --- D0_7
  style D0_7 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D0_8["Zaxira guruhlar"]
  S0 --- D0_8
  style D0_8 fill:#ffffff,stroke:#e53935,stroke-width:1px
  S1["Lid formalar"]
  R --> S1
  style S1 fill:#fadbda,stroke:#e53935,stroke-width:2px
  D1_0["Jadval: NOMI, HARAKATLAR"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#e53935,stroke-width:1px
  D1_1["Oynalar: Formani sozlash"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#e53935,stroke-width:1px
  S2["Oddiy forma"]
  R --> S2
  style S2 fill:#fadbda,stroke:#e53935,stroke-width:2px
  S3["Daraja testi"]
  R --> S3
  style S3 fill:#fadbda,stroke:#e53935,stroke-width:2px
  D3_0["Oynalar: Yangi yo'nalish qo'shish, Havolani nusxalash —"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#e53935,stroke-width:1px
  S4["Referral"]
  R --> S4
  style S4 fill:#fadbda,stroke:#e53935,stroke-width:2px
```

## 2. TALABALAR
```mermaid
flowchart LR
  R["2. TALABALAR"]
  style R fill:#fbc02d,color:#ffffff,stroke:#fbc02d,font-weight:bold
  S0["Talabalar ro'yxati"]
  R --> S0
  style S0 fill:#fef3d9,stroke:#fbc02d,stroke-width:2px
  D0_0["Holat filtri: Qarzdor, Chegirmali, Sinovda, Aktiv, Muzlatilgan, Guruhsiz"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D0_1["Ommaviy: SMS, Botga xabar, Excel eksport/import, Balansni yangilash"]
  S0 --- D0_1
  style D0_1 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D0_2["Filtrlar: Ism, Telefon, Barcha talabalar, Kurs bo'yicha, Ota-ona raqami"]
  S0 --- D0_2
  style D0_2 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D0_3["Oynalar: Yangi talaba qo'shish, Talabani tahrirlash, Sms jo'natish"]
  S0 --- D0_3
  style D0_3 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D0_4["Botga SMS yuborish, Exceldan yuklash, Aktiv talabalar hisoboti"]
  S0 --- D0_4
  style D0_4 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  S1["Talaba profili"]
  R --> S1
  style S1 fill:#fef3d9,stroke:#fbc02d,stroke-width:2px
  D1_0["Bo'limlar: Guruhlar, Moliya, Izohlar, O'qish, Aloqa, Tarix, Sozlamalar"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D1_1["Holat: Sinov → Aktiv → Muzlatilgan"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D1_2["Amallar: To'lov, To'lovni qaytarish, Balans tahriri, Chegirma, Guruhga qo'shish"]
  S1 --- D1_2
  style D1_2 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D1_3["Boshqa guruh/filialga o'tkazish, SMS"]
  S1 --- D1_3
  style D1_3 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D1_4["Oynalar: Talabani tahrirlash, Chegirma qilish, Guruhga qo'shish, To'lov qilish"]
  S1 --- D1_4
  style D1_4 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
  D1_5["Tahrirlash"]
  S1 --- D1_5
  style D1_5 fill:#ffffff,stroke:#fbc02d,stroke-width:1px
```

## 3. GURUHLAR VA DARS
```mermaid
flowchart LR
  R["3. GURUHLAR VA DARS"]
  style R fill:#43a047,color:#ffffff,stroke:#43a047,font-weight:bold
  S0["Kurslar"]
  R --> S0
  style S0 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D0_0["Oynalar: Modullar biriktirish, Kurs qo'shish"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
  S1["Guruhlar"]
  R --> S1
  style S1 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D1_0["Guruh: nom, kurs, narx, xona, kunlar (toq/juft), vaqt, o'qituvchi + maosh turi"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D1_1["Telegram chat ID, online/offline"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D1_2["Filtrlar: Guruh nomi, Kurs bo'yicha, dayFilter, byDay, Teglar bo'yicha"]
  S1 --- D1_2
  style D1_2 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D1_3["Oynalar: Yangi guruh qo'shish, Tahrirlash, O'qituvchini guruhdan o'chirish"]
  S1 --- D1_3
  style D1_3 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D1_4["O'qituvchi qo'shish, Maoshni tahrirlash"]
  S1 --- D1_4
  style D1_4 fill:#ffffff,stroke:#43a047,stroke-width:1px
  S2["Guruh ichi"]
  R --> S2
  style S2 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D2_0["Davomat: kunlik, keldi/kelmadi/kech + sabab"]
  S2 --- D2_0
  style D2_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D2_1["Amallar: Darsni qoldirish, Dars biriktirish, Zoom, Excel, Faollashtirish"]
  S2 --- D2_1
  style D2_1 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D2_2["Tablar: Davomat, Baholash, Chegirma, Reyting, Imtihonlar, Tarix"]
  S2 --- D2_2
  style D2_2 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D2_3["Jadval: TALABALAR"]
  S2 --- D2_3
  style D2_3 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D2_4["Filtrlar: year"]
  S2 --- D2_4
  style D2_4 fill:#ffffff,stroke:#43a047,stroke-width:1px
  S3["Xonalar"]
  R --> S3
  style S3 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D3_0["Jadval: NOMI, Guruhlar, Vaqt"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D3_1["Oynalar: Xona qo'shish, Tahrirlash"]
  S3 --- D3_1
  style D3_1 fill:#ffffff,stroke:#43a047,stroke-width:1px
  S4["Imtihon shablonlar"]
  R --> S4
  style S4 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D4_0["Jadval: Nomi, Holati, Baho, O'tish bali, Tangalar, Bo'limlar/Bal, Chegirmalar"]
  S4 --- D4_0
  style D4_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D4_1["Oynalar: Imtihon shablon yaratish, Tahrirlash"]
  S4 --- D4_1
  style D4_1 fill:#ffffff,stroke:#43a047,stroke-width:1px
  S5["Ballar va Tangalar"]
  R --> S5
  style S5 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D5_0["Jadval: SABAB, TANGALAR, KRISTALL"]
  S5 --- D5_0
  style D5_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D5_1["Filtrlar: Minimum ball, Maximum ball, Faqat raqamda, O'qituvchi tanga bera olsin"]
  S5 --- D5_1
  style D5_1 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D5_2["teacher_give_coin_count, Soni, Oy kuni"]
  S5 --- D5_2
  style D5_2 fill:#ffffff,stroke:#43a047,stroke-width:1px
  D5_3["Oynalar: Yangi sabab kiritish"]
  S5 --- D5_3
  style D5_3 fill:#ffffff,stroke:#43a047,stroke-width:1px
  S6["Bayram kunlari"]
  R --> S6
  style S6 fill:#ddeddd,stroke:#43a047,stroke-width:2px
  D6_0["Oynalar: Bayram kuni qo'shish, Tahrirlash"]
  S6 --- D6_0
  style D6_0 fill:#ffffff,stroke:#43a047,stroke-width:1px
```

## 4. O'QITUVCHILAR
```mermaid
flowchart LR
  R["4. O'QITUVCHILAR"]
  style R fill:#1e88e5,color:#ffffff,stroke:#1e88e5,font-weight:bold
  S0["O'qituvchilar"]
  R --> S0
  style S0 fill:#d6e9fa,stroke:#1e88e5,stroke-width:2px
  D0_0["Jadval: O'QITUVCHI, TELEFON, GURUH, O'QUVCHI, ISH HAQI"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D0_1["Filtrlar: Ism orqali qidirish, Telefon raqam orqali qidirish, T/R"]
  S0 --- D0_1
  style D0_1 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D0_2["Oynalar: Sms jo'natish, Yangi o'qituvchi qo'shish, Tahrirlash"]
  S0 --- D0_2
  style D0_2 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D0_3["Fanga o'qituvchi biriktirish, Ro'yxatdan o'tgan talabalar"]
  S0 --- D0_3
  style D0_3 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D0_4["Istisno vaqtlarini belgilash"]
  S0 --- D0_4
  style D0_4 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  S1["O'qituvchi profili"]
  R --> S1
  style S1 fill:#d6e9fa,stroke:#1e88e5,stroke-width:2px
  D1_0["Tablar: Asosiy, Guruhlar, Moliya"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D1_1["Amallar: Ish haqi to'lash, Balans tahriri, Guruhga qo'shish"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D1_2["Boshqa filialga o'tkazish"]
  S1 --- D1_2
  style D1_2 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D1_3["Oynalar: Guruhga qo'shish, Ish haqi to'lash, O'qituvchini guruhdan o'chirish"]
  S1 --- D1_3
  style D1_3 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D1_4["Bayram ulushi — Batafsil"]
  S1 --- D1_4
  style D1_4 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  S2["Ustama va KPI"]
  R --> S2
  style S2 fill:#d6e9fa,stroke:#1e88e5,stroke-width:2px
  S3["Bonus va jarima"]
  R --> S3
  style S3 fill:#d6e9fa,stroke:#1e88e5,stroke-width:2px
  D3_0["Oynalar: Bonus biriktirish × Bonus Jarima Turni t"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  D3_1["Yangi tur qo'shish × Bonus Jarima Nomi *"]
  S3 --- D3_1
  style D3_1 fill:#ffffff,stroke:#1e88e5,stroke-width:1px
  S4["O'qituvchi formasi"]
  R --> S4
  style S4 fill:#d6e9fa,stroke:#1e88e5,stroke-width:2px
```

## 5. MOLIYA
```mermaid
flowchart LR
  R["5. MOLIYA"]
  style R fill:#8e24aa,color:#ffffff,stroke:#8e24aa,font-weight:bold
  S0["Kassa"]
  R --> S0
  style S0 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D0_0["Jadval: SANA, NARX, XODIM, TURI, SABAB"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D0_1["Filtrlar: Dan, Gacha, byType"]
  S0 --- D0_1
  style D0_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D0_2["Oynalar: Pul olish yoki qo'yish, Tahrirlash, Yangi xarajat qo'shish"]
  S0 --- D0_2
  style D0_2 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S1["To'lovlar"]
  R --> S1
  style S1 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D1_0["Filtrlar: Ism orqali qidirish, Dan - gacha, byTeacher, byWorker, byCourse"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D1_1["To'lov turi bo'yicha, byTolovType"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D1_2["Oynalar: Eksport ustunlari, Tahrirlash"]
  S1 --- D1_2
  style D1_2 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S2["Qarzdorlar"]
  R --> S2
  style S2 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D2_0["Filtrlar: Ism yoki telefon raqam, searchDate, searchDate2, qcls, holat"]
  S2 --- D2_0
  style D2_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D2_1["O'qituvchi bo'yicha, byGroupStatus"]
  S2 --- D2_1
  style D2_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D2_2["Oynalar: Sms jo'natish, To'lov qilish, To'lov va'dasi, Qarzdorlikdan qaytarish"]
  S2 --- D2_2
  style D2_2 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S3["Qo'shimcha daromad"]
  R --> S3
  style S3 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D3_0["Tablar: Daromadlar, Mahsulotlar, Mahsulot turi, Buyurtmalar, Xaridorlar"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D3_1["Filtrlar: yil/oy/kun, To'lov usuli, Ism orqali qidirish, Sahifada"]
  S3 --- D3_1
  style D3_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D3_2["Oynalar: Yangi buyurtma berish, Tahrirlash, Buyurtmani qabul qilish"]
  S3 --- D3_2
  style D3_2 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D3_3["Yangi daromad qo'shish, Yangi mahsulot qo'shish, Mahsulot turi qo'shish"]
  S3 --- D3_3
  style D3_3 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S4["Xarajatlar"]
  R --> S4
  style S4 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D4_0["Tablar: O'zgaruvchi xarajatlar, O'zgarmas xarajatlar, Xarajat turlari"]
  S4 --- D4_0
  style D4_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D4_1["Xarajatlarni rejalashtirish, Boshqa xodimlar"]
  S4 --- D4_1
  style D4_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D4_2["Jadval: SABAB, XARAJAT TURLARI, Sana, NARX, Xodim, To'lov usuli"]
  S4 --- D4_2
  style D4_2 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D4_3["Qayerdan olinganligi"]
  S4 --- D4_3
  style D4_3 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D4_4["Filtrlar: Sabab bo'yicha"]
  S4 --- D4_4
  style D4_4 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D4_5["Oynalar: Yangi xarajat qo'shish, Tahrirlash, Bo'lim qo'shish"]
  S4 --- D4_5
  style D4_5 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S5["Ish haqi"]
  R --> S5
  style S5 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D5_0["Tablar: Ish haqi, Bonuslar"]
  S5 --- D5_0
  style D5_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D5_1["Jadval: XODIM, Sana, Yaratilgan vaqt, NARX, TO'LOV USULI, Qayerdan olinganligi"]
  S5 --- D5_1
  style D5_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D5_2["Yaratgan foydalanuvchi, Izoh"]
  S5 --- D5_2
  style D5_2 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D5_3["Oynalar: Ish haqi to'lash, Tahrirlash, Bayram ulushi — Batafsil"]
  S5 --- D5_3
  style D5_3 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D5_4["Yangi bonus qo'shish"]
  S5 --- D5_4
  style D5_4 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S6["To'lov turlari"]
  R --> S6
  style S6 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D6_0["Jadval: NOMI, TURI, HOLATI, HARAKATLAR"]
  S6 --- D6_0
  style D6_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D6_1["Oynalar: To'lov turi qo'shish"]
  S6 --- D6_1
  style D6_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S7["Chegirma turlari"]
  R --> S7
  style S7 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D7_0["Jadval: NOMI, SUMMA, CHEGIRMA O'QITUVCHI ULUSHIGA TA'SIR QILADIMI?, Sana"]
  S7 --- D7_0
  style D7_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  D7_1["Oynalar: Qo'shish - Chegirma kategoriyasi, Tahrirlash - Chegirma kategoriyasi"]
  S7 --- D7_1
  style D7_1 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
  S8["Chek sozlama"]
  R --> S8
  style S8 fill:#ead7ef,stroke:#8e24aa,stroke-width:2px
  D8_0["Jadval: NOMI"]
  S8 --- D8_0
  style D8_0 fill:#ffffff,stroke:#8e24aa,stroke-width:1px
```

## 6. HISOBOTLAR
```mermaid
flowchart LR
  R["6. HISOBOTLAR"]
  style R fill:#00897b,color:#ffffff,stroke:#00897b,font-weight:bold
  S0["Pul oqimi"]
  R --> S0
  style S0 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D0_0["Filtrlar: year"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S1["Ish haqi ulushi tahlili"]
  R --> S1
  style S1 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D1_0["Jadval: O'QITUVCHI BO'YICHA, To'lov miqdori:, O'qituvchi uchun ulush, oylik"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D1_1["Qoldiq"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D1_2["Filtrlar: O'qituvchi bo'yicha"]
  S1 --- D1_2
  style D1_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D1_3["Oynalar: Bayram ulushi — Batafsil"]
  S1 --- D1_3
  style D1_3 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S2["Xarajatlar tahlili (kategoriya)"]
  R --> S2
  style S2 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D2_0["Filtrlar: year, month, filial_id"]
  S2 --- D2_0
  style D2_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S3["Qo'shimcha daromadlar tahlili"]
  R --> S3
  style S3 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D3_0["Filtrlar: yil/oy/kun, filial_id"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S4["Chegirmalar tahlili"]
  R --> S4
  style S4 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D4_0["Filtrlar: year, month, filial_id"]
  S4 --- D4_0
  style D4_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S5["Kurs bo'yicha daromad tahlili"]
  R --> S5
  style S5 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D5_0["Jadval: KURS, GURUHLAR, O'QUVCHILAR, O'RTACHA TO'LOV, DAROMAD ↓, REJA, FARQ"]
  S5 --- D5_0
  style D5_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D5_1["ULUSH"]
  S5 --- D5_1
  style D5_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D5_2["Filtrlar: year, month, filial_id"]
  S5 --- D5_2
  style D5_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S6["Ballar hisoboti"]
  R --> S6
  style S6 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D6_0["Jadval: O'QUVCHI, GURUH / USTOZ, OXIRGI BAHO, O'RTACHA, SO'NGGI BAHOLAR"]
  S6 --- D6_0
  style D6_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D6_1["BOG'LANILMAGAN, AMALLAR"]
  S6 --- D6_1
  style D6_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D6_2["Filtrlar: date_dan, date_gacha, ball_range, Ism yoki telefon..."]
  S6 --- D6_2
  style D6_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S7["Davomat umumiy hisobot"]
  R --> S7
  style S7 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D7_0["Jadval: O'QUVCHI, GURUH / USTOZ, AVVALGI DARS, BU OYDA, SABAB, GAPLASHILDIMI"]
  S7 --- D7_0
  style D7_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D7_1["AMALLAR"]
  S7 --- D7_1
  style D7_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D7_2["Filtrlar: date_dan, date_gacha, sabab_id, group_status, course_id, davomat_status"]
  S7 --- D7_2
  style D7_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D7_3["vaqt_status"]
  S7 --- D7_3
  style D7_3 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S8["Xavfli o'quvchilar"]
  R --> S8
  style S8 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D8_0["Jadval: O'QUVCHI, GURUH / USTOZ, XAVF SABABLARI, DAVOMAT / BALL, GAPLASHILDIMI"]
  S8 --- D8_0
  style D8_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D8_1["AMALLAR"]
  S8 --- D8_1
  style D8_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D8_2["Filtrlar: contact_status, date_dan, date_gacha, Qidirish — ism yoki telefon..."]
  S8 --- D8_2
  style D8_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S9["Guruhdan chiqish sabablari"]
  R --> S9
  style S9 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D9_0["Jadval: O'QUVCHI, GURUH / USTOZ, O'CHIRILGAN SANA, SO'NGGI HOLATI, SABAB"]
  S9 --- D9_0
  style D9_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D9_1["KIM O'CHIRGAN, AMALLAR"]
  S9 --- D9_1
  style D9_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D9_2["Filtrlar: Sana oralig'i, Kurs bo'yicha, last_status, reason_id"]
  S9 --- D9_2
  style D9_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D9_3["Qidirish — ism yoki guruh..."]
  S9 --- D9_3
  style D9_3 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S10["O'quvchi ushlab turish (Retention)"]
  R --> S10
  style S10 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D10_0["Filtrlar: date_dan, date_gacha"]
  S10 --- D10_0
  style D10_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S11["Imtihon hisoboti"]
  R --> S11
  style S11 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D11_0["Jadval: Nomi, Umumiy bal, Imtihon nomi, Hisoblash, Sana, Chegirma / Mukofot"]
  S11 --- D11_0
  style D11_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D11_1["Filtrlar: date_start, date_end"]
  S11 --- D11_1
  style D11_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S12["Tanga/Kristal hisoboti"]
  R --> S12
  style S12 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D12_0["Jadval: TALABA, TURI, SONI, SABAB, KIM TOMONIDAN, VAQT"]
  S12 --- D12_0
  style D12_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D12_1["Filtrlar: Dan - gacha, filial_id, point_type, pointable_type, reason_id"]
  S12 --- D12_1
  style D12_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D12_2["creator_id"]
  S12 --- D12_2
  style D12_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S13["CRM Funnel tahlili"]
  R --> S13
  style S13 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D13_0["Tablar: Mas'ul xodimlar, Lidning yo'l xaritasi"]
  S13 --- D13_0
  style D13_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D13_1["Jadval: Mas'ul xodimlar, Неразобранное, Yangi lid, Qayta aloqa, Ma'lumot berildi"]
  S13 --- D13_1
  style D13_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D13_2["Guruh yig'ilmoqda, Uchrashuv belgilandi, Uchrashuvga kelmadi"]
  S13 --- D13_2
  style D13_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D13_3["Filtrlar: Dan - gacha, Ism yoki telefon raqam, filter_responsible_user_id"]
  S13 --- D13_3
  style D13_3 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D13_4["filter_group_deleted, filter_category_id_for_lids"]
  S13 --- D13_4
  style D13_4 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S14["Yo'qotilgan lidlar tahlili"]
  R --> S14
  style S14 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D14_0["Filtrlar: basis, year, course_id, responsible_user_id, reason_id"]
  S14 --- D14_0
  style D14_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S15["Sezonal talaba oqimi"]
  R --> S15
  style S15 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D15_0["Filtrlar: year, course_id"]
  S15 --- D15_0
  style D15_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S16["Lid ma'lumotlari statistikasi"]
  R --> S16
  style S16 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D16_0["Filtrlar: form_id, yil/oy/kun"]
  S16 --- D16_0
  style D16_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S17["O'qituvchi samaradorlik reytingi"]
  R --> S17
  style S17 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D17_0["Jadval: O'rin, Ustoz, O'quvchilar soni, Guruhlar"]
  S17 --- D17_0
  style D17_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S18["O'quvchi ushlab turish"]
  R --> S18
  style S18 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D18_0["Jadval: O'QITUVCHI, GURUHLAR SONI, YANGI O'QUVCHILAR, DOIMIY O'QUVCHILAR"]
  S18 --- D18_0
  style D18_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D18_1["UMUMIY RETENTION (%), YANGI O'QUVCHILAR, FAOLLASHTIRILGAN, CHIQIB KETDI"]
  S18 --- D18_1
  style D18_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D18_2["Filtrlar: O'qituvchi ismi bo'yicha qidirish, year_id, month_id"]
  S18 --- D18_2
  style D18_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S19["Davomat sifati"]
  R --> S19
  style S19 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D19_0["Jadval: O'QITUVCHI, BELGILANGAN, O'Z VAQTIDA, O'RTACHA KECHIKISH, HOLAT"]
  S19 --- D19_0
  style D19_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D19_1["Filtrlar: year, month, Qidirish — o'qituvchi ismi..."]
  S19 --- D19_1
  style D19_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S20["Guruh dolzarbligi"]
  R --> S20
  style S20 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D20_0["Jadval: O'QITUVCHI, O'QUVCHILAR, TO'LDIRILGANLIK, GURUH HOLATI"]
  S20 --- D20_0
  style D20_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D20_1["Filtrlar: Qidirish — o'qituvchi ismi..."]
  S20 --- D20_1
  style D20_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S21["Imtihon va baholar sifati"]
  R --> S21
  style S21 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D21_0["Jadval: O'QITUVCHI, IMTIHON BALI, HOLAT"]
  S21 --- D21_0
  style D21_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D21_1["Filtrlar: date_start, date_end, Qidirish — o'qituvchi ismi..."]
  S21 --- D21_1
  style D21_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S22["SMS va xabarlar"]
  R --> S22
  style S22 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D22_0["Filtrlar: Dan - gacha, Ism orqali qidirish, status_filter, template_filter"]
  S22 --- D22_0
  style D22_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S23["Qo'ng'iroqlar tahlili"]
  R --> S23
  style S23 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D23_0["Jadval: NOMI, TELEFON RAQAM, XODIM, SANA, Vaqt"]
  S23 --- D23_0
  style D23_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D23_1["Filtrlar: Dan, status"]
  S23 --- D23_1
  style D23_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S24["Telegram bot aktivligi"]
  R --> S24
  style S24 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D24_0["Jadval: OTA-ONA (TELEGRAM), BOG'LANGAN O'QUVCHI(LAR), KANAL A'ZOLIGI"]
  S24 --- D24_0
  style D24_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D24_1["/START BOSGAN SANA"]
  S24 --- D24_1
  style D24_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D24_2["Filtrlar: O'quvchi ismi bo'yicha qidirish..."]
  S24 --- D24_2
  style D24_2 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S25["Student app aktivligi"]
  R --> S25
  style S25 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D25_0["Jadval: O'QUVCHI, RAQAMI, OXIRGI ONLINE, BOG'LANILMAGAN, AMALLAR"]
  S25 --- D25_0
  style D25_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
  D25_1["Filtrlar: O'quvchi ismi yoki raqami bo'yicha qidirish..."]
  S25 --- D25_1
  style D25_1 fill:#ffffff,stroke:#00897b,stroke-width:1px
  S26["Takliflar"]
  R --> S26
  style S26 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  S27["Xodimlar faollik hisoboti"]
  R --> S27
  style S27 fill:#d1e9e7,stroke:#00897b,stroke-width:2px
  D27_0["Filtrlar: Sana oralig'i"]
  S27 --- D27_0
  style D27_0 fill:#ffffff,stroke:#00897b,stroke-width:1px
```

## 7. XODIMLAR VA SOZLAMALAR
```mermaid
flowchart LR
  R["7. XODIMLAR VA SOZLAMALAR"]
  style R fill:#6d4c41,color:#ffffff,stroke:#6d4c41,font-weight:bold
  S0["Xodimlar"]
  R --> S0
  style S0 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D0_0["Jadval: XODIM, LAVOZIM, ISH HAQI, FORMA, QO'SHIMCHA MA'LUMOTLAR"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D0_1["Filtrlar: Ism orqali qidirish, Telefon raqam orqali qidirish, byRole"]
  S0 --- D0_1
  style D0_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D0_2["Oynalar: Sms jo'natish, Xodim qo'shish, Tahrirlash"]
  S0 --- D0_2
  style D0_2 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S1["Lavozimlar"]
  R --> S1
  style S1 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D1_0["199 ta ruxsat: bo'lim bo'yicha kira/ko'ra/qo'sha/o'zgartira/o'chira olsin"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D1_1["Oynalar: Lavozim qo'shish, Tahrirlash"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S2["Xodimlar davomati"]
  R --> S2
  style S2 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D2_0["Jadval: F.I.SH, KELDI, KETTI, HARAKAT"]
  S2 --- D2_0
  style D2_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D2_1["Filtrlar: date, Xodim qidirish..."]
  S2 --- D2_1
  style D2_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S3["Davomat hisoboti"]
  R --> S3
  style S3 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D3_0["Jadval: XODIM, KELGAN KUN, KELMAGAN, KECHIKISH, ERTA KETISH, JARIMA"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D3_1["ISHDA BO'LGAN, INTIZOM"]
  S3 --- D3_1
  style D3_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D3_2["Filtrlar: Sanadan, Sanagacha, Lavozim, Saralash"]
  S3 --- D3_2
  style D3_2 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S4["Xodim formalari"]
  R --> S4
  style S4 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  S5["Umumiy sozlamalar"]
  R --> S5
  style S5 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D5_0["Tablar: Tizim sozlamalari, Ma'lumotlar, Logotip"]
  S5 --- D5_0
  style D5_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D5_1["Filtrlar: chegirma_for_teacher, print_after_payment, tolovda_sana_tanlansin"]
  S5 --- D5_1
  style D5_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D5_2["tolovda_chegirma_berish, chegirma_category_required, hasAccessMaosh"]
  S5 --- D5_2
  style D5_2 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D5_3["teacher_oz_hisobotini_kora_olsin"]
  S5 --- D5_3
  style D5_3 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S6["Sabablar"]
  R --> S6
  style S6 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D6_0["Tablar: Sozlamalar, O'quvchi kelmaganda, Activedan o'chirilganda"]
  S6 --- D6_0
  style D6_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D6_1["Sinovdan o'chirilganda, Muzlatilgandan o'chirilganda"]
  S6 --- D6_1
  style D6_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D6_2["Sinovga qaytarilganda, Muzlatilganda, Lid o'chirilganda"]
  S6 --- D6_2
  style D6_2 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D6_3["Filtrlar: O'quvchi kelmaganda (kelmaganlik) sababini belgila"]
  S6 --- D6_3
  style D6_3 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D6_4["O'qituvchi davomat qilganda sabab qo'sha olsin"]
  S6 --- D6_4
  style D6_4 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D6_5["Active talaba o'chirilganda sabab belgilash"]
  S6 --- D6_5
  style D6_5 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D6_6["Oynalar: Yangi sabab kiritish, Tahrirlash"]
  S6 --- D6_6
  style D6_6 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S7["Teglar"]
  R --> S7
  style S7 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D7_0["Jadval: NOMI, TURI, HARAKATLAR"]
  S7 --- D7_0
  style D7_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D7_1["Oynalar: Teg qo'shish"]
  S7 --- D7_1
  style D7_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S8["SMS sotib olish"]
  R --> S8
  style S8 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D8_0["Oynalar: 25, 000 so'm Click"]
  S8 --- D8_0
  style D8_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S9["Shablonlar"]
  R --> S9
  style S9 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D9_0["Jadval: Nomi, IZOH, HOLATI"]
  S9 --- D9_0
  style D9_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D9_1["Oynalar: Shablon yaratish"]
  S9 --- D9_1
  style D9_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S10["Auto SMS"]
  R --> S10
  style S10 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D10_0["Filtrlar: description."]
  S10 --- D10_0
  style D10_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D10_1["Oynalar: Yangi avto sms qo'shish"]
  S10 --- D10_1
  style D10_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S11["Chat sozlamalari"]
  R --> S11
  style S11 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  S12["Billing"]
  R --> S12
  style S12 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D12_0["Filtrlar: Sms sonini kiriting"]
  S12 --- D12_0
  style D12_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D12_1["Oynalar: LC-UP Xizmatlari va Obuna Rejangizni Tan"]
  S12 --- D12_1
  style D12_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  S13["AI integratsiya"]
  R --> S13
  style S13 fill:#e4dedc,stroke:#6d4c41,stroke-width:2px
  D13_0["Tablar: Ulanish, Barcha ulanishlar, So'rovlar jurnali"]
  S13 --- D13_0
  style D13_0 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
  D13_1["Jadval: ILOVA, RUXSAT, ULANGAN, OXIRGI FOYDALANISH"]
  S13 --- D13_1
  style D13_1 fill:#ffffff,stroke:#6d4c41,stroke-width:1px
```

## 8. UMUMIY
```mermaid
flowchart LR
  R["8. UMUMIY"]
  style R fill:#546e7a,color:#ffffff,stroke:#546e7a,font-weight:bold
  S0["Dashboard"]
  R --> S0
  style S0 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D0_0["Davr: Bugun/Hafta/Oy/Dan-gacha"]
  S0 --- D0_0
  style D0_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D0_1["Kartalar: faol/sinov/muzlatilgan o'quvchi, konversiya, lid, guruh, to'lov, daromad"]
  S0 --- D0_1
  style D0_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D0_2["xarajat, ish haqi, qarzdorlik"]
  S0 --- D0_2
  style D0_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D0_3["Reyting: o'qituvchilar (aktiv o'quvchi/kirim/konversiya)"]
  S0 --- D0_3
  style D0_3 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S1["Vazifalar"]
  R --> S1
  style S1 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D1_0["Filtrlar: filter_type, Dan - gacha, user_id, repeat_type, task_type, Taglar"]
  S1 --- D1_0
  style D1_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D1_1["Oynalar: Bajarganligingiz haqida ma'lumot"]
  S1 --- D1_1
  style D1_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D1_2["Izoh / vazifa qo'shish Guruhsiz (umumiy)"]
  S1 --- D1_2
  style D1_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D1_3["Vazifani tahrirlash Guruhsiz (umumiy) Iz"]
  S1 --- D1_3
  style D1_3 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S2["Bildirishnomalar"]
  R --> S2
  style S2 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D2_0["Tablar: Ogohlantirish, Shikoyatlar"]
  S2 --- D2_0
  style D2_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S3["Market"]
  R --> S3
  style S3 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D3_0["Integratsiyalar: Ota-ona bot (baho/davomat xabarnomasi), Students bot, Online PBX"]
  S3 --- D3_0
  style D3_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D3_1["Face ID, Xodimlar davomat boti, SMS, AI"]
  S3 --- D3_1
  style D3_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D3_2["Filtrlar: Integratsiya yoki modulni qidirish"]
  S3 --- D3_2
  style D3_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D3_3["Oynalar: Ota-ona bot sozlamalari, Online PBX, Xodimni biriktirish"]
  S3 --- D3_3
  style D3_3 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D3_4["Face ID Sozlamalari, Xodimlar Davomati Bot Sozlamalar va biri"]
  S3 --- D3_4
  style D3_4 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S4["Arxiv: Lidlar"]
  R --> S4
  style S4 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D4_0["Jadval: FISH, TELEFON RAQAM, KURS, BO'LIM, O'chirilgan sana, Yaratilgan vaqti"]
  S4 --- D4_0
  style D4_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D4_1["Izoh"]
  S4 --- D4_1
  style D4_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D4_2["Filtrlar: Dan - gacha, Yaratilgan vaqti, Ism orqali qidirish"]
  S4 --- D4_2
  style D4_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D4_3["Telefon raqam orqali qidirish"]
  S4 --- D4_3
  style D4_3 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D4_4["Oynalar: Sms jo'natish"]
  S4 --- D4_4
  style D4_4 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S5["Arxiv: Talabalar"]
  R --> S5
  style S5 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D5_0["Jadval: FISH, Telefon raqam, Guruhlar / Boshlanish sanasi, balans"]
  S5 --- D5_0
  style D5_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D5_1["O'chirilgan sana, HARAKATLAR"]
  S5 --- D5_1
  style D5_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D5_2["Filtrlar: paginationCount, Dan - gacha, Ism orqali qidirish"]
  S5 --- D5_2
  style D5_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D5_3["Telefon raqam orqali qidirish"]
  S5 --- D5_3
  style D5_3 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D5_4["Oynalar: Sms jo'natish"]
  S5 --- D5_4
  style D5_4 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S6["Arxiv: O'qituvchilar"]
  R --> S6
  style S6 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D6_0["Jadval: FISH, TELEFON RAQAM, Ish haqi, To'lov usuli, Lavozim, O'chirilgan sana"]
  S6 --- D6_0
  style D6_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D6_1["HARAKATLAR"]
  S6 --- D6_1
  style D6_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S7["Arxiv: Xodimlar"]
  R --> S7
  style S7 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D7_0["Jadval: FISH, Ish haqi, To'lov usuli, Lavozim, O'chirilgan sana, HARAKATLAR"]
  S7 --- D7_0
  style D7_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S8["Arxiv: Guruhlar"]
  R --> S8
  style S8 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D8_0["Jadval: NOMI, NARX, Dars vaqti, Kurs, O'qituvchilar, Dars kunlari"]
  S8 --- D8_0
  style D8_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D8_1["O'chirilgan sana"]
  S8 --- D8_1
  style D8_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D8_2["Filtrlar: Ism orqali qidirish, Narx bo'yicha, Vaqt bo'yicha"]
  S8 --- D8_2
  style D8_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S9["Arxiv: To'lovlar"]
  R --> S9
  style S9 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D9_0["Jadval: SANA, FISH, NARX, To'lov usuli, O'qituvchi bo'yicha, guruh, Xodim"]
  S9 --- D9_0
  style D9_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D9_1["O'chirilgan sana"]
  S9 --- D9_1
  style D9_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D9_2["Filtrlar: Dan, Gacha, Ism orqali qidirish, Sababi bo'yicha"]
  S9 --- D9_2
  style D9_2 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S10["Arxiv: Xarajatlar"]
  R --> S10
  style S10 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D10_0["Jadval: SABAB, XARAJAT TURLARI, TURI, Sana, NARX, Xodim, O'chirilgan sana"]
  S10 --- D10_0
  style D10_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D10_1["Filtrlar: Dan, Gacha"]
  S10 --- D10_1
  style D10_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S11["Arxiv: Qo'shimcha daromadlar"]
  R --> S11
  style S11 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D11_0["Jadval: NARX, Sana, DAROMAD TURI, XARIDOR FISH, Izoh, O'chirilgan sana"]
  S11 --- D11_0
  style D11_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D11_1["Filtrlar: Dan, Gacha, Ism orqali qidirish"]
  S11 --- D11_1
  style D11_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S12["Arxiv: Bonuslar"]
  R --> S12
  style S12 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D12_0["Jadval: SANA, NARX, XODIM, Izoh, O'chirilgan sana"]
  S12 --- D12_0
  style D12_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  S13["Arxiv: Ish haqi"]
  R --> S13
  style S13 fill:#e0e4e7,stroke:#546e7a,stroke-width:2px
  D13_0["Jadval: XODIM, Sana, NARX, TO'LOV USULI, Izoh, O'chirilgan sana"]
  S13 --- D13_0
  style D13_0 fill:#ffffff,stroke:#546e7a,stroke-width:1px
  D13_1["Filtrlar: Dan, Gacha"]
  S13 --- D13_1
  style D13_1 fill:#ffffff,stroke:#546e7a,stroke-width:1px
```
