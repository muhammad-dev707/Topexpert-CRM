import type { Queries, Rec } from './types';
// O'qituvchilar ish haqini avtomatik hisoblash (backend). server.js dan ulanadi.
// Kolleksiyalar (records jadvalida):
//   salaryTariffs: { category, categoryName, qualification ('diplom_sert'|'diplom'|'yoq'|''), formula ('per_student'|'per_student_lesson'),
//                    amount, from:'YYYY-MM', active }  — tarif o'zgarsa yangi versiya yoziladi (eski oylar eski versiyani ishlatadi)
//   payrolls:      { month:'YYYY-MM', status:'draft'|'approved', units:[...], teachers:[...], total, warnings, tariffs } — har oy bitta yozuv
//   auditLog:      { at, by, action, month?, details }
// Fan turi: classSubjects.salaryCategory (guruhga fan biriktirishda), bo'lmasa courses.salaryCategory (eski). O'qituvchi malakasi: teachers.diplomaStatus / certificateStatus.
// Davomat: attendance { groupId, subjectId, sub, studentId, date, status:'Keldi'|'Kelmadi'|'Sababli' } — har fan alohida.

const QUAL = { diplom_sert: 'Diplom + sertifikat', diplom: 'Faqat diplom', yoq: "Diplom yo'q" };
const FORMULA = { per_student: "Hisobga olingan o'quvchilar × tarif", per_student_lesson: "Hisobga olingan o'quvchilar × o'tilgan darslar × tarif" };
const DEFAULT_TARIFFS = [
  { category: 'spetsial', categoryName: 'Spetsial fan', qualification: 'diplom_sert', formula: 'per_student', amount: 200000 },
  { category: 'spetsial', categoryName: 'Spetsial fan', qualification: 'diplom', formula: 'per_student', amount: 150000 },
  { category: 'spetsial', categoryName: 'Spetsial fan', qualification: 'yoq', formula: 'per_student', amount: 100000 },
  { category: 'oddiy', categoryName: 'Oddiy fan (3-para)', qualification: '', formula: 'per_student_lesson', amount: 120000 },
  { category: 'tarix', categoryName: 'Tarix', qualification: '', formula: 'per_student', amount: 50000 },
  { category: 'onatili', categoryName: 'Ona tili', qualification: '', formula: 'per_student', amount: 50000 },
];
const MIN_PCT = 70;
// Kechikish jarimasi (standart). Sozlamada o'zgartiriladi: settings.latePenalty (so'm), settings.lateGrace (daqiqa)
const LATE_PENALTY = 20000, LATE_GRACE = 5;
const hmMin = (s: any) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }; // davomat chegarasi (shu va undan yuqori — hisobga olinadi)
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface PayrollDeps {
  q: Queries;
  row: (r: Rec) => Rec;
  getRec: (col: string, id: any) => Rec | null;
  putRec: (col: string, rec: Rec) => Rec;
  addRec: (col: string, d: Rec) => Rec;
  Bad: new (message: string, code?: number) => Error;
  num: (v: any) => number;
  // O'qituvchining har kungi birinchi darsi boshlanishi (dars jadvalidan): Map<'YYYY-MM-DD', 'HH:MM'>
  dayStarts?: (teacherId: number, from: string, to: string) => Map<string, string>;
}

export default function payroll({ q, row, getRec, putRec, addRec, Bad, num, dayStarts }: PayrollDeps) {
  const all = (col: string, withArchived?: boolean): Rec[] => [...q.list.all(col, 0), ...(withArchived ? q.list.all(col, 1) : [])].map(row);
  const nowIso = () => new Date().toISOString();
  const curMonth = () => nowIso().slice(0, 7);
  const prevMonth = m => { let [y, mo] = m.split('-').map(Number); mo--; if (!mo) { mo = 12; y--; } return `${y}-${String(mo).padStart(2, '0')}`; };
  const audit = (user, action, month, details) => addRec('auditLog', { at: nowIso(), by: user ? user.fullname : 'Tizim (avtomatik)', byId: user ? user.id : null, action, month: month || null, details });

  // Ruxsat: o'qituvchi emas va lavozimida «Ish haqi hisob-kitobi» (salary) ruxsati bor
  const can = user => { if (!user || user.isTeacher) return false; const r = getRec('roles', user.roleId); return !!r && (r.permissions || []).includes('salary'); };
  const guard = user => { if (!can(user)) throw new Bad("Ish haqi hisob-kitobiga ruxsatingiz yo'q", 403); };

  // Birinchi ishga tushishda: standart tariflar, Tarix/Ona tili fanlariga tur, Administrator lavozimiga ruxsat
  function init() {
    if (all('salaryTariffs', true).length) return;
    for (const t of DEFAULT_TARIFFS) addRec('salaryTariffs', { ...t, from: '2000-01', active: true });
    for (const c of all('courses')) {
      if (c.salaryCategory) continue;
      const n = String(c.name || '').toLowerCase();
      const cat = /tarix/.test(n) ? 'tarix' : /ona tili/.test(n) ? 'onatili' : '';
      if (cat) putRec('courses', { ...c, salaryCategory: cat });
    }
    for (const r of all('roles')) { const p = r.permissions || []; if (p.includes('settings') && p.includes('finance') && !p.includes('salary')) putRec('roles', { ...r, permissions: [...p, 'salary'] }); }
    audit(null, "Standart tariflar o'rnatildi", null, DEFAULT_TARIFFS.map(t => `${t.categoryName}${t.qualification ? ' / ' + QUAL[t.qualification] : ''}: ${t.amount}`).join('; '));
  }

  const qualOf = t => t?.diplomaStatus === 'Bor' ? (t.certificateStatus === 'Bor' ? 'diplom_sert' : 'diplom') : 'yoq';
  // Shu oy uchun amaldagi tarif: faol, from <= oy, eng so'nggi versiya
  function tariffFor(tariffs, category, qual, month) {
    const ofCat = tariffs.filter(x => x.category === category);
    const needsQual = ofCat.some(x => x.qualification);
    return ofCat.filter(x => x.active !== false && x.from <= month && (needsQual ? x.qualification === qual : !x.qualification))
      .sort((a, b) => b.from.localeCompare(a.from) || b.id - a.id)[0] || null;
  }
  const settingsRec = () => all('settings')[0] || null;
  const lateRule = () => { const s = settingsRec() || {}; return { penalty: s.latePenalty == null || s.latePenalty === '' ? LATE_PENALTY : Math.max(0, num(s.latePenalty)), grace: s.lateGrace == null || s.lateGrace === '' ? LATE_GRACE : Math.max(0, num(s.lateGrace)) }; };
  const findPayroll = month => all('payrolls').find(p => p.month === month) || null;

  function compute(month) {
    const from = month + '-01', to = month + '-31';
    const tariffs = all('salaryTariffs', true); // eski versiyalar ham kerak (from bo'yicha tanlanadi)
    const byId = list => new Map<any, any>(list.map(x => [x.id, x]));
    const groups = byId(all('groups', true)), courses = byId(all('courses', true)), teachers = byId(all('teachers', true)), students = byId(all('students', true));
    const enrollments = all('enrollments');
    const att = all('attendance').filter(a => a.date >= from && a.date <= to);
    // Bir o'quvchining bir fandagi bir kunlik davomati — faqat bitta (takror yozuvlar bir dars deb sanaladi)
    const attBy = new Map();
    for (const a of att.sort((x, y) => x.id - y.id)) {
      const k = `${a.groupId}|${a.subjectId}|${a.sub || ''}`;
      if (!attBy.has(k)) attBy.set(k, new Map());
      attBy.get(k).set(`${a.studentId}|${a.date}`, a);
    }
    // Guruh fanlari: faollari + oy ichida davomati bo'lgan arxivdagilari
    const subjMap = new Map();
    for (const cs of all('classSubjects')) subjMap.set(`${cs.groupId}|${cs.courseId}`, cs);
    for (const cs of q.list.all('classSubjects', 1).map(row)) { const k = `${cs.groupId}|${cs.courseId}`; if (!subjMap.has(k) && [...attBy.keys()].some(x => x.startsWith(k + '|'))) subjMap.set(k, cs); }

    const warnings = [], units = [], usedKeys = new Set(), usedTariffs = new Map();
    for (const cs of subjMap.values()) {
      const g = groups.get(cs.groupId), c = courses.get(cs.courseId);
      if (!g || !c) continue;
      for (const sub of cs.split ? ['A', 'B'] : ['']) {
        const key = `${cs.groupId}|${cs.courseId}|${sub}`; usedKeys.add(key);
        const recs = attBy.get(key) || new Map();
        const teacherId = (sub === 'B' ? cs.teacherIdB : cs.teacherId) || null;
        const t = teachers.get(teacherId);
        const dates = [...new Set<any>([...recs.values()].map(a => a.date))].sort();
        const lessons = dates.length;
        const sids = new Set<any>([...recs.values()].map(a => a.studentId));
        for (const e of enrollments) if (e.groupId === cs.groupId && e.status === 'Aktiv' && (!sub || (e.sub || {})[cs.courseId] === sub)) sids.add(e.studentId);
        const uw = [];
        const label = `${g.name} — ${c.name}${sub ? ` (${sub})` : ''}`;
        if (!sids.size && !lessons) continue; // o'quvchisi ham, darsi ham yo'q — hisoblanadigan narsa yo'q
        if (!t) uw.push(`${label}: o'qituvchi biriktirilmagan`);
        if (!lessons) uw.push(`${label}: bu oyda davomat olingan dars yo'q — davomat hisoblanmadi`);
        const list = [...sids].map(sid => {
          const st = students.get(sid);
          const mine = dates.map(d => recs.get(`${sid}|${d}`)).filter(Boolean);
          const present = mine.filter(a => a.status === 'Keldi').length;
          const r = { id: sid, name: st ? st.fullname : `#${sid}`, total: lessons, present, marked: mine.length, pct: null, counted: false, reason: '' };
          if (!lessons) r.reason = "Dars o'tilmagan";
          else if (!mine.length) { r.reason = "Davomat ma'lumoti yo'q"; uw.push(`${label}: ${r.name} — davomat ma'lumoti yo'q, hisobga qo'shilmadi`); }
          else { r.pct = Math.round(present / lessons * 1000) / 10; r.counted = present * 100 >= MIN_PCT * lessons; r.reason = r.counted ? '' : `Davomat ${MIN_PCT}% dan past`; }
          return r;
        }).sort((a, b) => a.name.localeCompare(b.name));
        const counted = list.filter(s => s.counted).length;
        const qual = qualOf(t);
        const category = cs.salaryCategory || c.salaryCategory || '';
        const tariff = category ? tariffFor(tariffs, category, qual, month) : null;
        if (!category) uw.push(`${label}: fan turi belgilanmagan (Guruh → Fanlar → tahrirlash) — summa hisoblanmadi`);
        else if (!tariff) uw.push(`${label}: «${category}» turi uchun ${month} oyida amaldagi tarif yo'q`);
        if (t && !t.diplomaStatus && tariff?.qualification) uw.push(`${t.fullname}: diplom/sertifikat ma'lumoti kiritilmagan — «${QUAL.yoq}» tarifi qo'llandi`);
        const amount = tariff ? (tariff.formula === 'per_student_lesson' ? counted * lessons * num(tariff.amount) : counted * num(tariff.amount)) : 0;
        if (tariff) usedTariffs.set(tariff.id, tariff);
        warnings.push(...uw);
        units.push({
          groupId: g.id, groupName: g.name, courseId: c.id, courseName: c.name, sub, teacherId, teacherName: t ? t.fullname : "O'qituvchi biriktirilmagan",
          category, categoryName: tariff?.categoryName || category, qualification: tariff?.qualification ? qual : '',
          tariffId: tariff?.id || null, tariffAmount: tariff ? num(tariff.amount) : 0, formula: tariff?.formula || '',
          lessons, lessonDates: dates, students: list, total: list.length, counted, notCounted: list.length - counted, amount, warnings: uw,
        });
      }
    }
    for (const k of attBy.keys()) if (!usedKeys.has(k)) { const [gid, cid, sub] = k.split('|'); warnings.push(`${groups.get(Number(gid))?.name || '#' + gid} — ${courses.get(Number(cid))?.name || '#' + cid}${sub ? ` (${sub})` : ''}: davomat bor, lekin fan guruhga biriktirilmagan — hisobga olinmadi`); }
    // O'qituvchi bo'yicha yig'indi (bir nechta fan/guruh — alohida hisoblanib, qo'shiladi)
    const tm = new Map();
    for (const u of units) {
      const k = u.teacherId || 0;
      const x = tm.get(k) || { teacherId: u.teacherId, name: u.teacherName, qualification: u.teacherId ? qualOf(teachers.get(u.teacherId)) : '', units: 0, students: 0, counted: 0, notCounted: 0, lessons: 0, amount: 0 };
      x.units++; x.students += u.total; x.counted += u.counted; x.notCounted += u.notCounted; x.lessons += u.lessons; x.amount += u.amount;
      tm.set(k, x);
    }
    // Kechikish jarimasi: «Xodimlar davomati»dagi kelgan vaqt o'sha kungi birinchi darsdan kechiksa (kechirim daqiqasidan ortiq)
    const rule = lateRule();
    const wAtt = all('workerAttendance').filter(a => a.teacherId && a.came && a.date >= from && a.date <= to);
    const bon = all('bonuses').filter(b => b.teacherId && b.date >= from && b.date <= to);
    const monthEnd = `${month}-${String(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate()).padStart(2, '0')}`;
    const startsCache = new Map<any, Map<string, string>>();
    const startsOf = tid => { if (!startsCache.has(tid)) startsCache.set(tid, dayStarts ? dayStarts(Number(tid), from, monthEnd) : new Map()); return startsCache.get(tid); };
    const tIds = new Set<any>([...wAtt.map(a => Number(a.teacherId)), ...bon.map(b => Number(b.teacherId))]);
    for (const x of tm.values()) if (x.teacherId) tIds.add(Number(x.teacherId));
    for (const tid of tIds) {
      const t = teachers.get(tid); if (!t) continue;
      const lates = [];
      for (const a of wAtt.filter(a => Number(a.teacherId) === tid).sort((x, y) => x.date.localeCompare(y.date))) {
        const start = startsOf(tid).get(a.date); const s0 = hmMin(start), c0 = hmMin(a.came);
        if (s0 == null || c0 == null) continue;
        const min = c0 - s0;
        if (min > rule.grace) lates.push({ date: a.date, start, came: a.came, min, fine: rule.penalty });
      }
      const extras = bon.filter(b => Number(b.teacherId) === tid).map(b => { const kind = b.kind === 'jarima' || (!b.kind && num(b.amount) < 0) ? 'jarima' : 'bonus'; const v = Math.abs(num(b.amount)); return { id: b.id, date: b.date, kind, amount: kind === 'jarima' ? -v : v, note: b.note || '' }; });
      if (!lates.length && !extras.length && !tm.has(tid)) continue;
      const x = tm.get(tid) || { teacherId: tid, name: t.fullname, qualification: qualOf(t), units: 0, students: 0, counted: 0, notCounted: 0, lessons: 0, amount: 0 };
      x.lates = lates; x.lateFine = lates.reduce((s, l) => s + l.fine, 0);
      x.extras = extras; x.bonus = extras.filter(e => e.amount > 0).reduce((s, e) => s + e.amount, 0); x.fine = -extras.filter(e => e.amount < 0).reduce((s, e) => s + e.amount, 0);
      x.net = Math.max(0, x.amount - x.lateFine - x.fine + x.bonus);
      tm.set(tid, x);
    }
    for (const x of tm.values()) if (x.net == null) { x.lates = []; x.lateFine = 0; x.extras = []; x.bonus = 0; x.fine = 0; x.net = x.amount; }
    const tlist = [...tm.values()].sort((a, b) => a.name.localeCompare(b.name));
    return { month, units, teachers: tlist, total: tlist.reduce((s, x) => s + x.net, 0), gross: tlist.reduce((s, x) => s + x.amount, 0), lateRule: rule, warnings: [...new Set<any>(warnings)], tariffs: [...usedTariffs.values()].map(({ _archived, _archivedAt, _createdAt, ...t }) => t), minPct: MIN_PCT };
  }

  function calc(month, user, auto?) {
    if (!MONTH_RE.test(month || '')) throw new Bad("Oy noto'g'ri (YYYY-MM)");
    if (month > curMonth()) throw new Bad("Kelajakdagi oy uchun hisoblab bo'lmaydi");
    const old = findPayroll(month);
    if (old && old.status === 'approved') throw new Bad("Bu oy tasdiqlangan — o'zgarmaydi. Qayta hisoblash uchun avval tasdiqni bekor qiling");
    const res = compute(month);
    const meta = { calculatedAt: nowIso(), calculatedBy: user ? user.fullname : 'Tizim (avtomatik)', status: 'draft' };
    const rec = old ? putRec('payrolls', { ...old, ...res, ...meta }) : addRec('payrolls', { ...res, ...meta });
    const changed: Record<string, Rec[]> = { payrolls: [rec] };
    if (!auto || !old || old.total !== res.total) changed.auditLog = [audit(user, old ? 'Qayta hisoblandi' : 'Hisoblandi', month, old ? `Jami: ${old.total} → ${res.total} so'm` : `Jami: ${res.total} so'm`)];
    return { changed };
  }

  // Avtomatik: o'tgan oy hisoblanmagan bo'lsa — hisoblanadi; joriy oy qoralamasi yangilanadi (soatiga ko'pi bilan bir marta)
  let lastTick = 0;
  function tick(force) {
    if (!force && Date.now() - lastTick < 3600e3) return; lastTick = Date.now();
    try {
      const cm = curMonth(), pm = prevMonth(cm);
      if (!findPayroll(pm)) calc(pm, null, true);
      const cur = findPayroll(cm); if (!cur || cur.status === 'draft') calc(cm, null, true);
    } catch (e) { console.error('Ish haqi avtomatik hisobi:', e.message); }
  }

  const ops = {
    payrollCalc(b, user) { guard(user); return calc(b.month, user); },
    payrollApprove(b, user) {
      guard(user); const p = findPayroll(b.month); if (!p) throw new Bad('Avval hisoblang');
      if (p.status === 'approved') throw new Bad('Bu oy allaqachon tasdiqlangan');
      const rec = putRec('payrolls', { ...p, status: 'approved', approvedAt: nowIso(), approvedBy: user.fullname });
      return { changed: { payrolls: [rec], auditLog: [audit(user, 'Tasdiqlandi', p.month, `Jami: ${p.total} so'm`)] } };
    },
    payrollReopen(b, user) {
      guard(user); const p = findPayroll(b.month); if (!p || p.status !== 'approved') throw new Bad('Bu oy tasdiqlanmagan');
      const reason = String(b.reason || '').trim(); if (reason.length < 3) throw new Bad('Tasdiqni bekor qilish sababini yozing');
      const rec = putRec('payrolls', { ...p, status: 'draft', approvedAt: null, approvedBy: null });
      return { changed: { payrolls: [rec], auditLog: [audit(user, 'Tasdiq bekor qilindi', p.month, reason)] } };
    },
    // Kechikish jarimasi qoidasi: summa (so'm) va kechirim (daqiqa)
    lateRuleSave(b, user) {
      guard(user);
      const penalty = num(b.penalty), grace = num(b.grace);
      if (penalty < 0 || grace < 0 || grace > 120) throw new Bad("Qiymatlar noto'g'ri");
      const s = settingsRec(); const old = lateRule();
      const rec = s ? putRec('settings', { ...s, latePenalty: penalty, lateGrace: grace }) : addRec('settings', { latePenalty: penalty, lateGrace: grace });
      return { changed: { settings: [rec], auditLog: [audit(user, "Kechikish jarimasi o'zgartirildi", null, `${old.penalty} so'm / ${old.grace} daq → ${penalty} so'm / ${grace} daq`)] } };
    },
    // Tarif qo'shish / o'zgartirish. Kuchga kirish oyi boshqa bo'lsa — yangi versiya (eski oylar eski narxda qoladi)
    tariffSave(b, user) {
      guard(user);
      const amount = num(b.amount); if (amount <= 0) throw new Bad("Tarif 0 dan katta bo'lishi kerak");
      if (!MONTH_RE.test(b.from || '')) throw new Bad('Kuchga kirish oyini tanlang');
      const old = b.id ? getRec('salaryTariffs', b.id) : null;
      if (b.id && !old) throw new Bad('Tarif topilmadi', 404);
      const base = old || { category: String(b.category || '').trim(), categoryName: String(b.categoryName || '').trim(), qualification: b.qualification || '', formula: b.formula };
      if (!old) {
        if (!base.categoryName) throw new Bad('Fan turi nomini yozing');
        if (!base.category) base.category = base.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'tur_' + Date.now();
        if (!FORMULA[base.formula]) throw new Bad('Hisoblash formulasini tanlang');
        if (base.qualification && !QUAL[base.qualification]) throw new Bad("Malaka darajasi noto'g'ri");
        const same = all('salaryTariffs').filter(x => x.category === base.category && x.active !== false);
        if (same.length && same.some(x => !!x.qualification !== !!base.qualification)) throw new Bad('Bu fan turida malaka bo\'yicha va malakasiz tariflarni aralashtirib bo\'lmaydi');
        if (same.some(x => x.qualification === base.qualification && x.from === b.from)) throw new Bad('Bu tarif shu oydan allaqachon bor — uni tahrirlang');
      }
      const desc = `${base.categoryName}${base.qualification ? ' / ' + QUAL[base.qualification] : ''}`;
      let rec, action;
      if (old && old.from === b.from) { rec = putRec('salaryTariffs', { ...old, amount }); action = `Tarif o'zgartirildi: ${desc}: ${old.amount} → ${amount} (${b.from} dan)`; }
      else {
        const clash = old && all('salaryTariffs').find(x => x.category === old.category && x.qualification === old.qualification && x.from === b.from && x.id !== old.id);
        if (clash) { rec = putRec('salaryTariffs', { ...clash, amount, active: true }); action = `Tarif o'zgartirildi: ${desc}: ${clash.amount} → ${amount} (${b.from} dan)`; }
        else { rec = addRec('salaryTariffs', { category: base.category, categoryName: base.categoryName, qualification: base.qualification, formula: base.formula, amount, from: b.from, active: true }); action = old ? `Tarifning yangi versiyasi: ${desc}: ${amount} (${b.from} dan, oldingi ${old.amount})` : `Yangi tarif: ${desc}: ${amount} (${b.from} dan)`; }
      }
      return { changed: { salaryTariffs: [rec], auditLog: [audit(user, action.split(':')[0], b.from, action)] } };
    },
    tariffToggle(b, user) {
      guard(user); const t = getRec('salaryTariffs', b.id); if (!t) throw new Bad('Tarif topilmadi', 404);
      const rec = putRec('salaryTariffs', { ...t, active: !!b.active });
      return { changed: { salaryTariffs: [rec], auditLog: [audit(user, b.active ? 'Tarif faollashtirildi' : 'Tarif faolsizlantirildi', t.from, `${t.categoryName}${t.qualification ? ' / ' + QUAL[t.qualification] : ''}: ${t.amount} (${t.from} dan)`)] } };
    },
  };
  return { ops, init, tick, can, PRIVATE: new Set<any>(['payrolls', 'auditLog', 'salaryTariffs']) };
};
