# LC-UP sxemasi — Miro uchun Mermaid kodlar

Miro: doska → chap panel «+» → **Diagramming / Code to diagram** (Mermaid) → har blok kodini qo'ying → Create.

## Menyu xaritasi
```mermaid
flowchart LR
  R(("LC-UP admin"))
  R --> n21894785["Dashboard"]
  R --> n45639191["Lidlar"]
  R --> n23023868["Talabalar"]
  R --> n91743279["Guruhlar"]
  R --> n58265038["O'qituvchilar"]
  R --> n17647948["Moliya"]
  n17647948 --> n6985924["Kassa"]
  n17647948 --> n25254436["To'lovlar"]
  n17647948 --> n22124447["Qo'shimcha daromadlar"]
  n17647948 --> n49316410["Xarajatlar"]
  n17647948 --> n83692367["Ish haqi"]
  n17647948 --> n48418056["Qarzdorlar"]
  n17647948 --> n25347294["Ustama va KPI"]
  n17647948 --> n28761268["Bonus va jarima"]
  R --> n63974018["Sozlamalar"]
  n63974018 --> n59514799["Umumiy sozlamalar"]
  n63974018 --> n3903730["Lavozimlar"]
  n63974018 --> n29518660["Xodimlar"]
  n63974018 --> n43039893["Xonalar"]
  n63974018 --> n39914303["Bayram kunlari"]
  n63974018 --> n30120178["Chek sozlama"]
  n63974018 --> n31292022["To'lov turlari"]
  n63974018 --> n3639805["Sabablar"]
  n63974018 --> n39076855["Teglar"]
  n63974018 --> n56267138["Chegirma turlari"]
  n63974018 --> n60930733["Kurslar"]
  n63974018 --> n23630050["Daraja testi"]
  n63974018 --> n71618401["Ballar & Tangalar"]
  n63974018 --> n52629348["Imtihon shablonlar"]
  n63974018 --> n28093434["Sms sotib olish"]
  n63974018 --> n42340070["Shablonlar"]
  n63974018 --> n77749605["Auto sms"]
  n63974018 --> n85084907["Chat sozlamalari"]
  n63974018 --> n31145240["Oddiy forma"]
  n63974018 --> n30632646["Lid formalar"]
  n63974018 --> n14308758["O'qituvchi formasi"]
  n63974018 --> n30834591["Xodim formalari"]
  n63974018 --> n11994440["Referral formalar"]
  n63974018 --> n93354678["Hisob-kitoblar"]
  n63974018 --> n6190175["AI integratsiyasi"]
  R --> n93273814["Hisobotlar"]
  n93273814 --> n24877683["Pul oqimi"]
  n93273814 --> n94579904["Ish haqi ulushi tahlili"]
  n93273814 --> n46550131["Xarajatlar tahlili (kategoriya)"]
  n93273814 --> n5078410["Qo'shimcha daromadlar tahlili"]
  n93273814 --> n73996204["Chegirmalar tahlili"]
  n93273814 --> n75174064["Kurs bo'yicha daromad tahlili"]
  n93273814 --> n39626308["Ballar hisoboti"]
  n93273814 --> n96169028["Davomat umumiy hisobot"]
  n93273814 --> n77603337["Xavfli o'quvchilar"]
  n93273814 --> n14730012["Guruhdan chiqish sabablari"]
  n93273814 --> n70040226["O'quvchi ushlab turish (Retention)"]
  n93273814 --> n31592359["Imtihon hisoboti"]
  n93273814 --> n30454442["Tanga/Kristal hisoboti"]
  n93273814 --> n66216470["CRM Funnel tahlili"]
  n93273814 --> n75411652["Yo'qotilgan lidlar tahlili"]
  n93273814 --> n99840764["Sezonal talaba oqimi"]
  n93273814 --> n26033828["Lid ma'lumotlari statistikasi"]
  n93273814 --> n38001684["O'qituvchi samaradorlik reytingi"]
  n93273814 --> n79065778["O'quvchi ushlab turish"]
  n93273814 --> n73789734["Davomat sifati"]
  n93273814 --> n6557785["Guruh dolzarbligi"]
  n93273814 --> n12369831["Imtihon va baholar sifati"]
  n93273814 --> n15903552["SMS va xabarlar"]
  n93273814 --> n1697043["Qo'ng'iroqlar tahlili"]
  n93273814 --> n76022913["Telegram bot aktivligi"]
  n93273814 --> n44934709["Student app aktivligi"]
  n93273814 --> n12343316["Takliflar"]
  n93273814 --> n9597127["Xodimlar faollik hisoboti"]
  n93273814 --> n73523809["Xodimlar davomati"]
  n93273814 --> n68492301["Vazifalar bajarish hisoboti"]
  R --> n53190970["Arxiv"]
  n53190970 --> n89115297["Lidlar"]
  n53190970 --> n35487470["Talabalar"]
  n53190970 --> n63007652["O'qituvchilar"]
  n53190970 --> n74465030["Xodimlar"]
  n53190970 --> n69211000["Guruhlar"]
  n53190970 --> n92424080["To'lovlar"]
  n53190970 --> n13171279["Xarajatlar"]
  n53190970 --> n37297150["Qo'shimcha daromadlar"]
  n53190970 --> n62732791["Bonuslar"]
  n53190970 --> n27116964["Ish haqi"]
  R --> n58060117["Xodimlar davomati"]
  R --> n44484783["Market"]
```

## O'quvchi hayot sikli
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

## Kurs → Guruh → Dars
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

## Pul oqimi
```mermaid
flowchart LR
  S[To'lov: talaba] --> KS[Kassa: Naqd / Plastik / Bank]
  QD[Qo'shimcha daromad: mahsulot, buyurtma] --> KS
  KS --> XR[Xarajatlar: o'zgaruvchi / o'zgarmas, rejalashtirish]
  KS --> IH[Ish haqi + Bonus/Jarima + Ustama/KPI]
  KS -->|Pul olish / qo'yish / konvert| KS
  KS --> PO[Pul oqimi: reja-fakt]
```

## Lidlar — Kanban
```mermaid
flowchart LR
  P["Lidlar — Kanban"]
  P --> b1["Filtrlar"]
  b1 --> a1["js: toggleLidFilterPanel()"]
  P --> b2["Filtrlarni tozalash"]
  b2 --> a2["js: clearFilter()"]
  P --> b3["Zaxira guruhlar"]
  b3 --> a3["js: zaxira_groups()"]
  P --> b4["Sozlash"]
  P --> b5["Qo'shish"]
  b5 --> a5["server: $emit('change_lid_status','sorov','Sorov')"]
  P --> b6["Lid amallari"]
  P --> m7["Menyu: Sozlash"]
  m7 --> m7_0["Ustun qo'shish"]
  m7 --> m7_1["Ustunlarni sozlash"]
  m7 --> m7_2["Filterlarni sozlash"]
  m7 --> m7_3["Excelga eksport qilish"]
  m7 --> m7_4["Barchaga sms jo'natish"]
  m7 --> m7_5["Auto vazifa"]
  m7 --> m7_6["Masul xodim qo'shish"]
  P --> m8["Menyu: Lid amallari"]
  m8 --> m8_0["SMS"]
  m8 --> m8_1["O'chirish"]
  m8 --> m8_2["Guruhga qo'shish"]
  m8 --> m8_3["Test olish"]
  m8 --> m8_4["Ko'chirish"]
  m8 --> m8_5["Birinchi darsga yozish"]
```

## Talabalar
```mermaid
flowchart LR
  P["Talabalar"]
  P --> b1["Aktiv talabalar hisoboti"]
  b1 --> a1["Aktiv talabalar hisoboti Yanvar Fev<br/>"]
  P --> b2["Exceldan import qilish"]
  b2 --> a2["Exceldan yuklash<br/>"]
  P --> b3["Excel"]
  b3 --> a3["server: exportExcel"]
  P --> b4["Filterlarni sozlash"]
  b4 --> a4["js: filter_open()"]
  P --> b5["Yangi talaba qo'shish"]
  b5 --> a5["Yangi talaba qo'shish<br/>FISH, Telefon raqam, Tug'ilgan sana, Erkak, Ayol, Teglar, Teglar, Manzili"]
  P --> b6["Filtrlar"]
  b6 --> a6["js: toggleStudentFilterPanel()"]
  P --> b7["Filtrlarni tozalash"]
  b7 --> a7["server: clearFilter()"]
  P --> b8["Talaba"]
  b8 --> a8["server: sortAz('az')"]
  P --> b9["Balansni yangilash"]
  b9 --> a9["js: window.livewire.emit('reCalculate')"]
  P --> b10["SMS"]
  b10 --> a10["Sms jo'natish<br/>"]
  P --> b11["Botga xabar"]
  b11 --> a11["Botga SMS yuborish<br/>Yuboruvchi: LC-UP"]
  P --> b12["Talaba amallari"]
  P --> b13[" (password) — (Yopish, Saqlash)
- Modal #edit_student «Talab"]
  P --> m14["Menyu: …"]
  m14 --> m14_0["Tahrirlash"]
  m14 --> m14_1["SMS"]
  m14 --> m14_2["O'chirish"]
```

## Talaba profili
```mermaid
flowchart LR
  P["Talaba profili"]
  P --> b1["Guruhlar"]
  b1 --> a1["modal #guruhlar"]
  P --> b2["Moliya"]
  b2 --> a2["modal #ts-moliya"]
  P --> b3["Izohlar"]
  b3 --> a3["modal #izoh"]
  P --> b4["O'qish"]
  b4 --> a4["modal #ts-oqish"]
  P --> b5["Aloqa"]
  b5 --> a5["modal #ts-aloqa"]
  P --> b6["Tarix"]
  b6 --> a6["modal #history"]
  P --> b7["Sozlamalar"]
  b7 --> a7["modal #student_setting"]
  P --> b8["Davomat & Baho"]
  b8 --> a8["js: davomatBahoOchil('22531')"]
  P --> m9["Menyu: Amallar"]
  m9 --> m9_0["To'lov qilish"]
  m9 --> m9_1["Guruhga qo'shish"]
  m9 --> m9_2["Sms jo'natish"]
  m9 --> m9_3["Tahrirlash"]
  m9 --> m9_4["Talaba balansini tahrirlash"]
  m9 --> m9_5["To'lovni qaytarish"]
  m9 --> m9_6["Boshqa filialga o'tkazish"]
  m9 --> m9_7["O'chirish"]
  P --> m10["Menyu: …"]
  m10 --> m10_0["Faollashtirish"]
  m10 --> m10_1["Boshqa guruhga o'tkazish"]
  m10 --> m10_2["O'chirish"]
```

## Guruhlar
```mermaid
flowchart LR
  P["Guruhlar  `/admin/groups`"]
  P --> b1["Filtr va ustunlarni sozlash"]
  b1 --> a1["js: openGroupIndexSettings()"]
  P --> b2["Yangi guruh qo'shish"]
  b2 --> a2["Yangi guruh qo'shish<br/>Guruh nomi, Kurs, Guruh narxi, Xona, Dushanba, Seshanba, Chorshanba, Payshanba"]
  P --> b3["Filtrlar"]
  b3 --> a3["js: toggleGroupFilterPanel()"]
  P --> b4["Filtrlarni tozalash"]
  b4 --> a4["server: clearFilter()"]
  P --> b5["Guruh amallari"]
  P --> m6["Menyu: …"]
  m6 --> m6_0["Tahrirlash"]
  m6 --> m6_1["O'chirish"]
```

## Guruh ichki
```mermaid
flowchart LR
  P["Guruh ichki"]
  P --> b1["Excelga eksport qilish"]
  b1 --> a1["→ https://topex-school.lc-up.com/admin/excel/export_from_ins"]
  P --> b2["Birinchi darsga yozilganlar"]
  b2 --> a2["server: first_lesson_lidlarini_ochish"]
  P --> b3["arxivlanganlar"]
  b3 --> a3["js: openArchive(this)"]
  P --> b4["Davomat"]
  b4 --> a4["→ #davomat"]
  P --> b5["Baholash"]
  b5 --> a5["js: renderBaholashIndexPage()"]
  P --> b6["Baholash"]
  b6 --> a6["→ #baholash"]
  P --> b7["Chegirma"]
  b7 --> a7["js: renderChegirmaIndexPage()"]
  P --> b8["Chegirma"]
  b8 --> a8["→ #chegirmas"]
  P --> b9["Reyting"]
  b9 --> a9["js: renderNewRating()"]
  P --> b10["Reyting"]
  b10 --> a10["→ #new_rating"]
  P --> b11["Imtihonlar"]
  b11 --> a11["js: renderAndOpenImtixon()"]
  P --> b12["Imtihonlar"]
  b12 --> a12["→ #guruh_imtixon"]
  P --> b13["Tarix"]
  b13 --> a13["js: renderGroupHistory()"]
  P --> b14["Tarix"]
  b14 --> a14["→ #guruh_history"]
  P --> b15["Avg"]
  b15 --> a15["server: change_month('8')"]
  P --> b16["Sen"]
  b16 --> a16["server: change_month('9')"]
  P --> b17["Okt"]
  b17 --> a17["server: change_month('10')"]
  P --> b18["Noy"]
  b18 --> a18["server: change_month('11')"]
  P --> b19["Dek"]
  b19 --> a19["server: change_month('12')"]
  P --> m20["Menyu: …"]
  m20 --> m20_0["sinov darsiga qaytarish"]
  m20 --> m20_1["Boshqa guruhga o'tkazish"]
  m20 --> m20_2["arxivdan o'chirish"]
```

## O'qituvchilar
```mermaid
flowchart LR
  P["O'qituvchilar  `/admin/teachers`"]
  P --> b1["Filtr va ustunlar"]
  b1 --> a1["js: openTeacherIndexSettings()"]
  P --> b2["Sms jo'natish"]
  b2 --> a2["Sms jo'natish<br/>"]
  P --> b3["+ Yangi o'qituvchi qo'shish"]
  b3 --> a3["Yangi o'qituvchi qo'shish<br/>FISH *, Telefon raqam *, ••••••••, Tug'ilgan sana, Ish haqi *, Maosh turi *, Telegram chat ID"]
  P --> b4["Tozalash"]
  b4 --> a4["js: clearTeacherFilter()"]
  P --> b5["O'QITUVCHI ▲"]
  b5 --> a5["server: sort('name')"]
  P --> b6["O'QUVCHI"]
  b6 --> a6["server: sort('students')"]
  P --> b7["ISH HAQI"]
  b7 --> a7["server: sort('sallary')"]
```

## O'qituvchi profili
```mermaid
flowchart LR
  P["O'qituvchi profili"]
  P --> b1["Kartochkalarni yangilash"]
  b1 --> a1["server: refreshCache"]
  P --> b2["Hisobotlar"]
  b2 --> a2["js: tcOpenIshHaqi('2026-12-01','2026-12-13')"]
  P --> b3["Guruhga qo'shish"]
  b3 --> a3["Boshqa guruhga o'tkazish<br/>Guruhni tanlang*, Guruhda saqlab qolish"]
  P --> b4["Boshqa filialga o'tkazish"]
  b4 --> a4["modal #change_teacher_filial"]
  P --> b5["O'qituvchi balansini tahrirlash"]
  b5 --> a5["modal #edit_kashalok_global"]
  P --> b6["Ish haqi to'lash"]
  b6 --> a6["Ish haqi to'lash<br/>O'qituvchi *, Narx *, Sana*, Maosh turini tanlang, kassa, hisob, Izoh"]
  P --> b7["Asosiy"]
  b7 --> a7["server: selectTab('asosiy')"]
  P --> b8["Guruhlar"]
  b8 --> a8["server: selectTab('guruhlar')"]
  P --> b9["Moliya"]
  b9 --> a9["server: selectTab('moliya')"]
```

## Kassa
```mermaid
flowchart LR
  P["Kassa"]
  P --> b1["↗ batafsil"]
  b1 --> a1["js: batafsil('kirim')"]
  P --> b2["Tozalash"]
  b2 --> a2["server: clearFilter"]
```

## To'lovlar
```mermaid
flowchart LR
  P["To'lovlar  `/admin/tolovlars`"]
  P --> b1["To`lovlar hisoboti"]
  b1 --> a1["Aktiv talabalar hisoboti Yanvar Fev<br/>"]
  P --> b2["Excelga olish"]
  b2 --> a2["server: openExportModal"]
  P --> b3["To'lov qilish"]
  b3 --> a3["modal #payment"]
  P --> b4["Filtrlar"]
  b4 --> a4["js: tlToggleFilters()"]
  P --> b5["Sana"]
  b5 --> a5["server: sortBy('sana')"]
  P --> b6["FISH"]
  b6 --> a6["server: sortBy('name')"]
  P --> b7["Narx"]
  b7 --> a7["server: sortBy('summa')"]
```

## Qarzdorlar
```mermaid
flowchart LR
  P["Qarzdorlar"]
  P --> b1["Tahlil"]
  b1 --> a1["server: openAnalytics"]
  P --> b2["Excelga eksport"]
  b2 --> a2["server: export"]
  P --> b3["SMS yuborish"]
  b3 --> a3["Sms jo'natish<br/>"]
  P --> b4["Filtrlar"]
  b4 --> a4["js: qdToggleFilters()"]
  P --> b5["Filtrlarni tozalash"]
  b5 --> a5["server: clearFilter()"]
  P --> b6["Talaba"]
  b6 --> a6["server: sortBy('name')"]
  P --> b7["Balans"]
  b7 --> a7["server: sortBy('debt')"]
  P --> b8["Balanslarni qayta hisoblash"]
  b8 --> a8["js: window.livewire.emit('reCalculate')"]
  P --> b9["Izoh qo'shish"]
  b9 --> a9["js: openNoteModal('student', this.dataset.sid, this.dataset."]
  P --> b10["Amallar"]
  P --> m11["Menyu: Amallar"]
  m11 --> m11_0["SMS"]
  m11 --> m11_1["Qarz to'lash"]
  m11 --> m11_2["Qo'ng'iroq qilish"]
  m11 --> m11_3["Talaba sahifasi"]
```

## Xarajatlar
```mermaid
flowchart LR
  P["Xarajatlar  `/admin/qoshima"]
  P --> b1["O'zgaruvchi xarajatlar"]
  b1 --> a1["→ #contact_all"]
  P --> b2["O'zgarmas xarajatlar"]
  b2 --> a2["→ #contact_groups"]
  P --> b3["Xarajat turlari"]
  b3 --> a3["→ #category_expenses"]
  P --> b4["Xarajatlarni rejalashtirish"]
  b4 --> a4["→ #plan_expenses"]
  P --> b5["Boshqa xodimlar"]
  b5 --> a5["→ #boshqa_hodimlar"]
  P --> b6["Yangi xarajat qo'shish"]
  b6 --> a6["Yangi xarajat qo'shish<br/>Sabab, Bo'limni tanlang, Narx, To'lov usuli, kassa, hisob, Sana, Xodimni tanlang"]
  P --> b7["Tozalash"]
  b7 --> a7["js: clearFilter()"]
  P --> b8["Excelga eksport qilish"]
  b8 --> a8["→ https://topex-school.lc-up.com/admin/excel/export_from_exp"]
  P --> b9["Tozalash"]
  b9 --> a9["js: clearFilterForPlanned()"]
```

## Ish haqi
```mermaid
flowchart LR
  P["Ish haqi  `/admin/boshqa"]
  P --> b1["Ish haqi hisoboti"]
  b1 --> a1["Aktiv talabalar hisoboti Yanvar Fev<br/>"]
  P --> b2["Ish haqi qo'shish"]
  b2 --> a2["Ish haqi to'lash<br/>Qidirish, Narx, Maosh turini tanlang, kassa, hisob, Sana, Izoh"]
  P --> b3["Tozalash"]
  b3 --> a3["js: clearFilter()"]
  P --> b4["Excelga eksport qilish"]
  b4 --> a4["→ https://topex-school.lc-up.com/admin/excel/export_from_sal"]
```
