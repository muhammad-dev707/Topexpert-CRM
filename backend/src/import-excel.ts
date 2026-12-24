// Excel'dan (import/topex9.json) haqiqiy o'quvchilarni CRM bazasiga yuklash.
// Ishlatish: serverni to'xtating, so'ng:  node import-excel.js
// Demo o'quvchi/guruh/to'lov/moliya ma'lumotlari o'chiriladi; sozlamalar, rollar, xodimlar,
// to'lov turlari, lid bosqichlari kabi ma'lumotnomalar saqlanadi. Oldin data/app.before-import.db zaxirasi olinadi.
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { BACKEND_ROOT } from './paths';

const SRC = path.join(BACKEND_ROOT, 'import', 'topex9.json');
// db: ochiq DatabaseSync (server ichidan chaqirilganda) yoki undefined (buyruq qatoridan)
function importExcel(db, { quiet = false } = {}) {
if (!fs.existsSync(SRC)) throw new Error('import/topex9.json topilmadi');
const { students, asOf } = JSON.parse(fs.readFileSync(SRC, 'utf8'));

const ins = db.prepare('INSERT INTO records(col,data) VALUES(?,?)');
const arch = db.prepare("UPDATE records SET archived=1, archived_at=? WHERE col=? AND id=?");
const add = (col, o) => Number(ins.run(col, JSON.stringify(o)).lastInsertRowid);

// Demo bo'lgan va haqiqiy ma'lumot bilan almashtiriladigan kolleksiyalar
const WIPE = ['students', 'groups', 'enrollments', 'payments', 'attendance', 'grades', 'exams', 'directions', 'classSubjects', 'timetable',
  'contracts', 'charges', 'discounts', 'coinLogs', 'removals', 'studentNotes', 'lids', 'calls', 'referrals', 'expenses', 'incomes',
  'salaries', 'bonuses', 'transfers', 'smsLog', 'notifications', 'tasks', 'feedback', 'workerAttendance', 'kpi'];

const MONTH_END = asOf.slice(0, 7); // shu oygacha bo'lgan reja "hisoblangan" deb olinadi (Excel'dagi "bugungi qarzdorlik" kabi)
const START = '2026-09-01', END = '2027-06-30';
const now = new Date().toISOString();

db.exec('BEGIN');
try {
  const del = db.prepare('DELETE FROM records WHERE col=?');
  for (const c of WIPE) del.run(c);

  const payType = db.prepare("SELECT id FROM records WHERE col='paymentTypes' AND archived=0 AND data LIKE '%Bank hisobi%'").get()
    || db.prepare("SELECT id FROM records WHERE col='paymentTypes' AND archived=0 ORDER BY id").get();
  const methodId = payType ? payType.id : null;

  // Yo'nalishlar
  const dirIds = {};
  const dirOf = name => dirIds[name] ??= add('directions', { name, startDate: START, endDate: END, price: 0, description: "Excel'dan import", plan: [] });

  // Guruhlar: Excel'dagi guruh raqami bo'yicha
  const gInfo: Record<string, any> = {};
  for (const s of students) {
    if (!s.group) continue;
    const g = gInfo[s.group] ??= { dirs: {}, courses: {}, monthly: {} };
    if (s.direction) g.dirs[s.direction] = (g.dirs[s.direction] || 0) + 1;
    if (s.course) g.courses[s.course] = (g.courses[s.course] || 0) + 1;
    const m = s.months.find(x => x.plan > 0); if (m) g.monthly[m.plan] = (g.monthly[m.plan] || 0) + 1;
  }
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0];
  const groupIds = {};
  for (const [name, g] of Object.entries(gInfo).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }))) {
    const dir = top(g.dirs) || 'Boshqa';
    groupIds[name] = add('groups', {
      name, directionId: dirOf(dir), course: Number(top(g.courses)) || null, price: Number(top(g.monthly)) || 0,
      teacherId: null, roomId: null, days: ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
      timeFrom: '08:30', timeTo: '13:30', startDate: START, endDate: END, note: "Excel'dan import",
    });
  }
  // Har bir yo'nalish narxi — uning guruhlaridagi eng ko'p oylik to'lov × 10
  for (const [name, id] of Object.entries(dirIds)) {
    const prices = Object.entries(gInfo).filter(([, g]) => top(g.dirs) === name).map(([, g]) => Number(top(g.monthly)) || 0).filter(Boolean);
    if (prices.length) db.prepare('UPDATE records SET data=json_set(data,\'$.price\',?) WHERE id=?').run(prices[0] * 10, id);
  }

  let nStu = 0, nPay = 0, mismatch = [];
  for (const s of students) {
    const planToDate = s.months.filter(m => m.due && m.due.slice(0, 7) <= MONTH_END).reduce((a, m) => a + m.plan, 0);
    const balance = s.paidTotal - planToDate;
    if (Math.max(0, -balance) !== s.debtToday) mismatch.push(`${s.fullname}: ${-balance} / Excel ${s.debtToday}`);
    const monthly = s.months.find(m => m.plan > 0)?.plan || 0;
    const sid = add('students', {
      fullname: s.fullname, phone: s.phone, pinfl: s.pinfl, passport: '', birth: '', gender: /QIZI|QIZ$|OVNA|EVNA|KIZI/i.test(s.fullname) ? 'Ayol' : (/O[‘'`’]?G[‘'`’]?LI|OVICH|EVICH/i.test(s.fullname) ? 'Erkak' : ''),
      course: s.course, groupName: s.group, direction: s.direction || '', contract: s.contract, contractGross: s.contractGross, contractPrev: s.contractPrev,
      discountPct: s.discountPct, paidBefore: s.paidBefore, monthlyPlan: s.months.map(m => ({ due: m.due, plan: m.plan, paid: m.paid })),
      balance, coins: 0, crystals: 0, tags: [], address: '', note: s.left ? "Excel: «ketganlar» ro'yxatida" : '', telegram: '', email: '',
      father: '', mother: '', source: 'Excel import', createdAt: START + 'T00:00:00.000Z',
    });
    nStu++;
    const gid = groupIds[s.group];
    if (gid) add('enrollments', { studentId: sid, groupId: gid, joinedAt: START, startDate: START, status: s.left ? 'Chetlashgan' : 'Aktiv', chargedMonth: MONTH_END, monthlyPrice: monthly, score: {}, sub: {} });
    // To'lovlar: Excel'dagi har oy tushumi bitta to'lov sifatida
    let rest = s.paidTotal;
    s.months.forEach((m, i) => {
      if (!m.paid) return; rest -= m.paid;
      const date = !m.due || m.due > asOf ? asOf : m.due;
      add('payments', { studentId: sid, groupId: gid || null, amount: m.paid, methodId, date, comment: `Excel import: ${i + 1}-oy to'lovi`, status: "To'langan", tags: [] }); nPay++;
    });
    if (rest) { add('payments', { studentId: sid, groupId: gid || null, amount: rest, methodId, date: asOf, comment: "Excel import: oylarga taqsimlanmagan qism", status: "To'langan", tags: [] }); nPay++; }
    if (s.left) arch.run(now, 'students', sid);
  }
  const st = db.prepare("SELECT id,data FROM records WHERE col='settings' ORDER BY id").get();
  if (st) { const d = JSON.parse(st.data); d.importedFrom = { file: 'TOPEX TEXNIKUMI-9 2026-2027.xlsx', asOf, at: now }; db.prepare('UPDATE records SET data=? WHERE id=?').run(JSON.stringify(d), st.id); }
  db.exec('COMMIT');
  if (!quiet) console.log(`Tayyor: ${nStu} o'quvchi, ${Object.keys(groupIds).length} guruh, ${Object.keys(dirIds).length} yo'nalish, ${nPay} to'lov. Sana: ${asOf}`);
  if (mismatch.length) console.log("Qarz Excel'dan farq qilganlar:\n  " + mismatch.join('\n  '));
} catch (e) { db.exec('ROLLBACK'); throw e; }
}
export { importExcel, SRC };

if (require.main === module) {
  const DATA = path.join(BACKEND_ROOT, 'data'), DB = path.join(DATA, 'app.db');
  if (!fs.existsSync(DB)) { console.error('Avval serverni bir marta ishga tushiring (data/app.db yaratiladi)'); process.exit(1); }
  fs.copyFileSync(DB, path.join(DATA, 'app.before-import.db'));
  try { importExcel(new DatabaseSync(DB)); } catch (e) { console.error("Xato, hech narsa o'zgarmadi:", e.message); process.exit(1); }
}
