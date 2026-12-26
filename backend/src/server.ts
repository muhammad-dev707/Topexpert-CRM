// Topex School CRM — nol bog'liqlikdagi server (Node 22+, node:sqlite)
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DatabaseSync } from 'node:sqlite';
import { AsyncLocalStorage } from 'node:async_hooks';
import { BACKEND_ROOT, FRONTEND_DIST, fromBackend, loadEnv } from './paths';
import type { BranchCtx, Queries, Rec } from './types';
import seed from './seed';
import * as importExcelMod from './import-excel';
import payroll from './payroll';
import * as ttStore from './lib/tt/store';
import * as ttApi from './lib/tt/api';
import * as ttImporter from './lib/tt/importer';
import * as ttDemo from './lib/tt/demo';
import * as sheetImport from './lib/sheetImport';
import * as gsheetFinance from './lib/gsheetFinance';
import * as gsheetLedger from './lib/gsheetLedger';
import * as TS from './lib/teacherScope';
loadEnv(); // .env (bo'lsa) — parol va kalitlar kodga yozilmaydi

const PORT = process.env.PORT || 8080;
const IS_PROD = process.env.NODE_ENV === 'production';
// Baza fayli: DB_PATH (masalan Railway volume: /data/app.db). Berilmasa — lokal data/app.db
const DB_FILE = process.env.DB_PATH ? fromBackend(process.env.DB_PATH) : path.join(BACKEND_ROOT, 'data', 'app.db');
const DATA_DIR = path.dirname(DB_FILE);
fs.mkdirSync(DATA_DIR, { recursive: true });
// ---- Filiallar: har bir filial — alohida baza fayli (DATA_DIR/branch-<id>.db). Asosiy baza — DB_FILE.
// Har so'rov o'z filiali kontekstida bajariladi (AsyncLocalStorage); kirish/ruxsatlar har doim asosiy bazadan.
const ALS = new AsyncLocalStorage<BranchCtx>();
const CTX: { main: BranchCtx } = { main: null };
const cur = () => ALS.getStore() || CTX.main;
const inMain = <R>(fn: () => R): R => ALS.run(CTX.main, fn);
const HOME = new AsyncLocalStorage<BranchCtx>(); // so'rov egasining uy bazasi (ruxsat va profil uchun)
const homeCtx = u => (u && u.b && BR_OPEN(u.b)) || CTX.main;
const inHome = <R>(u, fn: () => R): R => ALS.run(homeCtx(u), fn);
const proxyOf = <T extends object>(pick: () => T): T => new Proxy({} as T, { get: (_, k) => { const o = pick(); const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; } });
const db = proxyOf<DatabaseSync>(() => cur().db);
const RECORDS_SCHEMA = `
CREATE TABLE IF NOT EXISTS records(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  col TEXT NOT NULL,
  data TEXT NOT NULL,
  archived INTEGER DEFAULT 0,
  archived_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_col ON records(col, archived);
`;
const mainDb = new DatabaseSync(DB_FILE);
mainDb.exec(RECORDS_SCHEMA);

const hash = (pw, salt = crypto.randomBytes(8).toString('hex')) =>
  salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
// Telefonni solishtirish uchun: faqat raqamlar; 9 xonali O'zbekiston raqamiga 998 qo'shiladi (957902709 = +998 95 790-27-09)
const phoneKey = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 9 ? '998' + d : d; };
const verify = (pw, h) => { const [s] = String(h || '').split(':'); if (!s) return false; const a = Buffer.from(hash(pw, s)), b = Buffer.from(String(h)); return a.length === b.length && crypto.timingSafeEqual(a, b); };

const makeQ = (db: DatabaseSync): Queries => ({
  list: db.prepare('SELECT id,data,archived,archived_at,created_at FROM records WHERE col=? AND archived=? ORDER BY id'),
  get: db.prepare('SELECT id,data,archived,archived_at,created_at FROM records WHERE col=? AND id=?'),
  ins: db.prepare('INSERT INTO records(col,data) VALUES(?,?)'),
  upd: db.prepare('UPDATE records SET data=? WHERE col=? AND id=?'),
  arch: db.prepare("UPDATE records SET archived=1, archived_at=datetime('now') WHERE col=? AND id=?"),
  rest: db.prepare('UPDATE records SET archived=0, archived_at=NULL WHERE col=? AND id=?'),
  del: db.prepare('DELETE FROM records WHERE col=? AND id=?'),
  count: db.prepare('SELECT COUNT(*) c FROM records'),
  all: db.prepare('SELECT col,id,data,archived,archived_at,created_at FROM records ORDER BY id'),
});
CTX.main = { id: '', name: null, db: mainDb, q: makeQ(mainDb), lastBill: 0 };
const q = proxyOf<Queries>(() => cur().q);
const row = r => ({ ...JSON.parse(r.data), id: r.id, _archived: !!r.archived, _archivedAt: r.archived_at, _createdAt: r.created_at });
// Klientga chiqadigan yozuv: xodim/o'qituvchi parol xeshi hech qachon jo'natilmaydi
const SECRET_COLS = new Set<any>(['workers', 'teachers']);
const pub = (col, r) => { if (!r) return r; if (!SECRET_COLS.has(col)) return r; const { password, pwEnc, ...x } = r; return { ...x, hasPassword: !!password, ...(col === 'teachers' && password ? { pwVisible: !!pwEnc } : {}) }; };
// O'qituvchi paroli: xeshdan tashqari CEO ko'ra olishi uchun shifrlangan nusxa (AES-256-GCM, kalit SESSION_SECRET dan). Ro'yxatlarda hech qachon yuborilmaydi.
const pwKey = () => crypto.createHash('sha256').update(String(process.env.SESSION_SECRET || 'topex-local-secret') + ':teacher-pw').digest();
const pwEncrypt = (pw: string) => { const iv = crypto.randomBytes(12); const c = crypto.createCipheriv('aes-256-gcm', pwKey(), iv); const enc = Buffer.concat([c.update(String(pw), 'utf8'), c.final()]); return [iv, c.getAuthTag(), enc].map(b => b.toString('base64')).join('.'); };
const pwDecrypt = (s: string) => { try { const [iv, tag, enc] = String(s).split('.').map(x => Buffer.from(x, 'base64')); const d = crypto.createDecipheriv('aes-256-gcm', pwKey(), iv); d.setAuthTag(tag); return Buffer.concat([d.update(enc), d.final()]).toString('utf8'); } catch { return null; } };
const pubRow = (col, r) => r ? pub(col, row(r)) : null;
const COLS = new Set<any>(['courses','rooms','teachers','workers','roles','groups','students','enrollments','attendance','payments','paymentTypes','expenses','expenseCategories','incomes','products','salaries','bonuses','bonusTypes','transfers','lids','stages','holidays','tags','discountCategories','discounts','reasons','coinReasons','coinLogs','examTemplates','modules','vocab','books','smsTemplates','autoSms','smsLog','forms','referrals','news','events','tasks','notifications','workerAttendance','feedback','calls','settings','levelTests','kpi','grades','exams','certificates','removals','charges','directions','classSubjects','vocabCats','timetable','contracts','studentNotes','smsLog','salaryTariffs','payrolls','auditLog','attUnlocks','teacherNotes']);

function create(col, obj) {
  const r = q.ins.run(col, JSON.stringify(obj));
  return Number(r.lastInsertRowid);
}
// Bo'sh baza: admin ADMIN_PHONE / ADMIN_PASSWORD dan yaratiladi; demo ma'lumotlar faqat SEED_DEMO=true bo'lsa
function initIfEmpty() {
  if (q.count.get().c > 0) return;
  // ADMIN_PHONE da bir nechta raqam bo'lishi mumkin — bu yerda birinchisi, qolganlarini ensureAdmins() yaratadi
  const adminPhone = String(process.env.ADMIN_PHONE || '').split(',')[0].trim();
  const adminPass = String(process.env.ADMIN_PASSWORD || '');
  if (IS_PROD && (!adminPhone || !adminPass)) {
    console.error("Xato: baza bo'sh va production rejimida ADMIN_PHONE va ADMIN_PASSWORD berilishi shart. Server to'xtatildi.");
    process.exit(1);
  }
  if (process.env.SEED_DEMO === 'true') {
    const r = seed(create, hash);
    for (const sid of r.studentIds) {
      const rec = q.get.get('students', sid); const d = JSON.parse(rec.data);
      d.balance = r.balances[sid] || 0; q.upd.run(JSON.stringify(d), 'students', sid);
    }
    console.log("Demo ma'lumotlar yaratildi");
    // import/topex9.json bo'lsa — demo o'quvchilar o'rniga Excel'dagi haqiqiy o'quvchilar yuklanadi
    const imp = importExcelMod;
    if (fs.existsSync(imp.SRC)) { imp.importExcel(db); console.log("Excel'dagi o'quvchilar yuklandi (import/topex9.json)"); }
  }
  if (adminPhone && adminPass) {
    const norm = phoneKey(adminPhone);
    const exists = q.list.all('workers', 0).some(r => phoneKey(JSON.parse(r.data).phone) === norm);
    if (!exists) {
      const roles = q.list.all('roles', 0).map(row);
      const roleId = roles.find(r => (r.permissions || []).includes('ceo'))?.id
        || create('roles', { name: 'Super admin', department: 'Boshqaruv', permissions: ['students', 'groups', 'teachers', 'finance', 'lids', 'reports', 'settings', 'archive', 'salary', 'ceo'], createdAt: new Date().toISOString() });
      create('workers', { fullname: 'Super admin', position: 'Super admin', department: 'Boshqaruv', phone: adminPhone, password: hash(adminPass), salary: 0, salaryType: 'Oylik', roleId, createdAt: new Date().toISOString() });
    }
    console.log('Super admin foydalanuvchisi yaratildi');
  } else if (process.env.SEED_DEMO !== 'true') {
    console.warn("Diqqat: baza bo'sh, Super admin foydalanuvchisi yaratilmadi (ADMIN_PHONE va ADMIN_PASSWORD berilmagan)");
  }
}
initIfEmpty();
// ADMIN_PHONE da vergul bilan bir nechta raqam berilishi mumkin: har biri CEO sifatida kira oladi.
// Raqamli xodim bo'lmasa — CEO yaratiladi (parol ADMIN_PASSWORD); bor, lekin paroli yo'q bo'lsa — parol va CEO roli beriladi.
// Paroli bor xodimga tegilmaydi (parolni o'zi o'zgartirgan bo'lishi mumkin).
function ensureAdmins() {
  const phones = String(process.env.ADMIN_PHONE || '').split(',').map(x => x.trim()).filter(Boolean);
  const pass = String(process.env.ADMIN_PASSWORD || '');
  if (!phones.length || !pass || q.count.get().c === 0) return;
  const roles = q.list.all('roles', 0).map(row);
  let cid = null;
  const ceoRole = () => cid ??= roles.find(r => (r.permissions || []).includes('ceo'))?.id
    || create('roles', { name: 'Super admin', department: 'Boshqaruv', permissions: ['students', 'groups', 'teachers', 'finance', 'lids', 'reports', 'settings', 'archive', 'salary', 'ceo'], createdAt: new Date().toISOString() });
  for (const ph of phones) {
    const norm = phoneKey(ph); if (!norm) continue;
    const ws = q.list.all('workers', 0).map(row);
    const w = ws.find(x => phoneKey(x.phone) === norm);
    // bu raqam boshqa xodimning qo'shimcha raqami bo'lsa — alohida hisob yaratilmaydi
    if (!w && ws.some(x => x.phone2 && phoneKey(x.phone2) === norm)) continue;
    if (!w) { const roleId = ceoRole(); create('workers', { fullname: 'Super admin', position: 'Super admin', department: 'Boshqaruv', phone: '+998 ' + norm.slice(3).replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2-$3-$4'), password: hash(pass), salary: 0, salaryType: 'Oylik', roleId, roleIds: [roleId], createdAt: new Date().toISOString() }); console.log('Super admin hisobi yaratildi: ' + norm); }
    else if (!w.password) { const roleId = ceoRole(); const d = { ...w, password: hash(pass), roleId, roleIds: [...new Set<any>([roleId, ...(w.roleIds || [])])] }; for (const k of Object.keys(d)) if (k === 'id' || k.startsWith('_')) delete d[k]; q.upd.run(JSON.stringify(d), 'workers', w.id); console.log('Super admin paroli qo\'yildi: ' + norm); }
  }
}
ensureAdmins();
// «CEO» lavozimi (roli) bo'lmasa — yaratiladi; uni xodimga CEO (yoki CEO tayinlanmaguncha Administrator) biriktiradi
if (!q.list.all('roles', 0).some(r => (JSON.parse(r.data).permissions || []).includes('ceo')))
  create('roles', { name: 'Super admin', department: 'Boshqaruv', permissions: ['students', 'groups', 'teachers', 'finance', 'lids', 'reports', 'settings', 'archive', 'salary', 'ceo'], createdAt: new Date().toISOString() });

// ---- Biznes operatsiyalar: pul va balans FAQAT serverda, har biri bitta tranzaksiyada hisoblanadi.
// Javob: { changed: { kolleksiya: [yozuvlar] }, removed: { kolleksiya: [id] } } — klient o'z keshini shu bilan yangilaydi.
class Bad extends Error { code: number; constructor(m: string, code = 400) { super(m); this.code = code; } }
const num = v => Number(v) || 0;
const todayStr = () => new Date().toISOString().slice(0, 10);
const cleanIn = d => { const o = { ...d }; delete o.id; delete o.hasPassword; for (const k of Object.keys(o)) if (k.startsWith('_')) delete o[k]; return o; };
const getRec = (col, id) => { const r = id ? q.get.get(col, Number(id)) : null; return r && !r.archived ? row(r) : null; };
const putRec = (col, rec) => { q.upd.run(JSON.stringify(cleanIn(rec)), col, rec.id); return row(q.get.get(col, rec.id)); };
const addRec = (col, d) => row(q.get.get(col, create(col, { ...cleanIn(d), createdAt: d.createdAt || new Date().toISOString() })));
function tx(fn) { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }
// Yo'nalish narxi — YILLIK kontrakt; o'quv yili 10 oy, oylik to'lov = yillik / 10
const STUDY_MONTHS = 10;
const yearlyOf = g => num(getRec('directions', g?.directionId)?.price) || num(g?.price);
const groupPriceOf = g => Math.round(yearlyOf(g) / STUDY_MONTHS);
// Yo'nalishning o'qish oylari (YYYY-MM): boshlanish–tugash sanasi oralig'i, ko'pi bilan 10 oy.
// Sana berilmagan bo'lsa — joriy o'quv yili (sentabr–iyun).
function studyMonths(g, ref = todayStr()) {
  const d = getRec('directions', g?.directionId) || {};
  let from = String(d.startDate || '').slice(0, 7), to = String(d.endDate || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(from)) { const [y, m] = ref.slice(0, 7).split('-').map(Number); const sy = m >= 9 ? y : y - 1; from = `${sy}-09`; to = `${sy + 1}-06`; }
  const out = []; let [y, m] = from.split('-').map(Number);
  while (out.length < STUDY_MONTHS) { const k = `${y}-${String(m).padStart(2, '0')}`; if (/^\d{4}-\d{2}$/.test(to) && k > to) break; out.push(k); if (++m > 12) { m = 1; y++; } }
  return out;
}
// Yozilish uchun shu oygacha (shu oy ham) hali yechilmagan o'qish oylari
const dueMonths = (e, g, mon) => { const join = String(e.startDate || e.joinedAt || '').slice(0, 7); return studyMonths(g, mon + '-01').filter(k => k <= mon && k > (e.chargedMonth || '') && (!join || k >= join)); };
const studentOrFail = id => { const s = getRec('students', id); if (!s) throw new Bad('Talaba topilmadi', 404); return s; };
// Oylik chegirmalar: discounts.months = { 'YYYY-MM': summa } — shu oy yechiladigan to'lovdan ayiriladi
const discList = () => q.list.all('discounts', 0).map(row).filter(d => d.months);
const discOf = (list, sid, gid, m) => list.reduce((x, d) => x + (Number(d.studentId) === Number(sid) && Number(d.groupId) === Number(gid) ? num(d.months[m]) : 0), 0);
const chargeFor = (list, sid, gid, price, months) => months.reduce((x, m) => x + Math.max(0, price - discOf(list, sid, gid, m)), 0);
const addBalance = (st, delta) => putRec('students', { ...st, balance: num(st.balance) + delta });

const OPS = {
  // To'lov qabul qilish: to'lov yoziladi, balans oshadi
  pay(b, user) {
    const st = studentOrFail(b.studentId); const amount = num(b.amount);
    if (amount <= 0) throw new Bad("Summa 0 dan katta bo'lishi kerak");
    const p = addRec('payments', { ...b, studentId: st.id, groupId: Number(b.groupId) || null, amount, date: b.date || todayStr(), workerId: user.id, status: "To'langan", tags: b.tags || [] });
    return { changed: { payments: [p], students: [addBalance(st, amount)] } };
  },
  // To'lovni bekor qilish: arxivga, balansdan ayriladi (ikki marta bekor qilib bo'lmaydi)
  revertPayment(b) {
    const r = q.get.get('payments', Number(b.id)); if (!r) throw new Bad("To'lov topilmadi", 404);
    if (r.archived) throw new Bad("Bu to'lov allaqachon bekor qilingan");
    const p = row(r); q.arch.run('payments', p.id);
    const st = getRec('students', p.studentId);
    return { changed: st ? { students: [addBalance(st, -num(p.amount))] } : {}, removed: { payments: [p.id] } };
  },
  // Shartnomani tahrirlash: summa o'zgarsa — yozilishning oylik narxi (yillik / 10) yangilanadi va
  // allaqachon yechilgan oylar farqi balansga tuzatiladi (bitta tranzaksiyada)
  editContract(b) {
    const c = getRec('contracts', b.id); if (!c) throw new Bad('Shartnoma topilmadi', 404);
    const number = String(b.number ?? c.number).trim(); if (!number) throw new Bad('Shartnoma raqamini kiriting');
    if (q.list.all('contracts', 0).map(row).some(x => x.id !== c.id && String(x.number).toLowerCase() === number.toLowerCase())) throw new Bad('Bu raqamli shartnoma allaqachon bor');
    const baseAmount = num(b.baseAmount), discount = String(b.discount ?? c.discount ?? '0');
    if (!(baseAmount > 0) && discount !== 'grant') throw new Bad('Shartnoma summasini kiriting');
    const amount = discount === 'grant' ? 0 : discount === 'manual' ? num(b.manual) : Math.round(baseAmount * (1 - (num(discount) || 0) / 100));
    if (discount === 'manual' && !(amount >= 0)) throw new Bad("Summani qo'lda yozing");
    const nc = putRec('contracts', { ...c, number, date: b.date || c.date, baseAmount, discount, amount, note: b.note ?? c.note ?? '' });
    const changed: Record<string, Rec[]> = { contracts: [nc] };
    if (amount !== num(c.amount)) {
      const g = getRec('groups', c.groupId);
      const en = q.list.all('enrollments', 0).map(row).find(e => e.studentId === c.studentId && e.groupId === c.groupId);
      if (en && g) {
        const oldM = en.monthlyPrice != null ? num(en.monthlyPrice) : groupPriceOf(g), newM = Math.round(amount / STUDY_MONTHS);
        const chargedN = en.chargedMonth ? dueMonths({ ...en, chargedMonth: null }, g, en.chargedMonth).length : 0;
        changed.enrollments = [putRec('enrollments', { ...en, monthlyPrice: newM, yearly: amount })];
        const delta = (newM - oldM) * chargedN; const st = getRec('students', c.studentId);
        if (delta && st) changed.students = [addBalance(st, -delta)];
      }
    }
    return { changed };
  },
  // Chegirma: summa (oyiga) yoki foiz; muddati — bir oy, yil oxirigacha yoki semestr oxirigacha.
  // Har oy uchun chegirma summasi yoziladi; allaqachon yechilgan oylar uchun balansga darhol qaytariladi,
  // keyingi oylar esa yechilayotganda (billMonth) kamroq yechiladi.
  discount(b) {
    const st = studentOrFail(b.studentId); const g = getRec('groups', b.groupId); if (!g) throw new Bad('Guruh topilmadi', 404);
    const en = q.list.all('enrollments', 0).map(row).find(e => e.studentId === st.id && e.groupId === g.id);
    if (!en) throw new Bad("Talaba bu guruhda emas");
    const kind = b.kind === 'percent' ? 'percent' : 'sum', value = num(b.value);
    if (!(value > 0)) throw new Bad("Chegirma miqdori 0 dan katta bo'lishi kerak");
    if (kind === 'percent' && value > 100) throw new Bad("Foiz 100 dan oshmasligi kerak");
    const period = ['month', 'year', 'semester'].includes(b.period) ? b.period : 'month';
    const all = studyMonths(g), cur = todayStr().slice(0, 7);
    const start = all.includes(b.startMonth) ? b.startMonth : all.find(m => m >= cur) || all[all.length - 1];
    const until = period === 'month' ? start : period === 'year' ? all[all.length - 1] : (/^\d{4}-\d{2}$/.test(b.untilMonth || '') ? b.untilMonth : start);
    const ms = all.filter(m => m >= start && m <= until);
    if (!ms.length) throw new Bad("Chegirma muddati o'qish oylariga to'g'ri kelmadi");
    const monthly = en.monthlyPrice != null ? num(en.monthlyPrice) : groupPriceOf(g);
    const per = kind === 'percent' ? Math.round(monthly * value / 100) : Math.min(value, monthly);
    const dl = discList(), months: Record<string, number> = {};
    for (const m of ms) { const left = Math.max(0, monthly - discOf(dl, st.id, g.id, m)); const a = Math.min(per, left); if (a > 0) months[m] = a; }
    const total = Object.values(months).reduce((x, y) => x + y, 0);
    if (!total) throw new Bad("Bu oylar uchun to'lov allaqachon to'liq chegirilgan");
    const join = String(en.startDate || en.joinedAt || '').slice(0, 7);
    const credited = Object.entries(months).reduce((x, [m, a]) => x + (m <= (en.chargedMonth || '') && (!join || m >= join) ? a : 0), 0);
    const d = addRec('discounts', { studentId: st.id, groupId: g.id, categoryId: b.categoryId || null, kind, value, period, months, amount: total, from: start + '-01', to: ms[ms.length - 1] + '-01', note: b.note || '' });
    return { changed: { discounts: [d], ...(credited ? { students: [addBalance(st, credited)] } : {}) } };
  },
  // Chegirmani bekor qilish: allaqachon yechilgan oylar uchun berilgan summa balansdan qaytarib olinadi
  removeDiscount(b) {
    const d = getRec('discounts', b.id); if (!d) throw new Bad('Chegirma topilmadi', 404);
    const st = studentOrFail(d.studentId);
    let back = 0;
    if (d.months) { const en = q.list.all('enrollments', 0).map(row).find(e => e.studentId === st.id && e.groupId === Number(d.groupId)); const join = String(en?.startDate || en?.joinedAt || '').slice(0, 7); back = en ? Object.entries(d.months).reduce((x, [m, a]) => x + (m <= (en.chargedMonth || '') && (!join || m >= join) ? num(a) : 0), 0) : 0; }
    else back = num(d.amount);
    q.arch.run('discounts', d.id);
    return { removed: { discounts: [d.id] }, ...(back ? { changed: { students: [addBalance(st, -back)] } } : {}) };
  },
  // Guruhga qo'shish: takror va xona sig'imi tekshiriladi; «Aktiv» bo'lsa joriy oy narxi yechiladi
  enroll(b) {
    const st = studentOrFail(b.studentId); const g = getRec('groups', b.groupId); if (!g) throw new Bad('Guruh topilmadi', 404);
    const ens = q.list.all('enrollments', 0).map(row).filter(e => e.groupId === g.id);
    if (ens.some(e => e.studentId === st.id)) throw new Bad('Talaba bu guruhda allaqachon bor');
    const room = getRec('rooms', g.roomId);
    if (room && num(room.capacity) && ens.length >= num(room.capacity)) throw new Bad(`Xona sig'imi (${room.capacity}) to'ldi`);
    const status = b.status || 'Aktiv';
    const mon = todayStr().slice(0, 7);
    const monthlyPrice = b.monthlyPrice != null ? num(b.monthlyPrice) : groupPriceOf(g);
    // o'qish boshlangan oydan joriy oygacha (muddat ichida) yechiladi; muddat boshlanmagan bo'lsa — birinchi oyda avtomatik
    const due = status === 'Aktiv' ? dueMonths({ startDate: b.startDate, joinedAt: b.joinedAt, chargedMonth: null }, g, mon) : [];
    const e = addRec('enrollments', { ...b, studentId: st.id, groupId: g.id, status, monthlyPrice, yearly: b.yearly != null ? num(b.yearly) : yearlyOf(g), chargedMonth: due.length ? due[due.length - 1] : null });
    const changed: Record<string, Rec[]> = { enrollments: [e] };
    if (due.length) changed.students = [addBalance(st, -chargeFor(discList(), st.id, g.id, monthlyPrice, due))];
    return { changed };
  },
  // Sinov yozilishini faol holatga o'tkazish: balansga bir marta guruh narxi yechiladi
  activateEnrollment(b) {
    const en = q.list.all('enrollments', 0).map(row).find(e => e.id === Number(b.enrollmentId));
    if (!en) throw new Bad('Yozilish topilmadi', 404);
    if (en.status === 'Aktiv') return { changed: { enrollments: [en] } };
    const g = getRec('groups', en.groupId); if (!g) throw new Bad('Guruh topilmadi', 404);
    const st = studentOrFail(en.studentId);
    const mon = todayStr().slice(0, 7);
    // shartnoma summasi (chegirma bilan) berilgan bo'lsa — oylik shundan
    const price = b.monthlyPrice != null ? num(b.monthlyPrice) : en.monthlyPrice != null ? num(en.monthlyPrice) : groupPriceOf(g);
    // sinovdan o'qishga o'tganda: joriy oydan boshlab yechiladi (sinov oylari to'lanmaydi)
    const due = dueMonths({ startDate: mon, chargedMonth: en.chargedMonth }, g, mon);
    const updated = putRec('enrollments', { ...en, status: 'Aktiv', startDate: en.startDate && en.startDate.slice(0, 7) >= mon ? en.startDate : mon + '-01', chargedMonth: due.length ? due[due.length - 1] : en.chargedMonth || null, monthlyPrice: price, yearly: b.yearly != null ? num(b.yearly) : en.yearly || yearlyOf(g) });
    return { changed: { enrollments: [updated], ...(due.length ? { students: [addBalance(st, -chargeFor(discList(), st.id, g.id, price, due))] } : {}) } };
  },
  // Oylik hisob-kitob: shu oy hali yechilmagan barcha faol yozilishlardan guruh narxi yechiladi
  billMonth(b) {
    const mon = /^\d{4}-\d{2}$/.test(b.month || '') ? b.month : todayStr().slice(0, 7);
    const students = new Map(), enrollments = [], dl = discList();
    for (const e of q.list.all('enrollments', 0).map(row)) {
      if (e.status !== 'Aktiv' || e.chargedMonth === mon) continue;
      const g = getRec('groups', e.groupId); const st = students.get(e.studentId) || getRec('students', e.studentId);
      if (!g || !st) continue;
      // o'qish muddati ichidagi, hali yechilmagan oylar (server ishlamagan oylar ham qo'shiladi)
      const due = dueMonths(e, g, mon); if (!due.length) continue;
      const price = e.monthlyPrice != null ? num(e.monthlyPrice) : groupPriceOf(g); // shaxsiy (chegirmali) oylik bo'lsa shu
      students.set(st.id, addBalance(st, -chargeFor(dl, st.id, g.id, price, due)));
      enrollments.push(putRec('enrollments', { ...e, chargedMonth: due[due.length - 1], monthlyPrice: price }));
    }
    return { changed: { students: [...students.values()], enrollments }, count: enrollments.length, month: mon };
  },
  // O'qituvchiga berilgan vazifa: o'qituvchi qabul qiladi, keyin bajarilganini tasdiqlaydi (izoh bilan)
  teacherTask(b, user) {
    const t = getRec('tasks', b.id); if (!t) throw new Bad('Vazifa topilmadi', 404);
    if (!t.teacherId) throw new Bad("Bu vazifa o'qituvchiga berilmagan");
    if (user.isTeacher && Number(t.teacherId) !== Number(user.id)) throw new Bad('Bu vazifa sizga berilmagan', 403);
    const now = new Date().toISOString(); const st = t.status || (t.done ? 'done' : 'new');
    let next;
    if (b.action === 'accept') { if (st !== 'new') throw new Bad('Vazifa allaqachon qabul qilingan'); next = { ...t, status: 'accepted', acceptedAt: now }; }
    else if (b.action === 'done') { if (st === 'done') throw new Bad('Vazifa allaqachon bajarilgan'); next = { ...t, status: 'done', done: true, acceptedAt: t.acceptedAt || now, doneAt: now, doneNote: String(b.note || '').trim().slice(0, 1000) }; }
    else throw new Bad("Noma'lum amal");
    return { changed: { tasks: [putRec('tasks', next)] } };
  },
  // Tanga / kristall
  coins(b, user) {
    const st = studentOrFail(b.studentId); const coins = num(b.coins), crystals = num(b.crystals);
    const reason = getRec('coinReasons', b.reasonId)?.name || '';
    const s2 = putRec('students', { ...st, coins: num(st.coins) + coins, crystals: num(st.crystals) + crystals });
    const log = addRec('coinLogs', { ...b, studentId: st.id, coins, crystals, reason, by: user.fullname, date: new Date().toISOString() });
    return { changed: { students: [s2], coinLogs: [log] } };
  },
};

// O'qituvchilar ish haqi moduli (payroll.js): hisob-kitob faqat serverda
const payOf = c => c.PAY || (c.PAY = payroll({ q, row, getRec, putRec, addRec, Bad, num, dayStarts: (tid, from, to) => cur().TT?.teacherDayStarts(tid, from, to) || new Map() }));
const PAY = payOf(CTX.main);
tx(() => PAY.init());
Object.assign(OPS, PAY.ops);

// O'quvchilar oylik to'lovini avtomatik yechish: soatiga ko'pi bilan bir marta tekshiriladi
function billTick() {
  const c = cur(); if (Date.now() - c.lastBill < 3600e3) return; c.lastBill = Date.now();
  try { const r = tx(() => OPS.billMonth({})); if (r.count) console.log(`Oylik to'lov yechildi: ${r.count} ta yozilish (${r.month})`); }
  catch (e) { console.error("Oylik to'lov hisobi:", e.message); }
}

// ---- sessions
// Sessiya imzolangan cookie'da (serverless'da ham saqlanadi)
const SECRET = process.env.SESSION_SECRET || 'topex-local-secret';
if (IS_PROD && !process.env.SESSION_SECRET) console.warn("Diqqat: SESSION_SECRET berilmagan — standart kalit ishlatilmoqda, sessiyalarni qalbakilashtirish mumkin. Uzun tasodifiy qiymat bering.");
const HTTPS = IS_PROD;
const SESSION_DAYS = 30;
// maxAge null — brauzer yopilganda o'chadigan sessiya cookie («Eslab qolish» belgilanmagan)
const COOKIE = (v, maxAge) => `sid=${v}; Path=/; HttpOnly; SameSite=Lax${maxAge == null ? '' : `; Max-Age=${maxAge}`}${HTTPS ? '; Secure' : ''}`;
const sign = obj => { const b = Buffer.from(JSON.stringify(obj)).toString('base64url'); return b + '.' + crypto.createHmac('sha256', SECRET).update(b).digest('base64url'); };
const unsign = t => { const [b, m] = String(t || '').split('.'); if (!b || !m) return null; const ok = crypto.createHmac('sha256', SECRET).update(b).digest('base64url'); if (ok.length !== m.length || !crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(m))) return null; try { return JSON.parse(Buffer.from(b, 'base64url').toString()); } catch { return null; } };
const parseCookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(s => s.trim().split('=')).filter(a => a[0]));
// Parol izi: parol almashsa, eski sessiyalar avtomatik bekor bo'ladi
const pwMark = h => crypto.createHmac('sha256', SECRET).update(String(h || '')).digest('base64url').slice(0, 16);
const sessionFor = (u, isTeacher, days = SESSION_DAYS, b = '') => sign({ id: u.id, t: isTeacher ? 1 : 0, pv: pwMark(u.password), exp: Date.now() + days * 864e5, ...(b ? { b } : {}) });
// Har so'rovda foydalanuvchi bazadan qayta o'qiladi: o'chirilgan/arxivlangan bo'lsa yoki roli o'zgarsa — darhol kuchga kiradi
const userOf = req => {
  const t = unsign(parseCookies(req).sid);
  if (!t || !t.id || !t.exp || t.exp < Date.now()) return null;
  const c = t.b ? BR_OPEN(t.b) : CTX.main; if (!c) return null; // filial o'chirilgan bo'lsa — sessiya yaroqsiz
  return ALS.run(c, () => {
    const u = getRec(t.t ? 'teachers' : 'workers', t.id);
    if (!u || t.pv !== pwMark(u.password)) return null;
    return { id: u.id, fullname: u.fullname, phone: u.phone, roleId: u.roleId || null, isTeacher: !!t.t, b: t.b || '' };
  });
};
// ---- Ruxsatlar. Eng yuqori huquq — CEO (rolda 'ceo' ruxsati): parollar, xodimlar, lavozimlar, sozlamalar,
// zaxira nusxa va butunlay o'chirish faqat Super admin'da. Administrator bularni qila olmaydi.
// Bazada hali CEO tayinlanmagan bo'lsa, «Sozlamalar» ruxsatli xodim vaqtincha CEO huquqida (CEO tayinlashi uchun).
const permsOf = (u): string[] => (!u || u.isTeacher) ? [] : inHome(u, () => getRec('roles', u.roleId)?.permissions || []);
const ceoAssigned = () => q.list.all('workers', 0).some(r => (getRec('roles', JSON.parse(r.data).roleId)?.permissions || []).includes('ceo'));
const isCeo = u => { const p = permsOf(u); return p.includes('ceo') || (p.includes('settings') && !inHome(u, ceoAssigned)); };
const ADMIN_COLS = new Set<any>(['workers', 'roles', 'settings']);           // faqat Super admin o'zgartiradi
const FINANCE_COLS = new Set<any>(['payments', 'expenses', 'incomes', 'salaries', 'bonuses', 'transfers', 'charges', 'discounts', 'contracts', 'paymentTypes', 'expenseCategories']);
const FINANCE_OPS = new Set<any>(['pay', 'revertPayment', 'discount', 'removeDiscount', 'billMonth', 'editContract']);
// ---- Davomat vaqti (Toshkent, UTC+5): o'qituvchi faqat BUGUNGI davomatni 08:30–18:00 oralig'ida belgilaydi.
// Boshqa paytda — O'quv bo'limi xodimi yoki CEO «ochib bergan» (attUnlocks) sanalar uchun, muddati tugaguncha.
const ATT_FROM = 8 * 60 + 30, ATT_TO = 18 * 60;
const tashNow = () => { const d = new Date(Date.now() + 5 * 3600e3); return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
const canUnlockAtt = u => !!u && !u.isTeacher && (isCeo(u) || inHome(u, () => getRec('workers', u.id)?.department) === "O'quv bo'limi");
const attUnlocked = (u, date, groupId) => q.list.all('attUnlocks', 0).map(row).some(x => x.from <= date && date <= x.to && Date.parse(x.until) > Date.now() && (!x.teacherId || Number(x.teacherId) === u.id) && (!x.groupId || Number(x.groupId) === Number(groupId)));
function attGuard(u, date, groupId) {
  if (!u.isTeacher) return;
  const n = tashNow(); date = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Bad("Davomat sanasi noto'g'ri");
  if (date > n.date) throw new Bad("Kelajakdagi kun uchun davomat qilib bo'lmaydi", 403);
  if (attUnlocked(u, date, groupId)) return;
  if (date === n.date && n.min >= ATT_FROM && n.min < ATT_TO) return;
  throw new Bad(date === n.date ? "Davomat vaqti 08:30–18:00. Hozir davomat yopiq — O'quv bo'limiga murojaat qiling" : "Bu kun davomati yopilgan. Ochib berish uchun O'quv bo'limiga murojaat qiling", 403);
}
// Baho faqat davomatda «Keldi» deb belgilangan o'quvchiga, shu kun va shu fan bo'yicha qo'yiladi
function gradeGuard(g) {
  if (g.grade == null || g.grade === '') return;
  const ok = q.list.all('attendance', 0).map(row).some(a => Number(a.groupId) === Number(g.groupId) && Number(a.studentId) === Number(g.studentId) && a.date === g.date && String(a.subjectId ?? '') === String(g.subjectId ?? '') && a.status === 'Keldi');
  if (!ok) throw new Bad("Baho faqat davomatda «Keldi» deb belgilangan o'quvchiga qo'yiladi. Avval davomat qiling", 400);
}
// O'qituvchi tekshiruvlari uchun: guruhlar, fan biriktirishlari, a'zoliklar (+ so'ralgan bo'lim)
const teacherData = (col = '') => { const d = {}; for (const c of ['groups', 'classSubjects', 'enrollments', col]) if (c && !d[c]) d[c] = q.list.all(c, 0).map(row); return d as Record<string, Rec[]>; };
const canWrite = (u, col) => {
  if (col === 'attUnlocks') return canUnlockAtt(u);
  if (col === 'holidays') return !u.isTeacher; // dam olishni o'qituvchi kirita olmaydi
  if (ADMIN_COLS.has(col)) return isCeo(u);
  if (col === 'teachers') return isCeo(u) || permsOf(u).includes('teachers');
  if (FINANCE_COLS.has(col)) return !u.isTeacher;
  return true;
};
// ---- Login urinishlari cheklovi (brute-force'dan himoya): 15 daqiqada IP+telefon bo'yicha 10, IP bo'yicha 30 xato
const FAILS = new Map(); const WINDOW = 15 * 60e3;
const clientIp = req => String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '').trim();
const failCount = k => { const e = FAILS.get(k); if (!e || e.until < Date.now()) { FAILS.delete(k); return 0; } return e.n; };
const addFail = k => { const e = FAILS.get(k); if (!e || e.until < Date.now()) FAILS.set(k, { n: 1, until: Date.now() + WINDOW }); else e.n++; if (FAILS.size > 5000) for (const [key, v] of FAILS) if (v.until < Date.now()) FAILS.delete(key); };
// Ochiq kodda yozilgan demo parollar — production'da bular bilan kirish taqiqlanadi
const DEMO_PASSWORDS = ['admin123', 'demo123', 'teacher123'];

// Xavfsizlik sarlavhalari (barcha javoblarga)
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  ...(HTTPS ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
};
const send = (res, code, body, headers = {}) => {
  const isStr = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(code, { ...SEC_HEADERS, 'Cache-Control': 'no-store', 'Content-Type': isStr ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', ...headers });
  res.end(isStr ? body : JSON.stringify(body));
};
const readBody = (req: http.IncomingMessage): Promise<Rec> => new Promise((r, rj) => {
  let b = ''; req.on('data', c => { b += c; if (b.length > 25e6) req.destroy(); });
  req.on('end', () => { let v; try { v = JSON.parse(b || '{}'); } catch { return rj(new Bad("So'rov ma'lumoti noto'g'ri (JSON emas)")); } if (!v || typeof v !== 'object' || Array.isArray(v)) return rj(new Bad("So'rov ma'lumoti obyekt bo'lishi kerak")); r(v); });
});
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json' };

// ---- Dars jadvali moduli (TZ): alohida tt_* jadvallar, ziddiyat tekshiruvi, rollar — lib/tt/
const mainGet = (col, id) => ALS.run(HOME.getStore() || CTX.main, () => getRec(col, id)); // foydalanuvchi (xodim/o'qituvchi) — o'z uy bazasidan
const makeTT = c => { c.TT_STORE = ttStore.makeStore(c.db); c.TT = ttApi.makeApi({ store: c.TT_STORE, isCeo, permsOf, getRec: mainGet, listCol: col => q.list.all(col, 0).map(row) }); };
makeTT(CTX.main);
const TT_STORE = CTX.main.TT_STORE, TT = CTX.main.TT;
// Birinchi ishga tushishda (dars jadvali bo'sh bo'lsa) B-ilova CSV'larini bir marta yuklash. O'chirish: TT_AUTO_IMPORT=0
// Jadval tozalangan yoki CRM rejimiga o'tgan bo'lsa (source=crm), import qayta ishlamaydi
if (process.env.TT_AUTO_IMPORT !== '0' && TT_STORE.setting('source') !== 'crm' && !TT_STORE.one('SELECT COUNT(*) c FROM tt_lessons').c && !TT_STORE.one('SELECT COUNT(*) c FROM tt_rooms').c) {
  const dir = process.env.TT_IMPORT_DIR ? fromBackend(process.env.TT_IMPORT_DIR) : path.join(BACKEND_ROOT, 'import', 'schedule');
  if (fs.existsSync(path.join(dir, 'lessons.csv'))) {
    try { const r = ttImporter.runImport(TT_STORE, { roomsCsv: path.join(dir, 'rooms.csv'), lessonsCsv: path.join(dir, 'lessons.csv') }); console.log(`Dars jadvali importi: ${r.lessons.added} dars; TZ sonlari bilan ${r.verify.ok ? 'MOS' : 'MOS EMAS: ' + r.verify.diffs.join('; ')}`); }
    catch (e) { console.error('Dars jadvali importida xato:', e.message); }
  }
}
// Har kuni zaxira nusxa (DATA_DIR/backups), 30 kundan eskilari o'chiriladi. Vaqt — Toshkent.
const BACKUP_DIR = process.env.BACKUP_DIR ? fromBackend(process.env.BACKUP_DIR) : path.join(DATA_DIR, 'backups');
const BACKUP_KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS) || 30;
function dailyBackup() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const day = tashNow().date; const file = path.join(BACKUP_DIR, 'app-' + day + '.db');
    if (!fs.existsSync(file)) { db.exec("VACUUM INTO '" + file.replace(/'/g, "''") + "'"); console.log('Zaxira nusxa:', file); }
    const limit = Date.parse(day) - BACKUP_KEEP_DAYS * 864e5;
    for (const bf of fs.readdirSync(DATA_DIR)) { const m = /^branch-([0-9a-f]{12})\.db$/.exec(bf); if (!m) continue; const out = path.join(BACKUP_DIR, 'branch-' + m[1] + '-' + day + '.db'); if (fs.existsSync(out)) continue; const c = BR.get(m[1]); const d = c ? c.db : new DatabaseSync(path.join(DATA_DIR, bf)); try { d.exec("VACUUM INTO '" + out.replace(/'/g, "''") + "'"); } finally { if (!c) d.close(); } }
    for (const f of fs.readdirSync(BACKUP_DIR)) { const m = /^(?:app|branch-[0-9a-f]{12})-(\d{4}-\d{2}-\d{2})\.db$/.exec(f); if (m && Date.parse(m[1]) < limit) fs.unlinkSync(path.join(BACKUP_DIR, f)); }
  } catch (e) { console.error('Zaxira nusxada xato:', e.message); }
}
// «CEO» nomi «Super admin»ga: lavozim (rol) nomi, xodimning lavozimi va «CEO» deb yozilgan ismi. Rol ruxsat bo'yicha aniqlanadi
// ('ceo' ruxsati — ichki kalit, o'zgarmaydi). O'zgartirishdan oldin bir marta zaxira nusxa olinadi (o'chirilmaydi).
function renameCeo(c, label) {
  ALS.run(c, () => {
    const roles = q.list.all('roles', 0).map(row).filter(r => r.name === 'CEO' && (r.permissions || []).includes('ceo'));
    const workers = q.list.all('workers', 0).map(row).filter(w => w.position === 'CEO' || w.fullname === 'CEO');
    if (!roles.length && !workers.length) return;
    if (process.env.BACKUP_DISABLED !== '1') {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
      const file = path.join(BACKUP_DIR, `${label}-pre-superadmin-${Date.now()}.db`);
      c.db.exec("VACUUM INTO '" + file.replace(/'/g, "''") + "'"); console.log('Zaxira nusxa (Super admin nomidan oldin):', file);
    }
    tx(() => {
      for (const r of roles) putRec('roles', { ...r, name: 'Super admin' });
      for (const w of workers) putRec('workers', { ...w, ...(w.position === 'CEO' ? { position: 'Super admin' } : {}), ...(w.fullname === 'CEO' ? { fullname: 'Super admin' } : {}) });
    });
    console.log(`«CEO» → «Super admin»: ${roles.length} lavozim, ${workers.length} xodim (${label})`);
  });
}
try { renameCeo(CTX.main, 'app'); } catch (e) { console.error('Super admin nomiga o\'tkazishda xato:', e.message); }
// Bir martalik to'liq tozalash: TT_RESET_ONCE=<belgi>. Har bir belgi faqat bir marta ishlaydi, oldin zaxira nusxa olinadi.
const RESET_TOKEN = String(process.env.TT_RESET_ONCE || '').trim();
if (RESET_TOKEN && TT_STORE.setting('reset_token') !== RESET_TOKEN) {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const file = path.join(BACKUP_DIR, 'before-reset-' + RESET_TOKEN.replace(/[^\w-]/g, '') + '.db');
    if (!fs.existsSync(file)) db.exec("VACUUM INTO '" + file.replace(/'/g, "''") + "'");
    const r = TT.resetAll({ id: 0, name: 'Tizim (TT_RESET_ONCE)' });
    TT_STORE.setting('reset_token', RESET_TOKEN);
    console.log("Dars jadvali to'liq tozalandi:", r.before.lessons, "dars o'chirildi, CRM xonalari:", r.after.rooms, '| zaxira:', file);
  } catch (e) { console.error('Tozalashda xato:', e.message); }
}
// Bir martalik tiklash: TT_RESTORE_ONCE=<zaxira fayl nomi, .db siz>. Faqat dars jadvali (tt_*) jadvallari zaxiradan qaytariladi,
// CRM'ning boshqa ma'lumotlari tegilmaydi. Oldin joriy holatning zaxirasi olinadi. Har bir belgi bir marta ishlaydi.
const RESTORE_TOKEN = String(process.env.TT_RESTORE_ONCE || '').trim().replace(/[^\w-]/g, '');
if (RESTORE_TOKEN && TT_STORE.setting('restore_token') !== RESTORE_TOKEN) {
  const src = path.join(BACKUP_DIR, RESTORE_TOKEN + '.db');
  let attached = false;
  try {
    if (!fs.existsSync(src)) throw new Error('zaxira fayl topilmadi: ' + src);
    const pre = path.join(BACKUP_DIR, 'before-restore-' + RESTORE_TOKEN + '.db');
    if (!fs.existsSync(pre)) db.exec("VACUUM INTO '" + pre.replace(/'/g, "''") + "'");
    db.exec("ATTACH DATABASE '" + src.replace(/'/g, "''") + "' AS bk"); attached = true;
    const cols = (schema, t) => db.prepare(`PRAGMA ${schema}.table_info(${t})`).all().map(c => c.name);
    const KEEP = ['reset_token', 'restore_token'];
    const before = TT_STORE.one('SELECT COUNT(*) c FROM tt_lessons').c;
    TT_STORE.tx(() => {
      for (const t of ['tt_lesson_groups', 'tt_lesson_days', 'tt_lesson_overrides', 'tt_tolerated', 'tt_lessons', 'tt_groups', 'tt_subjects', 'tt_teachers', 'tt_rooms', 'tt_periods']) db.exec('DELETE FROM main.' + t);
      for (const t of ['tt_rooms', 'tt_teachers', 'tt_subjects', 'tt_groups', 'tt_periods', 'tt_lessons', 'tt_lesson_groups', 'tt_lesson_days', 'tt_lesson_overrides', 'tt_tolerated']) {
        const have = cols('bk', t); if (!have.length) continue;
        const c = cols('main', t).filter(x => have.includes(x)).join(', ');
        db.exec(`INSERT INTO main.${t}(${c}) SELECT ${c} FROM bk.${t}`);
      }
      db.prepare(`DELETE FROM main.tt_settings WHERE key NOT IN (${KEEP.map(() => '?').join(',')})`).run(...KEEP);
      db.prepare(`INSERT INTO main.tt_settings(key, value) SELECT key, value FROM bk.tt_settings WHERE key NOT IN (${KEEP.map(() => '?').join(',')})`).run(...KEEP);
      TT_STORE.setting('restore_token', RESTORE_TOKEN);
    });
    const after = TT_STORE.one('SELECT COUNT(*) c FROM tt_lessons').c;
    TT_STORE.audit({ id: 0, name: 'Tizim (TT_RESTORE_ONCE)' }, null, 'restore', { lessons: before }, { lessons: after, from: RESTORE_TOKEN }, 'Dars jadvali zaxiradan tiklandi');
    console.log('Dars jadvali zaxiradan tiklandi:', RESTORE_TOKEN, '| darslar:', before, '->', after, '| xonalar:', TT_STORE.one('SELECT COUNT(*) c FROM tt_rooms WHERE is_active=1').c, '| oldingi holat zaxirasi:', pre);
  } catch (e) { console.error('Tiklashda xato:', e.message); }
  finally { if (attached) try { db.exec('DETACH DATABASE bk'); } catch {} }
}
// Bir martalik demo: TT_DEMO_ONCE=<belgi> — mavjud guruhlarga «DEMO · …» fanlar va haftalik darslar qo'shiladi (oldin zaxira).
// O'chirish: TT_DEMO_REMOVE_ONCE=<belgi> — faqat demo darslar (lcup_id DEMO-…) va ishlatilmagan demo fanlar o'chadi.
const DEMO_TOKEN = String(process.env.TT_DEMO_ONCE || '').trim().replace(/[^\w-]/g, '');
if (DEMO_TOKEN && TT_STORE.setting('demo_token') !== DEMO_TOKEN) {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const file = path.join(BACKUP_DIR, 'before-demo-' + DEMO_TOKEN + '.db');
    if (!fs.existsSync(file)) db.exec("VACUUM INTO '" + file.replace(/'/g, "''") + "'");
    TT.syncFromCrm();
    const r = ttDemo.seedDemo(TT_STORE, { tag: DEMO_TOKEN });
    TT_STORE.setting('demo_token', DEMO_TOKEN);
    console.log("Demo dars jadvali qo'shildi:", JSON.stringify(r), '| zaxira:', file);
  } catch (e) { console.error('Demo qo\'shishda xato:', e.message); }
}
const DEMO_RM = String(process.env.TT_DEMO_REMOVE_ONCE || '').trim();
if (DEMO_RM && TT_STORE.setting('demo_remove_token') !== DEMO_RM) {
  try { const r = ttDemo.removeDemo(TT_STORE); TT_STORE.setting('demo_remove_token', DEMO_RM); console.log("Demo darslar o'chirildi:", JSON.stringify(r)); }
  catch (e) { console.error("Demo o'chirishda xato:", e.message); }
}
// Bir martalik o'quvchilar importi (Google Sheets, lib/sheetImport.js): STUDENTS_IMPORT_ONCE=<belgi>.
// STUDENTS_IMPORT_DRY=1 — faqat hisobot (hech narsa yozilmaydi). Haqiqiy importdan oldin zaxira nusxa olinadi, belgi bir marta ishlaydi.
const IMPORT_TOKEN = String(process.env.STUDENTS_IMPORT_ONCE || '').trim().replace(/[^\w-]/g, '');
if (IMPORT_TOKEN && TT_STORE.setting('students_import_token') !== IMPORT_TOKEN) setTimeout(async () => {
  const dry = process.env.STUDENTS_IMPORT_DRY === '1';
  try {
    const SI = sheetImport;
    const rows = await SI.fetchLists();
    if (!dry) { fs.mkdirSync(BACKUP_DIR, { recursive: true }); const file = path.join(BACKUP_DIR, 'before-import-' + IMPORT_TOKEN + '.db'); if (!fs.existsSync(file)) db.exec("VACUUM INTO '" + file.replace(/'/g, "''") + "'"); }
    const R = SI.apply(rows, { list: c => q.list.all(c, 0).map(row), add: addRec, put: putRec, tx, month: todayStr().slice(0, 7), groupPrice: groupPriceOf }, { dry });
    if (!dry) TT_STORE.setting('students_import_token', IMPORT_TOKEN);
    console.log(`O'quvchilar importi${dry ? ' (SINOV, hech narsa yozilmadi)' : ''}: qatorlar ${R.rows}, topildi ${R.found}, yangi ${R.created}, ota-ona tel=0: ${R.phoneSet}, teg qo'yildi ${R.tagged}, guruhga qo'shildi ${R.enrolled}, guruhda bor edi ${R.alreadyIn}, yangi teglar: ${R.tagsCreated.join(' ') || '—'}`);
    for (const [k, t] of [['skippedRemoved', "o'chirilgan (guruhga qo'shilmadi)"], ['skippedLeft', 'chetlashgan (guruhga qo\'shilmadi)'], ['otherGroup', 'boshqa guruhda'], ['noGroup', "guruh yo'q"]]) if (R[k].length) console.log(`  ${t}: ${R[k].length}\n    ` + R[k].join('\n    '));
    if (dry) console.log(`  CRM: o'quvchilar ${R.crmStudents}, guruhlar (${R.crmGroups.length}): ${R.crmGroups.join(' | ')}\n  CRM teglari: ${R.crmTags.join(' | ')}`);
  } catch (e) { console.error("O'quvchilar importida xato:", e.message); }
}, 3000);

// Filiallar: nomlari asosiy bazadagi sozlamalarda (center — asosiy, branches — qo'shilganlar)
// Filial id'si nomidan olinadi; nomi o'zgartirilganda eski id saqlanadi (branchIds: yangi nom -> id)
const brHash = name => crypto.createHash('sha1').update(String(name).trim().toLowerCase()).digest('hex').slice(0, 12);
const brId = (name, st = mainSettings() || {}) => (st.branchIds || {})[String(name).trim().toLowerCase()] || brHash(name);
const mainSettings = (): Rec | null => inMain(() => { const r = q.list.all('settings', 0)[0]; return r ? row(r) : null; });
const updMainSettings = fn => inMain(() => { const r = q.list.all('settings', 0)[0]; const d = r ? JSON.parse(r.data) : {}; fn(d); if (r) q.upd.run(JSON.stringify(d), 'settings', r.id); else create('settings', d); });
const branchNames = (): string[] => { const st = mainSettings() || {}; const main = String(st.center || 'Tashkent Topexpert Technikum').trim(); return [...new Set<any>((st.branches || []).map(x => String(x || '').trim()).filter(x => x && x.toLowerCase() !== main.toLowerCase()))]; };
const branchInfo = (id?: string) => { const st = mainSettings() || {}; const list: { id: string; name: string; main?: boolean }[] = [{ id: '', name: String(st.center || 'Tashkent Topexpert Technikum').trim(), main: true }, ...branchNames().map(n => ({ id: brId(n, st), name: n }))]; const c = list.find(b => b.id === (id || '')) || list[0]; return { current: c, list }; };
// Yangi filial bazasiga asosiy bazadan faqat sozlamalar ko'chiriladi (ma'lumotlar — bo'sh)
const BRANCH_COPY = ['settings', 'roles', 'paymentTypes', 'expenseCategories', 'bonusTypes', 'stages', 'holidays', 'discountCategories', 'reasons', 'coinReasons', 'smsTemplates', 'salaryTariffs'];
const BR = new Map<string, BranchCtx>();
function branchCtx(id) {
  if (!id || !/^[0-9a-f]{12}$/.test(id)) return CTX.main;
  if (BR.has(id)) return BR.get(id);
  const name = branchNames().find(n => brId(n) === id); if (!name) return CTX.main;
  const d = new DatabaseSync(path.join(DATA_DIR, 'branch-' + id + '.db')); d.exec(RECORDS_SCHEMA);
  const c: BranchCtx = { id, name, db: d, q: makeQ(d), lastBill: 0 }; makeTT(c);
  if (!c.q.count.get().c) {
    const ins = d.prepare('INSERT INTO records(id,col,data) VALUES(?,?,?)');
    d.exec('BEGIN');
    try {
      for (const col of BRANCH_COPY) for (const r of CTX.main.q.list.all(col, 0)) { const x = JSON.parse(r.data); if (col === 'settings') { x.center = name; delete x.branches; } ins.run(r.id, col, JSON.stringify(x)); }
      // para vaqtlari va jadval sozlamalari (tokenlarsiz)
      const per = mainDb.prepare('SELECT * FROM tt_periods').all();
      if (per.length) { d.exec('DELETE FROM tt_periods'); const k = Object.keys(per[0]); const st = d.prepare(`INSERT INTO tt_periods(${k.join(',')}) VALUES(${k.map(() => '?').join(',')})`); for (const p of per) st.run(...k.map(x => p[x])); }
      const ts = d.prepare('INSERT OR REPLACE INTO tt_settings(key, value) VALUES(?,?)');
      for (const t of mainDb.prepare('SELECT key, value FROM tt_settings').all()) if (!/token$/.test(t.key as string)) ts.run(t.key, t.value);
      d.exec('COMMIT');
    } catch (e) { d.exec('ROLLBACK'); throw e; }
    console.log('Yangi filial bazasi yaratildi:', name);
  }
  ALS.run(c, () => tx(() => payOf(c).init()));
  try { renameCeo(c, 'branch-' + name); } catch (e) { console.error('Super admin nomiga o\'tkazishda xato:', e.message); }
  BR.set(id, c); return c;
}
const BR_OPEN = id => { if (BR.has(id)) return BR.get(id); if (!/^[0-9a-f]{12}$/.test(id) || !fs.existsSync(path.join(DATA_DIR, 'branch-' + id + '.db'))) return null; const c = branchCtx(id); return c === CTX.main ? null : c; };
const BR_COOKIE = (v, maxAge) => `br=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${HTTPS ? '; Secure' : ''}`;
// Kirish, profil, parol va filial tanlovi — har doim asosiy bazada; qolgan hamma narsa tanlangan filial bazasida
const MAIN_ONLY = new Set<any>(['login', 'logout', 'me', 'profile', 'branch', 'branches', 'gsheet']);
// Moliya jadvali (Google Sheets, faqat o'qish) — asosiy bazada keshlanadi
// ---- Moliya jadvali -> moliya bo'limlari. Bank listi (standart «Bank26») har yangilanishda qayta o'qiladi:
// o'quvchi to'lovlari (F.I.O bo'yicha) -> To'lovlar (balans oshadi), boshqa kirim -> Daromadlar, chiqim -> Xarajatlar,
// «Ish haqqi» -> Ish haqi. Har yozuvda src='gsheet' va barqaror srcKey bor: jadvalda o'zgargan/o'chgan qator saytdan ham
// o'chadi (to'lov bo'lsa balans qaytariladi), yangisi qo'shiladi. Qo'lda bekor qilingan to'lov qayta qo'shilmaydi.
// Saytda topilmagan o'quvchilarning to'lovlari «biriktirilmagan» ro'yxatda turadi — o'quvchi qo'shilgach o'zi tushadi.
// O'chirish: GSHEET_LEDGER=0; boshqa list: GSHEET_LEDGER_SHEET=<nomi>.
const LEDGER_SHEET = String(process.env.GSHEET_LEDGER_SHEET || 'Bank26').trim();
const LEDGER_SRC = 'gsheet';
const LEDGER_COLS = ['payments', 'incomes', 'expenses', 'salaries'];
function applyLedger(sheetOf: (t: string) => string[][] | null) {
  if (process.env.GSHEET_LEDGER === '0') return;
  const rows = sheetOf(LEDGER_SHEET); if (!rows) throw new Error(`«${LEDGER_SHEET}» listi jadvalda topilmadi`);
  const L = gsheetLedger.parseLedger(rows);
  const res = inMain(() => tx(() => {
    const note = `Google jadval: ${LEDGER_SHEET}`;
    const idOf = (col, name, extra = {}) => { const r = q.list.all(col, 0).map(row).find(x => String(x.name || '').trim().toLowerCase() === name.toLowerCase()); return r ? r.id : create(col, { name, ...extra, createdAt: new Date().toISOString() }); };
    const methodId = idOf('paymentTypes', 'Bank hisobi', { type: 'Naqdsiz', active: true });
    // F.I.O bo'yicha o'quvchi (bir xil ismli ikki o'quvchi bo'lsa — biriktirilmaydi)
    const studs = new Map<string, Rec | null>();
    for (const st of q.list.all('students', 0).map(row)) { const k = gsheetLedger.nameKey(st.fullname); studs.set(k, studs.has(k) ? null : st); }
    const want = new Map<string, { col: string; rec: Rec }>(); const unmatched = [];
    const put = (col, key, rec) => want.set(col + ':' + key, { col, rec: { ...rec, src: LEDGER_SRC, srcKey: key } });
    for (const p of L.payments) {
      const k = gsheetLedger.nameKey(p.fio), st = studs.get(k);
      if (!st) { unmatched.push({ date: p.date, fio: p.fio, group: p.group, amount: p.amount, twin: studs.has(k) }); continue; }
      put('payments', p.key, { studentId: st.id, groupId: null, amount: p.amount, date: p.date, methodId, status: "To'langan", tags: [], comment: note + (p.group ? ` (guruh ${p.group})` : '') });
    }
    for (const m of L.incomes) put('incomes', m.key, { product: m.category, amount: m.amount, date: m.date, methodId, buyer: m.fio, note: `${note}. ${m.text}`.slice(0, 400) });
    for (const m of L.expenses) put('expenses', m.key, { reason: m.fio ? `${m.category}: ${m.fio}` : m.category, categoryId: idOf('expenseCategories', m.category), amount: m.amount, date: m.date, methodId, source: 'hisob', note: `${note}. ${m.text}`.slice(0, 400) });
    for (const m of L.salaries) put('salaries', m.key, { ownerType: 'worker', ownerId: null, amount: m.amount, date: m.date, methodId, note: `${note}: ish haqi. ${m.text}`.slice(0, 400) });
    let added = 0, removed = 0;
    for (const col of LEDGER_COLS) for (const arch of [0, 1]) for (const r of q.list.all(col, arch)) {
      const d = JSON.parse(r.data); if (d.src !== LEDGER_SRC) continue;
      const k = col + ':' + d.srcKey, w = want.get(k);
      // jadvalda bor (yoki qo'lda bekor qilingan) — tegilmaydi
      if (w && (col !== 'payments' || Number(d.studentId) === Number(w.rec.studentId))) { want.delete(k); continue; }
      // jadvalda yo'q (o'zgargan yoki o'chirilgan) — saytdan ham o'chadi
      if (col === 'payments' && !arch) { const st = getRec('students', d.studentId); if (st) addBalance(st, -num(d.amount)); }
      q.del.run(col, r.id); removed++;
    }
    for (const { col, rec } of want.values()) {
      addRec(col, rec); added++;
      if (col === 'payments') { const st = getRec('students', rec.studentId); if (st) addBalance(st, num(rec.amount)); }
    }
    const cnt = Object.fromEntries(LEDGER_COLS.map(c => [c, q.list.all(c, 0).filter(r => JSON.parse(r.data).src === LEDGER_SRC).length]));
    return { added, removed, cnt, unmatched };
  }));
  GS.setMeta('ledger', JSON.stringify({ at: new Date().toISOString(), sheet: LEDGER_SHEET, ...res.cnt, added: res.added, removed: res.removed,
    unmatchedSum: res.unmatched.reduce((x, u) => x + u.amount, 0), unmatchedCount: res.unmatched.length, unmatched: res.unmatched.slice(0, 1000) }));
  GS.setMeta('ledgerError', '');
  if (res.added || res.removed) console.log(`Moliya jadvali tarqatildi: +${res.added} / -${res.removed}, biriktirilmagan to'lov: ${res.unmatched.length}`);
}
const GS = gsheetFinance.createSync({ db: mainDb, onSynced: applyLedger });
async function handler(req, res) {
  const seg = new URL(req.url, 'http://x').pathname.split('/')[2] || '';
  let c = CTX.main;
  const brc = parseCookies(req).br || '';
  const u = seg && seg !== 'login' ? userOf(req) : null;
  if (u && u.b) c = homeCtx(u); // filialda qo'shilgan xodim — faqat o'z filialida
  else if (brc && !MAIN_ONLY.has(seg) && !u?.isTeacher) { try { c = branchCtx(brc); } catch (e) { console.error('Filial bazasi:', e.message); return send(res, 500, { error: 'Filial bazasini ochib bo\'lmadi' }); } }
  return HOME.run(homeCtx(u), () => ALS.run(c, () => handle(req, res)));
}
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p.startsWith('/api/')) {
      const parts = p.slice(5).split('/').filter(Boolean);
      // CSRF: boshqa saytdan kelgan o'zgartiruvchi so'rovlar rad etiladi
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const origin = req.headers.origin;
        if (origin && origin !== 'null') { let h = ''; try { h = new URL(origin).host; } catch {} if (h !== req.headers.host && h !== req.headers['x-forwarded-host']) return send(res, 403, { error: "Ruxsat etilmagan manba" }); }
      }
      if (parts[0] === 'login' && req.method === 'POST') {
        const { phone, password, remember } = await readBody(req);
        const norm = phoneKey(phone);
        const ip = clientIp(req), kPhone = 'p:' + ip + ':' + norm, kIp = 'i:' + ip;
        if (failCount(kPhone) >= 10 || failCount(kIp) >= 30) return send(res, 429, { error: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring" });
        const all = [...q.list.all('workers', 0).map(r => ({ ...row(r), _t: 0 })), ...q.list.all('teachers', 0).map(r => ({ ...row(r), _t: 1 }))];
        const OPEN = IS_PROD ? process.env.REQUIRE_PASSWORD === '0' : process.env.REQUIRE_PASSWORD !== '1'; // production'da parol majburiy; lokalda parolsiz kirish (parol yoqish: REQUIRE_PASSWORD=1)
        // asosiy raqam, bo'lmasa qo'shimcha raqam (phone2) bo'yicha — bitta odam ikki raqam bilan bitta hisobga kiradi
        const okPass = w => w.password && (OPEN || verify(password, w.password));
        let u = all.find(w => norm && phoneKey(w.phone) === norm && okPass(w)) || all.find(w => norm && w.phone2 && phoneKey(w.phone2) === norm && okPass(w));
        if (!u && OPEN && !password) u = all.find(w => w._t === 0 && w.roleId) || all[0];
        let home = '';
        if (!u && norm) for (const n of branchNames()) { const bc = BR_OPEN(brId(n)); if (!bc) continue;
          const f = ALS.run(bc, () => [...q.list.all('workers', 0).map(r => ({ ...row(r), _t: 0 })), ...q.list.all('teachers', 0).map(r => ({ ...row(r), _t: 1 }))]).find(w => phoneKey(w.phone) === norm && w.password && (OPEN || verify(password, w.password)));
          if (f) { u = f; home = bc.id; break; } }
        // bo'sh so'rov (sahifa ochilganda avtomatik kirish urinishi) xato urinish sanalmaydi
        if (!u) { if (norm || password) { addFail(kPhone); addFail(kIp); } return send(res, 401, { error: "Telefon raqam yoki parol noto'g'ri" }); }
        if (!OPEN && HTTPS && DEMO_PASSWORDS.includes(String(password))) return send(res, 403, { error: "Bu demo parol — xavfsizlik uchun u bilan kirish taqiqlangan. Super admin parolni almashtirsin" });
        FAILS.delete(kPhone);
        const user = { id: u.id, fullname: u.fullname, phone: u.phone, roleId: u.roleId || null, isTeacher: !!u._t, b: home };
        // «Eslab qolish»: 30 kun; aks holda brauzer yopilguncha (ko'pi bilan 12 soat)
        const keep = remember !== false;
        return send(res, 200, user, { 'Set-Cookie': COOKIE(sessionFor(u, u._t, keep ? SESSION_DAYS : 0.5, home), keep ? SESSION_DAYS * 86400 : null) });
      }
      if (parts[0] === 'logout') {
        return send(res, 200, { ok: true }, { 'Set-Cookie': COOKIE('', 0) });
      }
      const user = userOf(req);
      if (!user) return send(res, 401, { error: 'Kirish talab qilinadi' });
      if (parts[0] === 'me') { const b = user.b ? (i => ({ current: i.current, list: [i.current] }))(branchInfo(user.b)) : branchInfo(parseCookies(req).br); return send(res, 200, { ...user, ceo: !user.b && isCeo(user), avatar: getRec(user.isTeacher ? 'teachers' : 'workers', user.id)?.avatar || '', branch: b.current, branches: b.list }); }
      if (parts[0] === 'branch' && req.method === 'POST') {
        if (user.isTeacher || user.b) return send(res, 403, { error: "Filialni almashtirishga ruxsatingiz yo'q" });
        const { id } = await readBody(req); const b = branchInfo(id);
        if (String(id || '') !== b.current.id) return send(res, 404, { error: 'Filial topilmadi' });
        if (b.current.id) branchCtx(b.current.id); // bazasi shu yerda yaratiladi
        return send(res, 200, { ok: true, branch: b.current }, { 'Set-Cookie': BR_COOKIE(b.current.id, b.current.id ? 365 * 86400 : 0) });
      }
      if (parts[0] === 'branches' && req.method === 'POST') {
        if (!isCeo(user) || user.b) return send(res, 403, { error: "Filialni faqat asosiy filial Super admini qo'shadi" });
        const name = String((await readBody(req)).name || '').trim().replace(/\s+/g, ' ');
        if (name.length < 2) return send(res, 400, { error: 'Filial nomini kiriting' });
        if (branchInfo().list.some(b => b.name.toLowerCase() === name.toLowerCase())) return send(res, 400, { error: 'Bunday filial allaqachon bor' });
        const r = q.list.all('settings', 0)[0];
        if (r) { const d = JSON.parse(r.data); d.branches = [...(d.branches || []), name]; q.upd.run(JSON.stringify(d), 'settings', r.id); } else create('settings', { branches: [name] });
        return send(res, 200, { branches: branchInfo().list });
      }
      // Filial nomini o'zgartirish va o'chirish — faqat asosiy filial Super admini
      if (parts[0] === 'branches' && parts[1] && (req.method === 'PUT' || req.method === 'DELETE')) {
        if (!isCeo(user) || user.b) return send(res, 403, { error: "Filialni faqat asosiy filial Super admini o'zgartiradi" });
        const id = parts[1], body = await readBody(req);
        const b = branchInfo().list.find(x => x.id === id && !x.main); if (!b) return send(res, 404, { error: 'Filial topilmadi' });
        const lc = x => String(x).trim().toLowerCase();
        if (req.method === 'PUT') {
          const name = String(body.name || '').trim().replace(/\s+/g, ' ');
          if (name.length < 2) return send(res, 400, { error: 'Filial nomini kiriting' });
          if (branchInfo().list.some(x => x.id !== id && lc(x.name) === lc(name))) return send(res, 400, { error: 'Bunday filial allaqachon bor' });
          const old = b.name;
          updMainSettings(d => { d.branches = (d.branches || []).map(x => lc(x) === lc(old) ? name : x); const m = { ...(d.branchIds || {}) }; delete m[lc(old)]; m[lc(name)] = id; d.branchIds = m; });
          // xodim/o'qituvchi/o'quvchilarning «Filial» maydoni ham yangilanadi
          const reName = c => c.db.prepare("UPDATE records SET data = json_set(data, '$.branch', ?) WHERE json_extract(data, '$.branch') = ?").run(name, old);
          reName(CTX.main);
          const bc = BR_OPEN(id);
          if (bc) { bc.name = name; reName(bc); ALS.run(bc, () => { const r = q.list.all('settings', 0)[0]; if (r) { const d = JSON.parse(r.data); d.center = name; q.upd.run(JSON.stringify(d), 'settings', r.id); } }); }
          return send(res, 200, { branches: branchInfo().list });
        }
        // o'chirish: nomini to'liq yozib tasdiqlash shart; baza o'chirilmaydi — «deleted-branches» papkasiga ko'chiriladi
        if (lc(body.confirm || '') !== lc(b.name)) return send(res, 400, { error: "Tasdiqlash uchun filial nomini to'liq yozing" });
        updMainSettings(d => { d.branches = (d.branches || []).filter(x => lc(x) !== lc(b.name)); if (d.branchIds) { const m = { ...d.branchIds }; delete m[lc(b.name)]; d.branchIds = m; } });
        const bc = BR.get(id); if (bc) { try { bc.db.close(); } catch {} BR.delete(id); }
        const dir = path.join(DATA_DIR, 'deleted-branches'); fs.mkdirSync(dir, { recursive: true });
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        for (const ext of ['', '-wal', '-shm']) { const p = path.join(DATA_DIR, 'branch-' + id + '.db' + ext); if (fs.existsSync(p)) fs.renameSync(p, path.join(dir, 'branch-' + id + '-' + stamp + '.db' + ext)); }
        console.log("Filial o'chirildi (baza deleted-branches papkasida):", b.name);
        const brc = parseCookies(req).br === id;
        return send(res, 200, { branches: branchInfo().list, left: brc }, brc ? { 'Set-Cookie': BR_COOKIE('', 0) } : {});
      }
      // Moliya jadvali (Google Sheets): ko'rish — moliya ruxsati bor asosiy filial xodimlari
      if (parts[0] === 'gsheet') {
        if (user.isTeacher || user.b || !(isCeo(user) || permsOf(user).includes('finance'))) return send(res, 403, { error: "Moliya jadvalini ko'rishga ruxsatingiz yo'q" });
        if (req.method === 'GET' && !parts[1]) return send(res, 200, GS.status());
        if (req.method === 'GET' && /^\d+$/.test(parts[1] || '')) { const sh = GS.sheet(parts[1]); return sh ? send(res, 200, sh) : send(res, 404, { error: 'List topilmadi' }); }
        if (req.method === 'POST' && parts[1] === 'sync') {
          if (!GS.status().configured) return send(res, 400, { error: 'Moliya jadvali hali ulanmagan' });
          if (!GS.canManual()) return send(res, 429, { error: 'Hozirgina yangilandi — 20 soniyadan keyin qayta urinib ko\'ring' });
          try { const r = await GS.syncNow(); return send(res, 200, { ...r, ...GS.status() }); } catch (e) { return send(res, 502, { error: e.message }); }
        }
        return send(res, 404, { error: 'Topilmadi' });
      }
      if (cur().TT.matches(parts)) return await cur().TT.handle(req, res, parts, url, user, { send, readBody });
      payOf(cur()).tick(); // har oy avtomatik hisob (soatiga ko'pi bilan bir marta tekshiriladi)
      billTick(); // o'quvchilar oylik to'lovi — har oy avtomatik yechiladi
      const canPay = inHome(user, () => PAY.can(user));
      if (parts[0] === 'all') {
        const out = {}; const arch = url.searchParams.get('archived') === '1';
        for (const r of q.all.all()) {
          if (!!r.archived !== arch) continue;
          (out[r.col] = out[r.col] || []).push(row(r));
        }
        for (const c of COLS) out[c] = out[c] || [];
        if (!canPay && !user.isTeacher) for (const c of PAY.PRIVATE) out[c] = []; // ish haqi hisob-kitobi — faqat vakolatli administratorlarga (o'qituvchiga pastda faqat o'z qatori ajratiladi)
        // parollarni jo'natmaymiz
        for (const c of SECRET_COLS) out[c] = out[c].map(r => pub(c, r));
        if (user.isTeacher) return send(res, 200, arch ? TS.scopeForTeacher(user.id, Object.fromEntries([...COLS].map(c => [c, []]))) : TS.scopeForTeacher(user.id, out));
        return send(res, 200, out);
      }
      if (parts[0] === 'password' && req.method === 'POST') {
        const body = await readBody(req); const { password } = body;
        // o'qituvchi parolini o'zi o'zgartira olmaydi — faqat Super admin (o'qituvchi kartasidagi «Kabinet» bo'limida)
        if (user.isTeacher) return send(res, 403, { error: "Parolni faqat administrator o'zgartiradi" });
        if (body.self) return inHome(user, async () => { const col = user.isTeacher ? 'teachers' : 'workers'; return setPassword(col, user.id, password, true); });
        const { col, id } = body;
        if (!SECRET_COLS.has(col)) return send(res, 400, { error: 'Parol faqat xodim yoki o\'qituvchiga qo\'yiladi' });
        // O'qituvchi parolini ko'rish — faqat Super admin, har safar audit jurnaliga yoziladi
        if (body.reveal) {
          if (!isCeo(user)) return send(res, 403, { error: "Parolni faqat Super admin ko'ra oladi" });
          if (col !== 'teachers') return send(res, 400, { error: "Faqat o'qituvchi paroli ko'rsatiladi" });
          const r = q.get.get(col, Number(id)); if (!r) return send(res, 404, { error: 'Topilmadi' });
          const d = JSON.parse(r.data); if (!d.password) return send(res, 404, { error: "Parol qo'yilmagan" });
          const plain = d.pwEnc ? pwDecrypt(d.pwEnc) : null;
          if (!plain) return send(res, 404, { error: "Bu parol oldinroq qo'yilgan — uni ko'rsatib bo'lmaydi. Yangi parol qo'ying, keyin ko'rinadi" });
          create('auditLog', { at: new Date().toISOString(), by: user.fullname, byId: user.id, action: "O'qituvchi paroli ko'rildi", month: null, details: d.fullname || `#${id}` });
          return send(res, 200, { password: plain });
        }
        // tizimga kirishni o'chirish (parol olib tashlanadi; faol sessiyalari ham bekor bo'ladi) — faqat Super admin
        if (body.revoke) {
          if (!isCeo(user)) return send(res, 403, { error: "Kirishni faqat Super admin o'chiradi" });
          if (col === 'workers' && Number(id) === user.id) return send(res, 400, { error: "O'z kirishingizni o'chira olmaysiz" });
          const r = q.get.get(col, Number(id)); if (!r) return send(res, 404, { error: 'Topilmadi' });
          const d = JSON.parse(r.data); delete d.password; delete d.pwEnc; q.upd.run(JSON.stringify(d), col, Number(id));
          return send(res, 200, { ok: true });
        }
        const self = cur() === homeCtx(user) && Number(id) === user.id && (col === 'teachers') === user.isTeacher;
        return setPassword(col, id, password, self);
      }
      function setPassword(col, id, password, self) {
        if (!self && !isCeo(user)) return send(res, 403, { error: "Boshqa foydalanuvchi parolini faqat Super admin o'zgartiradi" });
        if (!password || String(password).length < 6) return send(res, 400, { error: "Parol kamida 6 belgidan iborat bo'lsin" });
        if (DEMO_PASSWORDS.includes(String(password))) return send(res, 400, { error: "Bu parol juda oddiy, boshqasini tanlang" });
        const r = q.get.get(col, Number(id)); if (!r) return send(res, 404, { error: 'Topilmadi' });
        const d = JSON.parse(r.data); d.password = hash(password);
        if (col === 'teachers') d.pwEnc = pwEncrypt(password); else delete d.pwEnc;
        q.upd.run(JSON.stringify(d), col, id);
        // o'z parolini almashtirgan foydalanuvchi tizimdan chiqib ketmasligi uchun yangi sessiya beriladi
        return send(res, 200, { ok: true }, self ? { 'Set-Cookie': COOKIE(sessionFor({ ...d, id: Number(id) }, user.isTeacher, SESSION_DAYS, user.b), SESSION_DAYS * 86400) } : {});
      }
      // O'z profilini tahrirlash: F.I.O, telefon, qo'shimcha telefon, email (rol va boshqa maydonlarga tegilmaydi)
      if (parts[0] === 'profile' && req.method === 'POST') {
        const b = await readBody(req); const col = user.isTeacher ? 'teachers' : 'workers';
        const r = q.get.get(col, user.id); if (!r) return send(res, 404, { error: 'Topilmadi' });
        const d = JSON.parse(r.data);
        const fullname = String(b.fullname ?? d.fullname ?? '').trim().replace(/\s+/g, ' ');
        if (fullname.length < 3) return send(res, 400, { error: "F.I.O ni to'liq yozing" });
        const fmtPh = v => { const d0 = String(v || '').replace(/\D/g, ''); const x = d0.length > 9 && d0.startsWith('998') ? d0.slice(3) : d0; if (!x) return ''; if (x.length !== 9) return null; return '+998 ' + x.replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2-$3-$4'); };
        const phone = fmtPh(b.phone ?? d.phone), phone2 = fmtPh(b.phone2 ?? d.phone2);
        if (!phone) return send(res, 400, { error: "Telefon raqam to'liq bo'lishi kerak (+998 va 9 raqam)" });
        if (phone2 === null) return send(res, 400, { error: "Qo'shimcha telefon raqam to'liq bo'lishi kerak" });
        const taken = ['workers', 'teachers'].some(c => q.list.all(c, 0).some(x => !(c === col && x.id === user.id) && phoneKey(JSON.parse(x.data).phone) === phoneKey(phone)));
        if (taken) return send(res, 400, { error: "Bu telefon raqam boshqa xodimda band" });
        // qo'shimcha raqam ham kirish uchun ishlatiladi — u boshqa xodimning raqami bo'lmasligi kerak
        const taken2 = phone2 && ['workers', 'teachers'].some(c => q.list.all(c, 0).some(x => { if (c === col && x.id === user.id) return false; const o = JSON.parse(x.data); return [o.phone, o.phone2].some(p => p && phoneKey(p) === phoneKey(phone2)); }));
        if (taken2) return send(res, 400, { error: "Qo'shimcha raqam boshqa xodimda band" });
        const email = String(b.email ?? d.email ?? '').trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: "Email noto'g'ri" });
        let avatar = d.avatar || '';
        if (b.avatar !== undefined) { avatar = String(b.avatar || ''); if (avatar && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar) || avatar.length > 400000)) return send(res, 400, { error: "Rasm noto'g'ri yoki juda katta" }); }
        const next = { ...d, fullname, phone, phone2, email, avatar }; q.upd.run(JSON.stringify(next), col, user.id);
        return send(res, 200, { ...user, fullname, phone, record: pubRow(col, q.get.get(col, user.id)) });
      }
      if (parts[0] === 'export') {
        if (!isCeo(user)) return send(res, 403, { error: "Zaxira nusxani faqat Super admin yuklab oladi" });
        const out = {}; for (const r of q.all.all()) if (canPay || !PAY.PRIVATE.has(r.col)) (out[r.col] = out[r.col] || []).push(pub(r.col, row(r))); // zaxirada ham parol xeshi bo'lmaydi
        return send(res, 200, out, { 'Content-Disposition': 'attachment; filename="topex-backup.json"' });
      }
      if (parts[0] === 'ops' && req.method === 'POST') {
        const fn = OPS[parts[1]]; if (!fn) return send(res, 404, { error: "Noma'lum amal" });
        if (user.isTeacher && FINANCE_OPS.has(parts[1])) return send(res, 403, { error: "Moliyaviy amallarga ruxsatingiz yo'q" });
        if (user.isTeacher && !TS.TEACHER_OPS.has(parts[1])) return send(res, 403, { error: "Bu amalga ruxsatingiz yo'q" });
        const body = await readBody(req);
        const out = tx(() => fn(body, user));
        for (const c of Object.keys(out.changed || {})) out.changed[c] = out.changed[c].map(r => pub(c, r));
        return send(res, 200, out);
      }
      const col = parts[0];
      if (!COLS.has(col)) return send(res, 404, { error: "Noma'lum bo'lim" });
      if (PAY.PRIVATE.has(col)) { // faqat o'qish; o'zgartirish — /api/ops orqali (audit jurnali bilan)
        if (!canPay && !(user.isTeacher && req.method === 'GET')) return send(res, 403, { error: "Ish haqi hisob-kitobiga ruxsatingiz yo'q" }); // o'qituvchi — faqat o'z qatorini o'qiydi (pastda ajratiladi)
        if (req.method !== 'GET') return send(res, 403, { error: "Bu ma'lumot faqat «Ish haqi» bo'limi orqali o'zgartiriladi" });
      }
      const id = parts[1] ? Number(parts[1]) : null;
      if (req.method !== 'GET' && !canWrite(user, col)) return send(res, 403, { error: ADMIN_COLS.has(col) ? "Xodimlar, lavozimlar va sozlamalarni faqat Super admin o'zgartiradi" : "Bu bo'limni o'zgartirishga ruxsatingiz yo'q" });
      if (user.isTeacher) { // o'qituvchi: faqat o'z guruhlari ma'lumoti
        const data = teacherData(col);
        if (req.method === 'GET') {
          const rows = TS.scopeForTeacher(user.id, { [col]: data[col] || [], groups: data.groups, classSubjects: data.classSubjects, enrollments: data.enrollments })[col] || [];
          if (url.searchParams.get('archived') === '1') return send(res, 200, []);
          if (id) { const r = rows.find(x => x.id === id); return r ? send(res, 200, pub(col, r)) : send(res, 404, { error: 'Topilmadi' }); }
          return send(res, 200, rows.map(r => pub(col, r)));
        }
        const cur = id ? (q.get.get(col, id) ? JSON.parse(q.get.get(col, id).data) : null) : null;
        if (id && !cur) return send(res, 404, { error: 'Topilmadi' });
        if (cur) { const e = TS.teacherMayWrite(user.id, col, cur, data); if (e) return send(res, 403, { error: e }); }
        if (req.method !== 'DELETE') {
          const body = await readBody(req); req._body = body;
          if (col === 'teacherNotes' && req.method === 'POST') body.teacherId = user.id;
          const e = TS.teacherMayWrite(user.id, col, { ...(cur || {}), ...body }, data); if (e) return send(res, 403, { error: e });
        }
        if (url.searchParams.get('hard') === '1') return send(res, 403, { error: "Butunlay o'chirishga faqat Super admin ruxsat etilgan" });
      }
      if (req.method === 'GET') {
        if (id) { const r = q.get.get(col, id); return r ? send(res, 200, pubRow(col, r)) : send(res, 404, { error: 'Topilmadi' }); }
        return send(res, 200, q.list.all(col, url.searchParams.get('archived') === '1' ? 1 : 0).map(r => pubRow(col, r)));
      }
      if (req.method === 'POST' && !id) {
        const body = req._body || await readBody(req);
        delete body.id; delete body.hasPassword; for (const k of Object.keys(body)) if (k.startsWith('_')) delete body[k];
        if (body.password && SECRET_COLS.has(col) && isCeo(user)) body.password = hash(body.password); else delete body.password;
        if (col === 'attendance') attGuard(user, body.date, body.groupId);
        if (col === 'grades') gradeGuard(body);
        body.createdAt = body.createdAt || new Date().toISOString();
        const nid = create(col, body);
        return send(res, 201, pubRow(col, q.get.get(col, nid)));
      }
      if (req.method === 'POST' && id && parts[2] === 'restore') { if (!isCeo(user) && !permsOf(user).includes('archive')) return send(res, 403, { error: "Arxivdan tiklashga ruxsatingiz yo'q" }); q.rest.run(col, id); return send(res, 200, { ok: true }); }
      if (req.method === 'PUT' && id) {
        const r = q.get.get(col, id); if (!r) return send(res, 404, { error: 'Topilmadi' });
        const body = req._body || await readBody(req); const cur = JSON.parse(r.data);
        if (col === 'attendance') { attGuard(user, cur.date, cur.groupId); if (body.date && body.date !== cur.date) attGuard(user, body.date, body.groupId ?? cur.groupId); }
        if (col === 'grades' && 'grade' in body) gradeGuard({ ...cur, ...body });
        delete body.id; for (const k of Object.keys(body)) if (k.startsWith('_')) delete body[k];
        // parol faqat Super admin tomonidan (yoki /api/password orqali) qo'yiladi
        delete body.pwEnc; delete body.pwVisible;
        if ('password' in body) { if (body.password && SECRET_COLS.has(col) && isCeo(user)) { if (col === 'teachers') body.pwEnc = pwEncrypt(body.password); body.password = hash(body.password); } else delete body.password; }
        delete body.hasPassword;
        const next = { ...cur, ...body }; q.upd.run(JSON.stringify(next), col, id);
        return send(res, 200, pubRow(col, q.get.get(col, id)));
      }
      if (req.method === 'DELETE' && id) {
        if (col === 'attendance' && user.isTeacher) { const r = q.get.get(col, id); if (r) { const a = JSON.parse(r.data); attGuard(user, a.date, a.groupId); } }
        if (url.searchParams.get('hard') === '1') {
          // butunlay o'chirish — faqat Super admin (dars jadvalidagi bir kunlik yozuvlar bundan mustasno)
          if (col !== 'timetable' && !isCeo(user)) return send(res, 403, { error: "Butunlay o'chirishga faqat Super admin ruxsat etilgan" });
          q.del.run(col, id);
        } else q.arch.run(col, id);
        return send(res, 200, { ok: true });
      }
      return send(res, 405, { error: 'Metod qo\'llanmaydi' });
    }
    // statik fayllar
    let f = p === '/' ? '/index.html' : p;
    const full = path.normalize(path.join(FRONTEND_DIST, f));
    if (!full.startsWith(FRONTEND_DIST + path.sep)) return send(res, 403, 'Forbidden');
    fs.readFile(full, (err, buf) => {
      if (err) {
        return fs.readFile(path.join(FRONTEND_DIST, 'index.html'), (e2, b2) => e2 ? send(res, 404, 'Not found') : (res.writeHead(200, { ...SEC_HEADERS, 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' }), res.end(b2)));
      }
      res.writeHead(200, { ...SEC_HEADERS, 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(buf);
    });
  } catch (e) {
    if (e instanceof Bad) return send(res, e.code, { error: e.message });
    console.error(e); send(res, 500, { error: IS_PROD ? 'Serverda xatolik yuz berdi' : String(e.message || e) });
  }
}
export = handler;
if (require.main === module) {
  http.createServer(handler).listen(PORT, () => console.log('Topex CRM: port ' + PORT));
  if (process.env.BACKUP_DISABLED !== '1') { dailyBackup(); setInterval(dailyBackup, 3600e3).unref(); }
  GS.start(); // moliya jadvalini avtomatik yangilash (sozlangan bo'lsa)
}
