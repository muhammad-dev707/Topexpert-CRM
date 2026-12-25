// Dars jadvali moduli — HTTP API (TZ 6-bo'lim). Har bir saqlash serverda ziddiyatga tekshiriladi, ziddiyatda 409 qaytadi.
// Ruxsatlar serverda tekshiriladi (TZ 3-bo'lim), har bir o'zgarish tt_audit_log ga yoziladi.
'use strict';
import * as C from './core';
import { xlsx } from './xlsx';

const ROLE_PERMS = {
  admin: { role: 'admin', view: 'all', edit: true, settings: true, export: 'all', history: true },
  study: { role: 'study', view: 'all', edit: true, settings: false, export: 'all', history: true },
  viewer: { role: 'viewer', view: 'all', edit: false, settings: false, export: 'all', history: true },
  teacher: { role: 'teacher', view: 'own', edit: false, settings: false, export: 'own', history: false },
};
const normName = s => String(s || '').toLowerCase().replace(/[ʻʼ`‘’]/g, "'").split(/\s+/).filter(Boolean).sort().join(' ');
const HM = /^\d{2}:\d{2}$/;

function makeApi({ store, isCeo, permsOf, getRec, listCol = (_col: string): any[] => [] }) {
  // ---- CRM rejimi (jadval tozalangandan keyin): xona, o'qituvchi, fan va guruhlar CRM'dan olinadi
  const PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1', '#14b8a6', '#a855f7'];
  const isCrm = () => store.setting('source') === 'crm';
  function syncFromCrm() {
    if (!isCrm()) return;
    const up = (table, idCol, nameCol, items, fields) => {
      const seen = [];
      for (const it of items) {
        const name = String(it.name || '').trim().replace(/\s+/g, ' '); if (!name) continue;
        const ex = store.one(`SELECT * FROM ${table} WHERE ${idCol}=?`, it.id) || store.one(`SELECT * FROM ${table} WHERE ${nameCol}=? AND ${idCol} IS NULL`, name);
        const f = fields(it, ex);
        const clash = store.one(`SELECT id FROM ${table} WHERE ${nameCol}=? AND id<>?`, name, ex?.id ?? -1);
        const nm = clash ? name + ' (' + it.id + ')' : name;
        const ks = Object.keys(f);
        if (ex) store.run(`UPDATE ${table} SET ${nameCol}=?, ${idCol}=?${ks.map(k => ', ' + k + '=?').join('')} WHERE id=?`, nm, it.id, ...Object.values(f), ex.id);
        else store.run(`INSERT INTO ${table}(${nameCol}, ${idCol}${ks.map(k => ', ' + k).join('')}) VALUES(?,?${ks.map(() => ',?').join('')})`, nm, it.id, ...Object.values(f));
        seen.push(Number(it.id));
      }
      return seen;
    };
    const cap = v => (Number(v) > 0 ? Math.round(Number(v)) : null);
    const rooms = up('tt_rooms', 'crm_id', 'name', listCol('rooms'), r => ({ capacity: cap(r.capacity), is_active: 1 }));
    store.run(`UPDATE tt_rooms SET is_active=0 WHERE crm_id IS NULL OR crm_id NOT IN (${rooms.join(',') || 0})`);
    const teachers = up('tt_teachers', 'crm_teacher_id', 'full_name', listCol('teachers').map(t => ({ ...t, name: t.fullname })), t => ({ phone: t.phone || null, is_active: 1 }));
    store.run(`UPDATE tt_teachers SET is_active=0 WHERE crm_teacher_id IS NULL OR crm_teacher_id NOT IN (${teachers.join(',') || 0})`);
    let n = store.one('SELECT COUNT(*) c FROM tt_subjects').c;
    up('tt_subjects', 'crm_id', 'name', listCol('courses'), (c, ex) => ({ color: ex?.color || PALETTE[n++ % PALETTE.length] }));
    const cnt = {}; for (const e of listCol('enrollments')) cnt[e.groupId] = (cnt[e.groupId] || 0) + 1;
    up('tt_groups', 'crm_id', 'code', listCol('groups'), g => ({ student_count: cnt[g.id] ?? null }));
  }
  // Jadvalni to'liq tozalash: barcha darslar va CRM'ga bog'lanmagan (LC-UP'dan kelgan) xona, o'qituvchi, fan, guruhlar o'chadi
  function resetAll(user) {
    return store.tx(() => {
      const before = { lessons: store.one('SELECT COUNT(*) c FROM tt_lessons').c, rooms: store.one('SELECT COUNT(*) c FROM tt_rooms').c };
      for (const t of ['tt_lesson_groups', 'tt_lesson_days', 'tt_lesson_overrides', 'tt_tolerated', 'tt_lessons']) store.run('DELETE FROM ' + t);
      store.run('DELETE FROM tt_rooms WHERE crm_id IS NULL'); store.run('DELETE FROM tt_teachers WHERE crm_teacher_id IS NULL');
      store.run('DELETE FROM tt_subjects WHERE crm_id IS NULL'); store.run('DELETE FROM tt_groups WHERE crm_id IS NULL');
      store.setting('source', 'crm'); syncFromCrm();
      const after = { lessons: 0, rooms: store.one('SELECT COUNT(*) c FROM tt_rooms WHERE is_active=1').c };
      store.audit(user, null, 'reset', before, after, "Jadval to'liq tozalandi, ma'lumotlar CRM'dan olinadi");
      return { ok: true, before, after };
    });
  }
  // ---- Rol: CEO/sozlamalar ruxsati — administrator; «O'quv bo'limi» xodimi — o'quv bo'limi; o'qituvchi — o'z darslari; qolganlar — ko'radi
  function permsFor(user) {
    if (!user) return null;
    if (user.isTeacher) return ROLE_PERMS.teacher;
    if (isCeo(user) || permsOf(user).includes('settings')) return ROLE_PERMS.admin;
    if (getRec('workers', user.id)?.department === "O'quv bo'limi") return ROLE_PERMS.study;
    return ROLE_PERMS.viewer;
  }
  // O'qituvchi hisobi → jadvaldagi o'qituvchi: avval qo'lda bog'langan crm_teacher_id, bo'lmasa F.I.O. (so'zlar tartibidan qat'i nazar)
  function ownTeacherIds(user, meta) {
    const crm = getRec('teachers', user.id); const n = normName(crm?.fullname || user.fullname);
    return new Set<any>(meta.teachers.filter(t => t.crm_teacher_id === user.id || (!t.crm_teacher_id && n && normName(t.full_name) === n)).map(t => t.id));
  }

  const settingsOf = m => ({ term_start: m.settings.term_start || '', term_end: m.settings.term_end || '', work_start: m.settings.work_start || '08:30', work_end: m.settings.work_end || '18:00' });
  const workMin = s => Math.max(1, C.toMin(s.work_end) - C.toMin(s.work_start));
  const shiftOf = (l, periods) => { const s2 = Math.min(...periods.filter(p => p.shift === 2).map(p => C.toMin(p.start_time)), Infinity); return C.toMin(l.start) >= (s2 === Infinity ? 13 * 60 : s2) ? 2 : 1; };

  // ---- Ko'rinish tanlovi (ekran, API va Excel bir xil qoidadan foydalanadi)
  function filterLessons(items, f, ctx, periods, conflictIds) {
    const q = String(f.q || '').toLowerCase().trim();
    const text = l => [...l.groupIds.map(g => ctx.groups.get(g)?.code), ctx.subjects.get(l.subjectId)?.name, ctx.teachers.get(l.teacherId)?.full_name].join(' ').toLowerCase();
    return items.filter(l => (!f.teacher || l.teacherId === Number(f.teacher)) && (!f.room || l.roomId === Number(f.room)) && (!f.subject || l.subjectId === Number(f.subject))
      && (!f.group || l.groupIds.includes(Number(f.group))) && (!f.floor || String(ctx.rooms.get(l.roomId)?.floor ?? '-') === String(f.floor))
      && (!f.shift || shiftOf(l, periods) === Number(f.shift)) && (!f.onlyConflicts || conflictIds.has(l.id)) && (!q || text(l).includes(q)));
  }
  function conflictIdsOf(ls) { return new Set<any>(C.allPairs(ls).flatMap(p => [p.a, p.b])); }
  // mode: day (sana) | odd | even | week. Qaytaradi: ekrandagi kartalar ro'yxati
  function select(p, ls, m, ctx, allLs = ls) {
    const mode = ['day', 'odd', 'even', 'week'].includes(p.mode) ? p.mode : 'day';
    const conf = conflictIdsOf(allLs);
    const f = (arr) => filterLessons(arr, p, ctx, m.periods, conf);
    if (mode === 'day') {
      let date = p.date || '';
      if (!date && /^[1-7]$/.test(String(p.day || ''))) { const t = C.tashToday(); date = C.addDays(C.mondayOf(t), Number(p.day) - 1); }
      if (!date && C.isDate(p.day)) date = p.day;
      if (!C.isDate(date)) date = C.tashToday();
      const day = C.weekdayOf(date);
      const items = f(C.effectiveOn(date, ls, store.overrides(date, date))).map(l => ({ ...l, day, date }));
      return { mode, date, day, items };
    }
    if (mode === 'odd' || mode === 'even') {
      const set = mode === 'odd' ? [1, 3, 5] : [2, 4, 6];
      return { mode, items: f(ls.filter(l => l.days.some(d => set.includes(d)))).map(l => ({ ...l, shownDays: l.days.filter(d => set.includes(d)) })) };
    }
    return { mode, items: f(ls).flatMap(l => l.days.map(d => ({ ...l, day: d }))).sort((a, b) => a.day - b.day || C.toMin(a.start) - C.toMin(b.start)) };
  }
  // F-07: darslar, o'quvchilar, band xonalar, o'rtacha bandlik (dars daqiqalari ÷ faol xonalar × ish vaqti — LC-UP hisobi bilan bir xil)
  function stats(items, m) {
    const live = items.filter(l => !l.cancelled); const active = m.rooms.filter(r => r.is_active).length || 1;
    // toq/juft: har dars ko'rsatilgan kunlar soniga ko'paytiriladi va 3 kunga bo'linadi
    const days = live.some(l => l.shownDays) ? 3 : new Set<any>(live.map(l => l.day ?? 0)).size || 1;
    const mins = live.reduce((s, l) => s + (C.toMin(l.end) - C.toMin(l.start)) * (l.shownDays ? l.shownDays.length : 1), 0);
    return { lessons: live.length, students: live.reduce((s, l) => s + (Number(l.studentCount) || 0), 0), busyRooms: new Set<any>(live.map(l => l.roomId)).size, rooms: active, occupancy: Math.round(mins / (active * workMin(settingsOf(m)) * days) * 100) };
  }
  function visible(user, perms, ls, m) {
    if (perms.view === 'all') return ls;
    const own = ownTeacherIds(user, m);
    const ovT = new Set<any>(store.overrides().filter(o => own.has(o.teacher_id)).map(o => o.lesson_id));
    return ls.filter(l => own.has(l.teacherId) || ovT.has(l.id));
  }
  // O'tilgan darslar soni: o'quv yili boshi (sozlama) yoki amal boshlanishidan bugungacha, bekor qilinganlarsiz
  function passedCounts(ls, s) {
    const today = C.tashToday(); const cancelled = new Map();
    for (const o of store.overrides(null, today)) if (o.is_cancelled) cancelled.set(o.lesson_id, (cancelled.get(o.lesson_id) || 0) + 1);
    const out = {};
    for (const l of ls) {
      const from = [s.term_start, l.validFrom].filter(C.isDate).sort().pop(); if (!from) { out[l.id] = null; continue; }
      const to = [today, l.validTo].filter(C.isDate).sort()[0]; let n = 0;
      for (let d = from; d <= to; d = C.addDays(d, 1)) if (l.days.includes(C.weekdayOf(d))) n++;
      out[l.id] = Math.max(0, n - (cancelled.get(l.id) || 0));
    }
    return out;
  }

  // ---- Ziddiyatlar ro'yxati (panel uchun): kesishgan juftlar + ogohlantirishlar
  const label = (l, ctx) => `${l.groupIds.map(g => ctx.groups.get(g)?.code).join('-')}-guruh ${ctx.subjects.get(l.subjectId)?.name || ''}${l.subgroup ? ' ' + l.subgroup : ''} (${ctx.rooms.get(l.roomId)?.name || '?'})`;
  function conflictList(ls, m, ctx) {
    const byId = new Map<any, any>(ls.map(l => [l.id, l])); const out = [];
    for (const p of C.allPairs(ls)) {
      const a = byId.get(p.a), b = byId.get(p.b);
      const who = p.type === 'teacher' ? ctx.teachers.get(a.teacherId)?.full_name : p.type === 'room' ? ctx.rooms.get(a.roomId)?.name : C.sharedGroups(a, b).map(g => ctx.groups.get(g)?.code).join(', ') + '-guruh';
      out.push({ ...p, level: 'error', lessons: [p.a, p.b], message: `${who}: ${C.DAY_SHORT[p.day]} ${a.start}–${a.end} / ${b.start}–${b.end} — ${label(a, ctx)} va ${label(b, ctx)}` });
    }
    for (const l of ls) {
      const r = ctx.rooms.get(l.roomId);
      for (const d of l.days) {
        if (r && r.capacity != null && Number(l.studentCount) > r.capacity) out.push({ code: 'Z-04', type: 'capacity', level: 'warn', day: d, lessons: [l.id], message: `${label(l, ctx)}: ${l.studentCount} nafar, sig'im ${r.capacity}` });
        if (!l.teacherId) out.push({ code: 'Z-05', type: 'teacher', level: 'warn', day: d, lessons: [l.id], message: `${label(l, ctx)}: o'qituvchi biriktirilmagan` });
        if (r && r.capacity == null) out.push({ code: 'Z-07', type: 'room', level: 'warn', day: d, lessons: [l.id], message: `${label(l, ctx)}: ${r.name} sig'imi kiritilmagan` });
      }
    }
    return out.sort((x, y) => x.day - y.day || (x.level === y.level ? 0 : x.level === 'error' ? -1 : 1) || x.code.localeCompare(y.code));
  }

  // ---- Kiruvchi dars ma'lumotini o'qish va tekshirish
  const toId = v => (v === '' || v == null ? null : Number(v) || null);
  function readLesson(b, base = {}) {
    const has = k => Object.prototype.hasOwnProperty.call(b, k);
    const v = (k, f) => has(k) ? f(b[k]) : base[k];
    return {
      ...base,
      subjectId: v('subjectId', toId), teacherId: v('teacherId', toId), roomId: v('roomId', toId),
      subgroup: v('subgroup', s => String(s || '').toUpperCase().trim()),
      studentCount: v('studentCount', n => (n === '' || n == null ? null : Math.max(0, Math.round(Number(n)) || 0))),
      start: v('start', s => String(s || '').trim()), end: v('end', s => String(s || '').trim()),
      validFrom: v('validFrom', s => (C.isDate(s) ? s : null)), validTo: v('validTo', s => (C.isDate(s) ? s : null)),
      groupIds: v('groupIds', a => [...new Set<any>((Array.isArray(a) ? a : []).map(Number).filter(Boolean))]),
      days: v('days', a => [...new Set<any>((Array.isArray(a) ? a : []).map(Number))].sort()),
    };
  }
  function refErrors(l, ctx) {
    const e = [];
    if (l.subjectId && !ctx.subjects.has(l.subjectId)) e.push('Fan topilmadi');
    if (l.roomId && !ctx.rooms.has(l.roomId)) e.push('Xona topilmadi');
    else if (l.roomId && !ctx.rooms.get(l.roomId).is_active) e.push('Xona faol emas');
    if (l.teacherId && !ctx.teachers.has(l.teacherId)) e.push("O'qituvchi topilmadi");
    if (l.groupIds?.some(g => !ctx.groups.has(g))) e.push('Guruh topilmadi');
    if (l.validFrom && l.validTo && l.validFrom > l.validTo) e.push("Amal muddati noto'g'ri");
    return e;
  }
  const snap = l => l && ({ subjectId: l.subjectId, teacherId: l.teacherId, roomId: l.roomId, subgroup: l.subgroup, studentCount: l.studentCount, start: l.start, end: l.end, groupIds: l.groupIds, days: l.days, validFrom: l.validFrom, validTo: l.validTo });
  class Http extends Error { code: number; body: any; constructor(code: number, body: any) { super(body.error); this.code = code; this.body = body; } }
  const outC = c => ({ code: c.code, type: c.type, day: c.day, message: c.message, otherId: c.otherId, other: c.other && snap(c.other) && { id: c.other.id, ...snap(c.other) } });

  // Tekshiruv: allowed — saqlashga to'sqinlik qilmaydigan juftlar (hozir bor importdagi juftlar; Ctrl+Z da importdagi barcha juftlar)
  function evaluate(cand, others, ctx, { allowed, reason, prevReason }: { allowed: any; reason: any; prevReason?: any }) {
    const shape = [...C.validateShape(cand), ...refErrors(cand, ctx)];
    if (shape.length) throw new Http(400, { code: 'INVALID', error: shape[0], errors: shape });
    const res = C.checkLesson(cand, others, { ...ctx, tolerated: allowed });
    if (res.errors.length) throw new Http(409, { code: 'CONFLICT', error: res.errors[0].message, conflicts: res.errors.map(outC), warnings: res.warnings });
    const need = res.warnings.find(w => w.needReason);
    if (need && !String(reason || prevReason || '').trim()) throw new Http(409, { code: 'NEED_REASON', error: need.message + '. Saqlash uchun sababini yozing', warnings: res.warnings });
    return res;
  }
  const allowedFor = (action, ls, ctx) => { const s = store.currentPairKeys(ls); if (action === 'undo' || action === 'redo') for (const k of ctx.tolerated) s.add(k); return s; };

  // ---- Amallar
  function createLesson(b, user) {
    const ctx = store.ctx(); const ls = store.lessons();
    const l = readLesson(b.lesson || b, { subgroup: '', groupIds: [], days: [], studentCount: null });
    if (l.studentCount == null && !l.subgroup) { const s = l.groupIds.map(g => ctx.groups.get(g)?.student_count).filter(n => n != null); if (s.length === l.groupIds.length && s.length) l.studentCount = s.reduce((a, c) => a + c, 0); }
    const res = evaluate({ ...l, id: null }, ls, ctx, { allowed: new Set(), reason: b.reason });
    return store.tx(() => {
      const id = store.insertLesson({ ...l, reason: b.reason || null, status: l.teacherId ? 'faol' : 'qoralama' });
      store.recomputeStatuses(); const nl = store.lesson(id);
      store.audit(user, id, b.action === 'redo' ? 'redo' : 'create', null, snap(nl), b.reason);
      return { lesson: nl, warnings: res.warnings };
    });
  }
  function patchLesson(id, b, user) {
    const cur = store.lesson(id);
    if (!cur || cur.archived) throw new Http(404, { error: 'Dars topilmadi' });
    if (b.version != null && b.version !== '' && Number(b.version) !== cur.version) throw new Http(409, { code: 'STALE', error: "Bu dars boshqa foydalanuvchi tomonidan yangilangan. Jadval qayta yuklandi — o'zgarishni qaytadan bajaring", lesson: cur });
    const ctx = store.ctx(); const ls = store.lessons(); const others = ls.filter(l => l.id !== cur.id);
    const ch = readLesson(b.changes || {}, cur);
    const action = ['move', 'resize', 'edit', 'undo', 'redo'].includes(b.action) ? b.action : 'edit';
    const allowed = allowedFor(action, ls, ctx);
    const day = Number(b.day);
    // «Faqat shu kun»: dars yozuvi ikkiga ajraladi — tanlangan kun yangi yozuvga o'tadi, qolgan kunlar o'zgarmaydi
    if (b.scope === 'day' && cur.days.length > 1 && cur.days.includes(day)) {
      const to = Array.isArray(b.changes?.days) && b.changes.days.length === 1 ? Number(b.changes.days[0]) : day;
      if (to !== day && cur.days.includes(to)) throw new Http(400, { error: `Bu dars ${C.DAY_FULL[to]} kuni allaqachon bor` });
      const cand = { ...ch, id: cur.id, days: [to] };
      const res = evaluate(cand, others, ctx, { allowed, reason: b.reason, prevReason: cur.reason });
      return store.tx(() => {
        const rest = { ...cur, days: cur.days.filter(d => d !== day) };
        store.updateLesson(cur.id, rest);
        const nid = store.insertLesson({ ...cand, lcupId: null, splitFrom: cur.id, reason: b.reason || cur.reason, status: 'faol' });
        // importdagi juftlar yangi yozuvga ham o'tadi (Ctrl+Z bilan qaytarish uchun)
        const t = [...ctx.tolerated].map(k => k.split(':')).filter(([, a, bb]) => Number(a) === cur.id || Number(bb) === cur.id).map(([code, a, bb]) => ({ code, a: Number(a) === cur.id ? nid : Number(a), b: Number(bb) === cur.id ? nid : Number(bb) }));
        store.tolerate(t); store.recomputeStatuses();
        const after = store.lesson(cur.id), created = store.lesson(nid);
        store.audit(user, cur.id, 'split', snap(cur), snap(after), b.reason);
        store.audit(user, nid, action, { ...snap(cur), days: [day] }, snap(created), b.reason);
        return { lesson: after, created, warnings: res.warnings };
      });
    }
    const res = evaluate({ ...ch, id: cur.id }, others, ctx, { allowed, reason: b.reason, prevReason: cur.reason });
    return store.tx(() => {
      store.updateLesson(cur.id, { ...ch, reason: b.reason || cur.reason });
      store.recomputeStatuses(); const after = store.lesson(cur.id);
      store.audit(user, cur.id, action, snap(cur), snap(after), b.reason);
      return { lesson: after, warnings: res.warnings };
    });
  }
  function archiveLesson(id, b, user) {
    const cur = store.lesson(id); if (!cur || cur.archived) throw new Http(404, { error: 'Dars topilmadi' });
    if (b.version != null && b.version !== '' && Number(b.version) !== cur.version) throw new Http(409, { code: 'STALE', error: "Bu dars boshqa foydalanuvchi tomonidan yangilangan", lesson: cur });
    return store.tx(() => { store.setArchived(cur.id, true); store.recomputeStatuses(); store.audit(user, cur.id, b.action === 'undo' ? 'undo' : 'archive', snap(cur), null, b.reason); return { ok: true, lesson: store.lesson(cur.id) }; });
  }
  function restoreLesson(id, b, user) {
    const cur = store.lesson(id); if (!cur || !cur.archived) throw new Http(404, { error: 'Arxivda bunday dars yo\'q' });
    const ctx = store.ctx(); const ls = store.lessons();
    const res = evaluate(cur, ls, ctx, { allowed: allowedFor(b.action, ls, ctx), reason: b.reason, prevReason: cur.reason });
    return store.tx(() => { store.setArchived(cur.id, false); store.recomputeStatuses(); store.audit(user, cur.id, ['undo', 'redo'].includes(b.action) ? b.action : 'restore', null, snap(cur), b.reason); return { lesson: store.lesson(cur.id), warnings: res.warnings }; });
  }
  // F-19: bir martalik almashtirish (aniq sana uchun boshqa o'qituvchi/xona/vaqt yoki bekor qilish)
  function addOverride(id, b, user) {
    const cur = store.lesson(id); if (!cur || cur.archived) throw new Http(404, { error: 'Dars topilmadi' });
    const date = String(b.date || '');
    if (!C.isDate(date)) throw new Http(400, { error: "Sana noto'g'ri" });
    const wd = C.weekdayOf(date);
    if (!cur.days.includes(wd)) throw new Http(400, { error: `Bu dars ${C.DAY_FULL[wd]} kuni o'tilmaydi` });
    const o = { lesson_id: cur.id, date, teacher_id: toId(b.teacherId), room_id: toId(b.roomId), start_time: HM.test(b.start || '') ? b.start : null, end_time: HM.test(b.end || '') ? b.end : null, is_cancelled: !!b.isCancelled, reason: String(b.reason || '').trim() };
    if (!o.reason) throw new Http(400, { error: 'Almashtirish sababini yozing' });
    let res = { warnings: [] };
    if (!o.is_cancelled) {
      const ctx = store.ctx();
      const prev = store.overrides(date, date).filter(x => x.lesson_id !== cur.id);
      const day = C.effectiveOn(date, store.lessons(), prev).filter(l => !l.cancelled).map(l => ({ ...l, days: [wd] }));
      const cand = { ...cur, id: cur.id, days: [wd], teacherId: o.teacher_id ?? cur.teacherId, roomId: o.room_id ?? cur.roomId, start: o.start_time || cur.start, end: o.end_time || cur.end };
      res = evaluate(cand, day.filter(l => l.id !== cur.id), ctx, { allowed: store.currentPairKeys(day), reason: b.reason });
    }
    return store.tx(() => { const before = store.overrides(date, date).find(x => x.lesson_id === cur.id) || null; const saved = store.upsertOverride(o); store.audit(user, cur.id, 'override', before, saved, o.reason); return { override: saved, warnings: res.warnings }; });
  }
  function removeOverride(id, oid, user) {
    const o = store.override(oid); if (!o || o.lesson_id !== Number(id)) throw new Http(404, { error: 'Almashtirish topilmadi' });
    return store.tx(() => { store.deleteOverride(oid); store.audit(user, o.lesson_id, 'override_delete', o, null, null); return { ok: true }; });
  }

  // ---- Hisobotlar
  function freeRooms(p) {
    const m = store.meta(); const ctx = store.ctx(m); const ls = store.lessons();
    let day = Number(p.day); let items;
    if (C.isDate(p.date)) { day = C.weekdayOf(p.date); items = C.effectiveOn(p.date, ls, store.overrides(p.date, p.date)).filter(l => !l.cancelled); }
    else { if (!(day >= 1 && day <= 7)) throw new Http(400, { error: 'Kun yoki sanani tanlang' }); items = ls.filter(l => l.days.includes(day)); }
    if (!HM.test(p.start || '') || !HM.test(p.end || '') || C.toMin(p.end) <= C.toMin(p.start)) throw new Http(400, { error: "Vaqt oralig'ini to'g'ri kiriting" });
    const seats = Number(p.seats) || 0; const slot = { start: p.start, end: p.end };
    const busy = new Map(); for (const l of items) if (C.overlaps(l, slot)) (busy.get(l.roomId) || busy.set(l.roomId, []).get(l.roomId)).push(l.id);
    const rooms = m.rooms.filter(r => r.is_active);
    return {
      day, start: p.start, end: p.end, seats,
      free: rooms.filter(r => !busy.has(r.id) && (r.capacity == null || r.capacity >= seats)).map(r => ({ id: r.id, name: r.name, floor: r.floor, capacity: r.capacity, unknownCapacity: r.capacity == null })).sort((a, b) => (a.capacity ?? 1e9) - (b.capacity ?? 1e9)),
      small: rooms.filter(r => !busy.has(r.id) && r.capacity != null && r.capacity < seats).map(r => ({ id: r.id, name: r.name, capacity: r.capacity })),
      busy: rooms.filter(r => busy.has(r.id)).map(r => ({ id: r.id, name: r.name, lessons: busy.get(r.id).map(i => label(ls.find(l => l.id === i), ctx)) })),
    };
  }
  // F-23: vaqt bo'yicha = band daqiqalar (ustma-ustlar bir marta) ÷ ish daqiqalari; o'rin bo'yicha = o'quvchilar ÷ sig'im (darslar bo'yicha o'rtacha)
  function efficiency(p) {
    const m = store.meta(); const s = settingsOf(m); const ls = store.lessons();
    const t = C.tashToday(); const from = C.isDate(p.from) ? p.from : C.mondayOf(t); const to = C.isDate(p.to) ? p.to : C.addDays(C.mondayOf(t), 5);
    if (to < from || (Date.parse(to) - Date.parse(from)) / 864e5 > 366) throw new Http(400, { error: "Sana oralig'i noto'g'ri (ko'pi bilan 1 yil)" });
    const ws = C.toMin(s.work_start), we = C.toMin(s.work_end);
    const ovs = store.overrides(from, to); const acc = new Map<any, any>(m.rooms.filter(r => r.is_active).map(r => [r.id, { busy: 0, work: 0, seat: [], lessons: 0 }]));
    let days = 0;
    for (let d = from; d <= to; d = C.addDays(d, 1)) {
      if (C.weekdayOf(d) === 7) continue; days++;
      const eff = C.effectiveOn(d, ls, ovs).filter(l => !l.cancelled);
      for (const [rid, a] of acc) {
        const mine = eff.filter(l => l.roomId === rid); a.work += we - ws; a.lessons += mine.length;
        a.busy += C.unionMinutes(mine.map(l => [Math.max(ws, C.toMin(l.start)), Math.min(we, C.toMin(l.end))]));
        const r = m.rooms.find(x => x.id === rid); if (r.capacity) for (const l of mine) if (l.studentCount != null) a.seat.push(l.studentCount / r.capacity);
      }
    }
    const rooms = m.rooms.filter(r => r.is_active).map(r => { const a = acc.get(r.id); return { id: r.id, name: r.name, floor: r.floor, capacity: r.capacity, lessons: a.lessons, busyMin: a.busy, workMin: a.work, timePct: a.work ? Math.round(a.busy / a.work * 1000) / 10 : 0, seatPct: r.capacity == null ? null : a.seat.length ? Math.round(a.seat.reduce((x, y) => x + y, 0) / a.seat.length * 1000) / 10 : 0, excluded: r.capacity == null }; });
    const seatAll = [...acc.values()].flatMap(a => a.seat); const B = rooms.reduce((x, r) => x + r.busyMin, 0), W = rooms.reduce((x, r) => x + r.workMin, 0);
    return { from, to, days, work: `${s.work_start}–${s.work_end}`, rooms, total: { timePct: W ? Math.round(B / W * 1000) / 10 : 0, seatPct: seatAll.length ? Math.round(seatAll.reduce((x, y) => x + y, 0) / seatAll.length * 1000) / 10 : null, excluded: rooms.filter(r => r.excluded).map(r => r.name) } };
  }
  function exportRows(sel, ctx) {
    const head = ['Kun', 'Sana', 'Boshlanish', 'Tugash', 'Xona', 'Guruh', 'Fan', 'Kichik guruh', "O'qituvchi", "O'quvchilar", "Xona sig'imi", 'Holat', 'Izoh'];
    const rows = sel.items.filter(l => !l.cancelled).map(l => {
      const r = ctx.rooms.get(l.roomId);
      return [l.shownDays ? l.shownDays.map(d => C.DAY_SHORT[d]).join(', ') : C.DAY_FULL[l.day], l.date || '', l.start, l.end, r?.name || '', l.groupIds.map(g => ctx.groups.get(g)?.code).join(', '), ctx.subjects.get(l.subjectId)?.name || '', l.subgroup || '', ctx.teachers.get(l.teacherId)?.full_name || "biriktirilmagan", l.studentCount ?? '', r?.capacity ?? "noma'lum", l.status, l.override ? `Bir martalik: ${l.override.reason || ''}` : ''];
    });
    return [head, ...rows];
  }

  // ---- Marshrutlar
  const matches = parts => ['schedule', 'lessons', 'conflicts'].includes(parts[0]) || (parts[0] === 'rooms' && ['free', 'efficiency'].includes(parts[1]));
  // O'qituvchining har kungi birinchi darsi boshlanishi (ish haqi: kechikish jarimasi uchun). Bekor qilingan darslar hisobga olinmaydi.
  function teacherDayStarts(crmTeacherId, from, to) {
    const out = new Map<string, string>();
    if (!C.isDate(from) || !C.isDate(to)) return out;
    const own = ownTeacherIds({ id: crmTeacherId, fullname: '' }, store.meta());
    if (!own.size) return out;
    const ls = store.lessons(), ovs = store.overrides(from, to);
    for (let d = from; d <= to; d = C.addDays(d, 1)) {
      const first = C.effectiveOn(d, ls, ovs).filter(l => !l.cancelled && own.has(l.teacherId)).map(l => l.start).sort((x, y) => C.toMin(x) - C.toMin(y))[0];
      if (first) out.set(d, first);
    }
    return out;
  }

  async function handle(req, res, parts, url, user, { send, readBody }) {
    const perms = permsFor(user);
    const P = Object.fromEntries(url.searchParams);
    const need = (ok, msg) => { if (!ok) throw new Http(403, { error: msg }); };
    const meth = req.method;
    try {
      if (parts[0] === 'schedule') {
        const sub = parts[1] || '';
        if (meth === 'GET' && sub === 'all') {
          store.tx(syncFromCrm);
          const m = store.meta(); const ctx = store.ctx(m); const all = store.lessons(); const ls = visible(user, perms, all, m); const s = settingsOf(m);
          const ids = new Set<any>(ls.map(l => l.id)); const passed = passedCounts(ls, s);
          return send(res, 200, { ...m, source: isCrm() ? 'crm' : 'lcup', settings: s, lessons: ls.map(l => ({ ...l, passed: passed[l.id] })), overrides: store.overrides().filter(o => ids.has(o.lesson_id)), conflicts: conflictList(all, m, ctx).filter(c => c.lessons.some(i => ids.has(i))), perms, today: C.tashToday(), own: perms.view === 'own' ? [...ownTeacherIds(user, m)] : null });
        }
        if (meth === 'GET' && (sub === '' || sub === 'week')) {
          const m = store.meta(); const ctx = store.ctx(m); const all = store.lessons(); const ls = visible(user, perms, all, m);
          const sel = select(sub === 'week' ? { ...P, mode: 'week' } : P, ls, m, ctx, all);
          return send(res, 200, { ...sel, stats: stats(sel.items, m) });
        }
        if (meth === 'GET' && sub === 'history') { need(perms.history, "O'zgarishlar tarixini ko'rishga ruxsatingiz yo'q"); return send(res, 200, store.history({ lesson: P.lesson ? Number(P.lesson) : null, limit: P.limit })); }
        if (meth === 'GET' && sub === 'export') {
          need(perms.export, "Eksportga ruxsatingiz yo'q");
          const m = store.meta(); const ctx = store.ctx(m); const all = store.lessons(); const ls = visible(user, perms, all, m);
          const sel = select(P, ls, m, ctx, all); const rows = exportRows(sel, ctx);
          const title = sel.mode === 'day' ? `Jadval ${sel.date} (${C.DAY_FULL[sel.day]})` : sel.mode === 'odd' ? 'Jadval toq kunlar' : sel.mode === 'even' ? 'Jadval juft kunlar' : 'Haftalik jadval';
          const buf = xlsx([{ name: 'Jadval', rows, widths: [12, 11, 10, 9, 18, 14, 22, 8, 32, 11, 11, 12, 24] }]);
          const fname = `dars-jadvali-${sel.date || sel.mode}.xlsx`;
          return send(res, 200, buf, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${fname}"`, 'X-Rows': String(rows.length - 1), 'X-Title': encodeURIComponent(title) });
        }
        if (meth === 'POST' && sub === 'reset') {
          need(perms.settings, "Jadvalni faqat administrator tozalaydi");
          const b = await readBody(req); if (b.confirm !== 'TOZALASH') throw new Http(400, { error: "Tasdiqlash uchun TOZALASH so'zini yozing" });
          return send(res, 200, resetAll(user));
        }
        // Sozlamalar: xona, sig'im, para vaqtlari, fan rangi, o'qituvchi, guruh — faqat administrator
        if (['rooms', 'subjects', 'teachers', 'groups', 'periods', 'settings'].includes(sub) && meth !== 'GET') {
          need(perms.settings, "Sozlamalarni faqat administrator o'zgartiradi");
          const b = await readBody(req); const id = Number(parts[2]) || null;
          const out = store.tx(() => saveSetting(sub, id, b, user, meth));
          return send(res, 200, out);
        }
        return send(res, 404, { error: "Noma'lum so'rov" });
      }
      if (parts[0] === 'conflicts' && meth === 'GET') { const m = store.meta(); const all = store.lessons(); const ls = visible(user, perms, all, m); const ids = new Set<any>(ls.map(l => l.id)); return send(res, 200, conflictList(all, m, store.ctx(m)).filter(c => c.lessons.some(i => ids.has(i)))); }
      if (parts[0] === 'rooms' && parts[1] === 'free' && meth === 'GET') return send(res, 200, freeRooms(P));
      if (parts[0] === 'rooms' && parts[1] === 'efficiency' && meth === 'GET') { need(perms.view === 'all', "Xonalar samaradorligini ko'rishga ruxsatingiz yo'q"); return send(res, 200, efficiency(P)); }
      if (parts[0] === 'lessons') {
        const id = Number(parts[1]) || null;
        if (meth === 'GET' && id) { const l = store.lesson(id); if (!l || !visible(user, perms, [l], store.meta()).length) throw new Http(404, { error: 'Dars topilmadi' }); return send(res, 200, { ...l, overrides: store.overrides().filter(o => o.lesson_id === id) }); }
        if (meth === 'POST' && parts[1] === 'check') {
          const b = await readBody(req); const ctx = store.ctx(); const ls = store.lessons();
          const base = b.id ? store.lesson(b.id) : null;
          const l = readLesson(b.lesson || b, base || { subgroup: '', groupIds: [], days: [] });
          const cand = { ...l, id: base?.id ?? null };
          const shape = [...C.validateShape(cand), ...refErrors(cand, ctx)];
          const r = C.checkLesson(cand, ls.filter(x => x.id !== cand.id), { ...ctx, tolerated: store.currentPairKeys(ls) });
          return send(res, 200, { ok: !shape.length && !r.errors.length, invalid: shape, conflicts: r.errors.map(outC), known: r.known.map(outC), warnings: r.warnings });
        }
        need(perms.edit, "Jadvalni faqat o'quv bo'limi va administrator o'zgartiradi");
        const b = meth === 'DELETE' ? { ...P } : await readBody(req);
        if (meth === 'POST' && !id) return send(res, 201, createLesson(b, user));
        if (meth === 'PATCH' && id) return send(res, 200, patchLesson(id, b, user));
        if (meth === 'DELETE' && id && !parts[2]) return send(res, 200, archiveLesson(id, b, user));
        if (meth === 'POST' && id && parts[2] === 'restore') return send(res, 200, restoreLesson(id, b, user));
        if (meth === 'POST' && id && parts[2] === 'overrides') return send(res, 201, addOverride(id, b, user));
        if (meth === 'DELETE' && id && parts[2] === 'overrides' && parts[3]) return send(res, 200, removeOverride(id, Number(parts[3]), user));
      }
      return send(res, 405, { error: "Metod qo'llanmaydi" });
    } catch (e) {
      if (e instanceof Http) return send(res, e.code, e.body);
      throw e;
    }
  }

  function saveSetting(kind, id, b, user, meth) {
    const bad = msg => { throw new Http(400, { error: msg }); };
    const cap = v => (v === '' || v == null ? null : (Number(v) > 0 && Number(v) < 10000 ? Math.round(Number(v)) : bad("Sig'im musbat son bo'lsin")));
    const intOrNull = v => (v === '' || v == null ? null : Number.isFinite(Number(v)) ? Math.round(Number(v)) : bad("Son noto'g'ri"));
    const name = (v, what) => { const s = String(v ?? '').trim().replace(/\s+/g, ' '); if (!s) bad(`${what} nomini yozing`); return s; };
    const uniq = (table, col, val, selfId) => { const r = store.one(`SELECT id FROM ${table} WHERE ${col}=?`, val); if (r && r.id !== selfId) bad(`«${val}» allaqachon bor`); };
    let before = null, after = null;
    if (kind === 'periods') {
      const ps = Array.isArray(b.periods) ? b.periods : bad("Para ro'yxati kerak");
      const clean = ps.map((p, i) => ({ shift: Number(p.shift) === 2 ? 2 : 1, number: Number(p.number) || i + 1, start_time: String(p.start_time || ''), end_time: String(p.end_time || '') }));
      for (const p of clean) if (!HM.test(p.start_time) || !HM.test(p.end_time) || C.toMin(p.end_time) <= C.toMin(p.start_time)) bad(`${p.number}-para vaqti noto'g'ri`);
      if (new Set<any>(clean.map(p => p.number)).size !== clean.length) bad('Para raqamlari takrorlanmasin');
      before = store.all('SELECT shift, number, start_time, end_time FROM tt_periods ORDER BY number');
      store.run('DELETE FROM tt_periods'); for (const p of clean) store.run('INSERT INTO tt_periods(shift, number, start_time, end_time) VALUES(?,?,?,?)', p.shift, p.number, p.start_time, p.end_time);
      after = clean;
    } else if (kind === 'settings') {
      before = settingsOf(store.meta());
      for (const k of ['term_start', 'term_end']) if (k in b) { if (b[k] && !C.isDate(b[k])) bad("Sana noto'g'ri"); store.setting(k, b[k] || ''); }
      for (const k of ['work_start', 'work_end']) if (k in b) { if (!HM.test(b[k] || '')) bad("Ish vaqti noto'g'ri"); store.setting(k, b[k]); }
      after = settingsOf(store.meta()); if (C.toMin(after.work_end) <= C.toMin(after.work_start)) bad("Ish vaqti noto'g'ri");
    } else {
      const T = { rooms: 'tt_rooms', subjects: 'tt_subjects', teachers: 'tt_teachers', groups: 'tt_groups' }[kind];
      before = id ? store.one(`SELECT * FROM ${T} WHERE id=?`, id) : null;
      if (id && !before) throw new Http(404, { error: 'Topilmadi' });
      const cur = before || {};
      if (kind === 'rooms') {
        const r = { name: 'name' in b ? name(b.name, 'Xona') : cur.name || name('', 'Xona'), floor: 'floor' in b ? intOrNull(b.floor) : cur.floor ?? null, capacity: 'capacity' in b ? cap(b.capacity) : cur.capacity ?? null, is_active: 'is_active' in b ? (b.is_active ? 1 : 0) : cur.is_active ?? 1 };
        uniq(T, 'name', r.name, id);
        if (id) store.run('UPDATE tt_rooms SET name=?, floor=?, capacity=?, is_active=? WHERE id=?', r.name, r.floor, r.capacity, r.is_active, id); else id = Number(store.run('INSERT INTO tt_rooms(name, floor, capacity, is_active) VALUES(?,?,?,?)', r.name, r.floor, r.capacity, r.is_active).lastInsertRowid);
      } else if (kind === 'subjects') {
        const r = { name: 'name' in b ? name(b.name, 'Fan') : cur.name || name('', 'Fan'), color: 'color' in b ? (/^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : bad("Rang #RRGGBB ko'rinishida bo'lsin")) : cur.color || '#5272be' };
        uniq(T, 'name', r.name, id);
        if (id) store.run('UPDATE tt_subjects SET name=?, color=? WHERE id=?', r.name, r.color, id); else id = Number(store.run('INSERT INTO tt_subjects(name, color) VALUES(?,?)', r.name, r.color).lastInsertRowid);
      } else if (kind === 'teachers') {
        const r = { full_name: 'full_name' in b ? name(b.full_name, "O'qituvchi") : cur.full_name || name('', "O'qituvchi"), phone: 'phone' in b ? String(b.phone || '').trim() || null : cur.phone ?? null, is_active: 'is_active' in b ? (b.is_active ? 1 : 0) : cur.is_active ?? 1, crm_teacher_id: 'crm_teacher_id' in b ? intOrNull(b.crm_teacher_id) : cur.crm_teacher_id ?? null };
        uniq(T, 'full_name', r.full_name, id);
        if (id) store.run('UPDATE tt_teachers SET full_name=?, phone=?, is_active=?, crm_teacher_id=? WHERE id=?', r.full_name, r.phone, r.is_active, r.crm_teacher_id, id); else id = Number(store.run('INSERT INTO tt_teachers(full_name, phone, is_active, crm_teacher_id) VALUES(?,?,?,?)', r.full_name, r.phone, r.is_active, r.crm_teacher_id).lastInsertRowid);
      } else {
        const r = { code: 'code' in b ? name(b.code, 'Guruh') : cur.code || name('', 'Guruh'), course: 'course' in b ? intOrNull(b.course) : cur.course ?? null, shift: 'shift' in b ? intOrNull(b.shift) : cur.shift ?? null, student_count: 'student_count' in b ? intOrNull(b.student_count) : cur.student_count ?? null };
        uniq(T, 'code', r.code, id);
        if (id) store.run('UPDATE tt_groups SET code=?, course=?, shift=?, student_count=? WHERE id=?', r.code, r.course, r.shift, r.student_count, id); else id = Number(store.run('INSERT INTO tt_groups(code, course, shift, student_count) VALUES(?,?,?,?)', r.code, r.course, r.shift, r.student_count).lastInsertRowid);
      }
      after = store.one(`SELECT * FROM ${T} WHERE id=?`, id);
    }
    store.audit(user, null, 'settings:' + kind + (meth === 'POST' ? ':add' : ''), before, after, null);
    return { ok: true, record: after };
  }

  return { matches, handle, teacherDayStarts, syncFromCrm, resetAll, permsFor, select, stats, conflictList, efficiency, freeRooms, createLesson, patchLesson, archiveLesson, restoreLesson, addOverride, Http };
}

export { makeApi, ROLE_PERMS };
