// Namunaviy (demo) ma'lumotlar — haqiqiy shaxslarga aloqasi yo'q
export default function seed(create, hash) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  // Demo sanalar bugungi kunga nisbatan: dashboard va moliya joriy oyda bo'sh ko'rinmasligi uchun
  const today = new Date(new Date().toISOString().slice(0, 10));
  const iso = d => d.toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
  const phone = () => '+998 ' + pick(['90', '91', '93', '94', '95', '97', '99', '33', '88']) + ' ' + ri(100, 999) + '-' + ri(10, 99) + '-' + ri(10, 99);

  const ids: Record<string, any> = {};
  const mk = (col, arr) => (ids[col] = arr.map(o => create(col, { createdAt: new Date().toISOString(), ...o })));

  // Rollar
  const allPerm = ['students', 'groups', 'teachers', 'finance', 'lids', 'reports', 'settings', 'archive'];
  mk('roles', [
    { name: 'Administrator', permissions: allPerm },
    { name: 'Buxgalter', permissions: ['finance', 'reports'] },
    { name: 'Kassir', permissions: ['finance'] },
    { name: 'Marketolog', permissions: ['lids', 'reports'] },
    { name: 'Operator', permissions: ['lids', 'students'] },
  ]);
  mk('workers', [
    { fullname: 'Admin Topex', phone: '+998 90 123-45-67', password: hash('admin123'), gender: 'Erkak', salary: 3000000, salaryType: 'Oylik', roleId: ids.roles[0] },
    { fullname: 'Dilfuza Karimova', phone: '+998 91 222-33-44', password: hash('demo123'), gender: 'Ayol', salary: 2500000, salaryType: 'Oylik', roleId: ids.roles[1] },
    { fullname: 'Sherzod Aliyev', phone: '+998 93 555-66-77', password: hash('demo123'), gender: 'Erkak', salary: 2000000, salaryType: 'Oylik', roleId: ids.roles[2] },
    { fullname: 'Madina Rasulova', phone: '+998 94 777-88-99', password: hash('demo123'), gender: 'Ayol', salary: 2200000, salaryType: 'Oylik', roleId: ids.roles[4] },
  ]);
  mk('rooms', [1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ name: i + '-xona', capacity: ri(26, 32) })));
  // Fanlar
  const subj = ['Matematika', 'Fizika', 'Kimyo', 'Biologiya', 'Ona tili va adabiyot', 'Ingliz tili', 'Tarix', 'Informatika', 'Rus tili', 'Geografiya'];
  mk('courses', subj.map(name => ({ name, duration: "1 o'quv yili" })));
  const tn = ['Aziza Qodirova', "Nodir Ro'ziyev", 'Gulnora Sobirova', 'Jasur Tursunov', 'Feruza Ismoilova', 'Bobur Hamidov', 'Shahlo Yunusova', 'Otabek Nurmatov', 'Malika Saidova', 'Davron Ergashev'];
  // i-o'qituvchi i-fanni o'tadi
  mk('teachers', tn.map((n, i) => ({ fullname: n, phone: phone(), password: hash('teacher123'), gender: i % 2 ? 'Erkak' : 'Ayol', salary: pick([30, 35, 40]), salaryType: 'Foiz', specialty: subj[i], note: '', active: true })));
  const T = i => ids.teachers[i], C = i => ids.courses[i];
  // Faqat Matematika (0) va Ingliz tili (5) sinfni A/B guruhlarga bo'ladi; B guruh o'qituvchisi alohida
  const splitOf = c => c === 0 ? { split: true, teacherIdB: T(9) } : c === 5 ? { split: true, teacherIdB: T(8) } : { split: false, teacherIdB: null };
  // Yo'nalishlar va ularning o'quv rejasi: [fan indeksi, o'qituvchi indeksi, haftasiga soat]
  const dirs = [
    { name: 'Aniq fanlar', price: 700000, description: 'Matematika, fizika va informatika chuqurlashtirilgan', p: [[0, 0, 6], [1, 1, 4], [7, 7, 3], [5, 5, 3], [4, 4, 3]] },
    { name: 'Tabiiy fanlar', price: 700000, description: 'Biologiya va kimyo chuqurlashtirilgan (tibbiyotga tayyorgarlik)', p: [[3, 3, 4], [2, 2, 4], [0, 0, 3], [5, 5, 3], [4, 4, 3]] },
    { name: 'Filologiya', price: 600000, description: 'Tillar va ijtimoiy fanlar', p: [[4, 4, 5], [5, 5, 5], [8, 8, 3], [6, 6, 3], [9, 9, 2]] },
    { name: 'IT va dasturlash', price: 800000, description: 'Dasturlash, matematika, ingliz tili', p: [[7, 7, 6], [0, 0, 4], [5, 5, 3], [1, 1, 2]] },
  ];
  mk('directions', dirs.map(d => ({ name: d.name, startDate: '2026-09-02', endDate: '2027-06-30', price: d.price, description: d.description, plan: d.p.map(([c, t, h]) => ({ courseId: C(c), teacherId: T(t), hours: h, ...splitOf(c) })) })));

  // Guruhlar (sinflar): har bir yo'nalishda 2 tadan
  const times = [['08:00', '13:00'], ['13:30', '18:30']];
  const groups = [];
  dirs.forEach((d, di) => ['A', 'B'].forEach((L, k) => {
    const t = times[k];
    groups.push({
      name: `${101 + di * 2 + k}-guruh`, directionId: ids.directions[di], teacherId: T(di * 2 + k), price: d.price,
      roomId: ids.rooms[di * 2 + k], days: ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'], timeFrom: t[0], timeTo: t[1],
      startDate: '2026-09-01', endDate: '2027-05-25', note: '',
    });
  }));
  mk('groups', groups);
  mk('classSubjects', groups.flatMap((g, gi) => dirs[Math.floor(gi / 2)].p.map(([c, t, h]) => ({ groupId: ids.groups[gi], courseId: C(c), teacherId: T(t), hours: h, ...splitOf(c) }))));

  // Teglar, to'lov turlari, sabablar, ...
  mk('tags', ['9-sinf', '10-sinf', 'Abituriyent', 'Chegirmali', 'VIP'].map(n => ({ name: n, type: 'Talaba' })).concat(['Instagram', 'Telegram', 'Tavsiya'].map(n => ({ name: n, type: 'Lid' }))));
  mk('paymentTypes', ['Naqd pul', 'Plastik karta', 'Bank hisobi', 'Payme', 'Click'].map(n => ({ name: n, type: n === 'Naqd pul' ? 'Naqd' : 'Naqdsiz', active: true })));
  mk('reasons', [
    { name: 'Kasal', color: '#f59e0b', kind: 'attendance', affectBalance: false, limitTeacherShare: false },
    { name: 'Oilaviy sabab', color: '#3b82f6', kind: 'attendance', affectBalance: false, limitTeacherShare: false },
    { name: "Ustoz o'tkazmadi", color: '#ef4444', kind: 'attendance', affectBalance: false, limitTeacherShare: true },
    { name: "Narx qimmat", color: '#8b5cf6', kind: 'lost' }, { name: "Boshqa markazga ketdi", color: '#64748b', kind: 'lost' },
    { name: "Qiziqish yo'qoldi", color: '#10b981', kind: 'removal' }, { name: "Ko'chib ketdi", color: '#0ea5e9', kind: 'removal' },
  ]);
  mk('discountCategories', [{ name: 'Aksiya 10%', amount: 60000, affectTeacher: false }, { name: 'Imtiyozli', amount: 150000, affectTeacher: true }, { name: "Do'st taklifi", amount: 50000, affectTeacher: false }]);
  mk('expenseCategories', ['Ijara', 'Kommunal', 'Reklama', 'Jihozlar', 'Ofis xarajatlari', 'Boshqa'].map(n => ({ name: n })));
  mk('bonusTypes', [{ name: 'Oy xodimi', valueType: 'Summa', value: 200000 }, { name: 'Kechikish jarimasi', valueType: 'Summa', value: -50000 }]);
  mk('coinReasons', [{ name: 'Faol qatnashdi', coins: 5, crystals: 0 }, { name: "Uyga vazifa a'lo", coins: 3, crystals: 1 }, { name: 'Imtihondan 100%', coins: 20, crystals: 5 }]);
  mk('holidays', [{ name: 'Mustaqillik kuni', date: '2026-09-01', affectBalance: false }, { name: "O'qituvchilar kuni", date: '2026-10-01', affectBalance: false }, { name: 'Navro\'z', date: '2027-03-21', affectBalance: false }]);
  mk('modules', [{ name: 'Algebra', categories: 12 }, { name: 'Geometriya', categories: 9 }, { name: 'Grammatika', categories: 15 }]);
  mk('examTemplates', [{ name: 'Oylik nazorat', passScore: 60, coins: 10, totalScore: 100, active: true }, { name: 'Yakuniy imtihon', passScore: 70, coins: 30, totalScore: 100, active: true }]);
  mk('levelTests', [{ name: 'Ingliz tili — daraja', active: true }, { name: 'Matematika — kirish', active: true }]);
  mk('smsTemplates', [{ name: 'Qarzdorlik eslatmasi', text: "Hurmatli {ism}, {summa} so'm to'lov muddati o'tdi. Tashkent Topexpert Technikum.", active: true }, { name: 'Dars eslatmasi', text: 'Ertaga {vaqt} da darsingiz bor. Topex School.', active: true }]);
  mk('autoSms', [{ type: "To'lov kuni", sendDay: 5, text: "To'lov muddati yaqinlashmoqda.", active: true }]);
  mk('products', [{ name: 'Daftar', price: 8000, coins: 0 }, { name: 'Ruchka', price: 3000, coins: 0 }, { name: 'Futbolka', price: 90000, coins: 150 }]);
  mk('books', [{ type: 'Kitob', name: 'Algebra 9-sinf', note: '', active: true }, { type: 'Audio', name: 'Listening A2', note: '', active: true }]);
  mk('forms', [{ name: 'Sayt lid formasi', title: "Bepul sinov darsiga yoziling", bg: '#eef2ff', thanks: "Rahmat! Tez orada bog'lanamiz." }]);
  mk('referrals', [{ name: 'Do\'st taklifi', leads: 0, amount: 50000, trialCoins: 5, activeCoins: 20 }]);
  mk('news', [{ kind: 'Banner', name: 'Yangi o\'quv yili chegirmasi', until: '2026-12-31' }, { kind: 'Hikoya', name: 'Bitiruvchilar yutug\'i', until: '2026-12-01' }]);
  mk('events', [{ name: 'Ochiq eshiklar kuni', date: '2026-11-02', seats: 100, price: 0, about: 'Ota-onalar uchun tanishuv' }]);
  mk('settings', [{ center: 'Tashkent Topexpert Technikum', adminTg: '@topex_admin', phoneOp: '+998 71 200-00-00', supportTg: '@topex_support', channel: 't.me/topex', instagram: 'instagram.com/topex', youtube: '', region: 'Toshkent', district: 'Chilonzor', lat: '41.2995', lng: '69.2401', printHeader: 'Topex School', printFooter: 'Rahmat!', botToken: '', botWelcome: 'Xush kelibsiz!', botGrade1: '1 baho', botGrade2: '2 baho', botGrade3: '3 baho', botGrade4: '4 baho', botGrade5: '5 baho', botPresent: 'Farzandingiz darsga keldi', botAbsent: 'Farzandingiz darsga kelmadi', smsBalance: 1500, plan: 'Standart' }]);

  // Lid bosqichlari
  const stageNames = ['Неразобранное', 'Yangi lid', 'Qayta aloqa', "Ma'lumot berildi", "Guruh yig'ilmoqda", 'Uchrashuv belgilandi', 'Uchrashuvga kelmadi', 'Uchrashuvga keldi', 'Sinov darsga kirdi', "Qisman to'lov qildi", "To'liq to'lov", "Rad qildi"];
  mk('stages', stageNames.map((n, i) => ({ name: n, order: i })));

  // Talabalar
  const fn = ['Ali', 'Vali', 'Sardor', 'Jasur', 'Dilnoza', 'Madina', 'Aziza', 'Shaxzod', 'Otabek', 'Malika', 'Zilola', 'Behruz', 'Nargiza', 'Umid', 'Sevara', 'Bekzod', 'Kamola', 'Rustam', 'Lola', 'Javlon'];
  const ln = ['Karimov', 'Aliyev', 'Rahimov', 'Tursunov', 'Yusupov', 'Ergashev', 'Qodirov', 'Hasanov', 'Nazarov', 'Abdullayev'];
  const students = [];
  for (let i = 0; i < 90; i++) {
    const f = pick(fn); const female = ['Dilnoza', 'Madina', 'Aziza', 'Malika', 'Zilola', 'Nargiza', 'Sevara', 'Kamola', 'Lola'].includes(f);
    const l = pick(ln) + (female ? 'a' : '');
    students.push({ fullname: `${l} ${f}`, phone: phone(), birth: `${ri(2006, 2012)}-${String(ri(1, 12)).padStart(2, '0')}-${String(ri(1, 28)).padStart(2, '0')}`, gender: female ? 'Ayol' : 'Erkak', tags: [pick(ids.tags.slice(0, 5))], address: 'Toshkent sh.', father: l + ' (ota)', mother: '', note: '', telegram: '', passport: '', email: '', balance: 0, coins: ri(0, 60), crystals: ri(0, 6), createdAt: addDays(today, -ri(5, 70)).toISOString() });
  }
  mk('students', students);

  // Yozilishlar, to'lovlar, davomat
  const enr = [], pay = [], att = [], grades = [];
  const gids = ids.groups;
  const balances = {};
  ids.students.forEach((sid, si) => {
    const gi = si % gids.length; const g = groups[gi]; // har bir o'quvchi bitta guruhda (sinfda)
    enr.push({ studentId: sid, groupId: gids[gi], joinedAt: iso(addDays(today, -ri(10, 60))), startDate: g.startDate, status: pick(['Aktiv', 'Aktiv', 'Aktiv', 'Aktiv', 'Sinov', 'Muzlatilgan']), chargedMonth: iso(today).slice(0, 7), ...(() => { const sc: Record<string, number | null> = Object.fromEntries(dirs[Math.floor(gi / 2)].p.filter(([c]) => splitOf(c).split).map(([c]) => [C(c), si % 7 === 3 ? null : ri(25, 98)])); return { score: sc, sub: Object.fromEntries(Object.entries(sc).map(([c, v]) => [c, v === null ? '' : v >= 60 ? 'A' : 'B'])) }; })() });
    const paidFull = rnd() > 0.4;
    const amount = paidFull ? g.price : (rnd() > 0.5 ? Math.round(g.price / 2) : 0);
    balances[sid] = (balances[sid] || 0) + amount - g.price;
    if (amount) pay.push({ studentId: sid, groupId: gids[gi], amount, methodId: pick(ids.paymentTypes), date: iso(addDays(today, -ri(0, 35))), comment: '', workerId: ids.workers[2], status: "To'langan", tags: [] });
  });
  mk('enrollments', enr); mk('payments', pay);
  ids.students.forEach(sid => { /* balansni keyin yangilaymiz */ });
  // balanslarni yangilash — update orqali emas, qayta yozish uchun oddiy usul: studentlarni qayta yaratmaymiz, balans klientda hisoblanadi
  // Davomat: oxirgi 3 haftaning dars kunlari
  const dn = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  enr.forEach(e => {
    const gi = gids.indexOf(e.groupId); const g = groups[gi];
    for (let d = 21; d >= 0; d--) {
      const dt = addDays(today, -d); if (!g.days.includes(dn[dt.getDay()])) continue;
      // davomat FAN bo'yicha: har dars kunida guruh rejasidagi fanlardan biri
      const plan = dirs[Math.floor(gi / 2)].p; const cIdx = plan[(21 - d) % plan.length][0];
      const r = rnd(); att.push({ groupId: e.groupId, studentId: e.studentId, subjectId: C(cIdx), date: iso(dt), status: r < 0.78 ? 'Keldi' : r < 0.9 ? 'Kelmadi' : 'Sababli' });
    }
  });
  mk('attendance', att);
  // Fanlar bo'yicha baholar (oxirgi 2 hafta)
  const sg = [];
  enr.forEach(e => { const gi = gids.indexOf(e.groupId); dirs[Math.floor(gi / 2)].p.forEach(([c]) => { for (let k = 0; k < 3; k++) sg.push({ groupId: e.groupId, studentId: e.studentId, subjectId: C(c), date: iso(addDays(today, -ri(0, 14))), grade: ri(3, 5) }); }); });
  mk('grades', sg);

  // Lidlar
  const lids = [];
  for (let i = 0; i < 70; i++) {
    const f = pick(fn), l = pick(ln);
    lids.push({ name: `${l} ${f}`, phone: phone(), stageId: pick(ids.stages.slice(0, 11)), directionId: pick(ids.directions), source: pick(['Instagram', 'Telegram', 'Tavsiya', 'Sayt', "Qo'ng'iroq"]), note: '', tags: [], assigneeId: ids.workers[3], stageChangedAt: addDays(today, -ri(0, 20)).toISOString(), createdAt: addDays(today, -ri(0, 40)).toISOString() });
  }
  mk('lids', lids);

  // Xarajatlar, daromadlar, ish haqi, bonus, o'tkazmalar
  const ex = []; for (let i = 0; i < 18; i++) ex.push({ reason: pick(['Ofis ijarasi', 'Elektr', 'Instagram reklama', 'Marker va doska', 'Suv']), categoryId: pick(ids.expenseCategories), amount: ri(2, 40) * 100000, methodId: pick(ids.paymentTypes), source: 'kassa', date: iso(addDays(today, -ri(0, 40))), workerId: ids.workers[1] });
  mk('expenses', ex);
  mk('incomes', [{ product: 'Daftar', amount: 40000, methodId: ids.paymentTypes[0], date: iso(addDays(today, -3)), note: '5 dona', buyer: '' }, { product: 'Futbolka', amount: 180000, methodId: ids.paymentTypes[1], date: iso(addDays(today, -9)), note: '2 dona', buyer: '' }]);
  mk('salaries', ids.teachers.slice(0, 4).map(t => ({ ownerType: 'teacher', ownerId: t, amount: ri(15, 40) * 100000, methodId: ids.paymentTypes[0], date: iso(addDays(today, -ri(1, 20))), note: 'Oylik' })));
  mk('bonuses', [{ workerId: ids.workers[1], amount: 200000, date: iso(addDays(today, -4)), note: 'Oy xodimi', kind: 'bonus' }]);
  mk('transfers', [{ date: iso(addDays(today, -2)), amount: 1500000, workerId: ids.workers[2], type: 'Kassaga qo\'yildi', reason: 'Ish kuni boshlanishi' }]);
  mk('tasks', [{ title: "Qarzdorlarga qo'ng'iroq qilish", note: '', due: iso(addDays(today, 2)), done: false, assigneeId: ids.workers[3] }, { title: "Yangi guruh jadvalini tasdiqlash", note: '', due: iso(addDays(today, 5)), done: false, assigneeId: ids.workers[0] }]);
  mk('notifications', [{ text: "Yangi lid qo'shildi", read: false }, { text: "5 ta talabaning to'lov muddati yaqin", read: false }]);
  mk('workerAttendance', ids.workers.map(w => ({ workerId: w, date: iso(today), came: '08:55', left: '' })));
  mk('discounts', []); mk('calls', [{ name: 'Lid', phone: phone(), workerId: ids.workers[3], date: iso(today), time: '10:15' }]);
  mk('feedback', [{ user: 'Admin Topex', message: 'Hisobotlar bo\'limini kengaytirish', image: '' }]);
  // talabalar balansini saqlash uchun yagona yo'l — JSON ni yangilash
  return { balances, studentIds: ids.students };
};
