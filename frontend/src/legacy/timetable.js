// Dars jadvali (TZ bo'yicha yangi modul): kunlik / toq-juft / haftalik ko'rinish, surish, tortish, karta oynasi,
// ziddiyatlar paneli, Ctrl+Z, hisobotlar, Excel, chop etish. Ma'lumot: /api/schedule/all (lib/tt/api.js).
import { esc, toast, modal } from './core.js';

const DS = ['', 'Du', 'Se', 'Chor', 'Pay', 'Ju', 'Sha', 'Ya'];
const DF = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const toMin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : NaN; };
const toHM = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const r5 = m => Math.round(m / 5) * 5;
const wd = d => new Date(d + 'T00:00:00Z').getUTCDay() || 7;
const addD = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const monday = d => addD(d, 1 - wd(d));
const ddmm = d => d.slice(8, 10) + '.' + d.slice(5, 7);
const overlap = (a, b) => toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);
const tashNowMin = () => { const d = new Date(Date.now() + 5 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const PPM = { v: { 15: 1.6, 30: 1.0, 60: 0.7 }, h: { 15: 3.2, 30: 2.0, 60: 1.3 } };
const LANE = { v: 150, h: 58 }, GUT = { v: 74, h: 170 };
const ACTIONS = { create: "Qo'shildi", move: "Ko'chirildi", resize: 'Davomiylik', edit: 'Tahrirlandi', split: 'Kunga ajratildi', archive: "O'chirildi", restore: 'Tiklandi', undo: 'Bekor qilindi (Ctrl+Z)', redo: 'Qayta bajarildi', override: 'Bir martalik almashtirish', override_delete: "Almashtirish o'chirildi" };

let D = null; const M = {};
const st = { view: 'day', date: '', dir: 'v', zoom: 30, q: '', f: { teacher: '', room: '', subject: '', floor: '', shift: '', withLessons: false, onlyConflicts: false }, wk: { kind: 'group', id: '' }, mode: 'time', mPara: 0 };
const undoStack = [], redoStack = [];
let rootEl = null, busy = false, dragging = false;
// Jadval sahifasi hozir ochiqmi (sahifalar bitta umumiy konteynerda chiziladi)
const alive = () => !!rootEl && document.body.contains(rootEl) && /^#\/(timetable|schedule)($|[/?])/.test(location.hash || "#/");

// ---------------------------------------------------------------- ma'lumot
async function call(method, url, body) {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { location.hash = '#/login'; throw new Error('401'); }
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, j };
}
async function reload() {
  const r = await call('GET', '/api/schedule/all'); if (!r.ok) throw new Error(r.j.error || 'Jadval yuklanmadi');
  D = r.j;
  for (const k of ['rooms', 'teachers', 'subjects', 'groups']) M[k] = new Map(D[k].map(x => [x.id, x]));
  M.les = new Map(D.lessons.map(l => [l.id, l]));
  M.err = new Map(); // kun → ziddiyatli dars id'lari
  M.errAll = new Set();
  for (const c of D.conflicts) if (c.level === 'error') { (M.err.get(c.day) || M.err.set(c.day, new Set()).get(c.day)); c.lessons.forEach(i => { M.err.get(c.day).add(i); M.errAll.add(i); }); }
}
const gCode = l => l.groupIds.map(g => M.groups.get(g)?.code || '?').join('-');
const subj = id => M.subjects.get(id)?.name || '?';
const tName = id => M.teachers.get(id)?.full_name || '';
const tShort = id => { const n = tName(id); return n ? n.split(/\s+/).slice(0, 2).join(' ') : ''; };
const rName = id => M.rooms.get(id)?.name || '?';
const lessonLabel = l => `${gCode(l)}-guruh · ${subj(l.subjectId)}${l.subgroup ? ' ' + l.subgroup : ''}`;

function effectiveOn(date) {
  const w = wd(date); const ov = new Map(D.overrides.filter(o => o.date === date).map(o => [o.lesson_id, o]));
  return D.lessons.filter(l => l.days.includes(w) && (!l.validFrom || l.validFrom <= date) && (!l.validTo || l.validTo >= date)).map(l => {
    const o = ov.get(l.id); return o ? { ...l, override: o, cancelled: !!o.is_cancelled, teacherId: o.teacher_id ?? l.teacherId, roomId: o.room_id ?? l.roomId, start: o.start_time || l.start, end: o.end_time || l.end } : l;
  });
}
// Ekrandagi va Excel'dagi tanlov bir xil parametrlar bilan (lib/tt/api.js filterLessons bilan bir xil qoida)
function params() {
  const p = { mode: ['month', 'sem'].includes(st.view) ? 'week' : st.view, q: st.q.trim(), teacher: st.f.teacher, room: st.f.room, subject: st.f.subject, floor: st.f.floor, shift: st.f.shift, onlyConflicts: st.f.onlyConflicts ? '1' : '' };
  if (st.view === 'day') p.date = st.date;
  if (['week', 'month', 'sem'].includes(st.view) && st.wk.id && D.perms.view !== 'own') p[st.wk.kind] = st.wk.id;
  return p;
}
const shiftOf = l => { const s2 = Math.min(...D.periods.filter(p => p.shift === 2).map(p => toMin(p.start_time)), Infinity); return toMin(l.start) >= (s2 === Infinity ? 780 : s2) ? 2 : 1; };
function pass(l, p) {
  const q = (p.q || '').toLowerCase();
  const text = () => [...l.groupIds.map(g => M.groups.get(g)?.code), subj(l.subjectId), tName(l.teacherId)].join(' ').toLowerCase();
  return (!p.teacher || l.teacherId === +p.teacher) && (!p.room || l.roomId === +p.room) && (!p.subject || l.subjectId === +p.subject) && (!p.group || l.groupIds.includes(+p.group))
    && (!p.floor || String(M.rooms.get(l.roomId)?.floor ?? '-') === p.floor) && (!p.shift || shiftOf(l) === +p.shift) && (!p.onlyConflicts || M.errAll.has(l.id)) && (!q || text().includes(q));
}
function viewItems(p = params()) {
  if (st.view === 'day') { const w = wd(st.date); return effectiveOn(st.date).filter(l => pass(l, p)).map(l => ({ ...l, day: w, date: st.date })); }
  if (st.view === 'odd' || st.view === 'even') { const set = st.view === 'odd' ? [1, 3, 5] : [2, 4, 6]; return D.lessons.filter(l => l.days.some(d => set.includes(d)) && pass(l, p)).map(l => ({ ...l, shownDays: l.days.filter(d => set.includes(d)) })); }
  if (st.view === 'month' || st.view === 'sem') { const r = rangeOf(); const out = []; for (let d = r.from; d <= r.to; d = addD(d, 1)) { const w = wd(d); for (const l of effectiveOn(d)) if (pass(l, p)) out.push({ ...l, day: w, date: d }); } return out; }
  return D.lessons.filter(l => pass(l, p)).flatMap(l => l.days.map(d => ({ ...l, day: d })));
}
// Oy: 1-kundan oxirgi kungacha. Semestr: sozlamalardagi muddat, bo'lmasa 1-semestr 1-sentabr–31-dekabr, 2-semestr 1-yanvar–30-iyun
function semOf(d) {
  const S = D.settings; if (S.term_start && S.term_end && d >= S.term_start && d <= S.term_end) return { from: S.term_start, to: S.term_end, name: 'Semestr' };
  const y = +d.slice(0, 4), m = +d.slice(5, 7);
  if (m >= 9) return { from: `${y}-09-01`, to: `${y}-12-31`, name: '1-semestr' };
  if (m >= 7) return { from: `${y}-07-01`, to: `${y}-08-31`, name: 'Yozgi davr' };
  return { from: `${y}-01-01`, to: `${y}-06-30`, name: '2-semestr' };
}
function rangeOf(d = st.date) {
  if (st.view === 'month') { const from = d.slice(0, 8) + '01'; const nx = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 1)).toISOString().slice(0, 10); return { from, to: addD(nx, -1) }; }
  return semOf(d);
}
// F-07 (LC-UP hisobi bilan bir xil): darslar, o'quvchilar, band xonalar, o'rtacha bandlik = dars daqiqalari ÷ (faol xonalar × ish vaqti)
function stats(items) {
  const live = items.filter(l => !l.cancelled); const active = D.rooms.filter(r => r.is_active).length || 1;
  const days = live.some(l => l.shownDays) ? 3 : new Set(live.map(l => l.day ?? 0)).size || 1; const work = Math.max(1, toMin(D.settings.work_end) - toMin(D.settings.work_start));
  const mins = live.reduce((s, l) => s + (toMin(l.end) - toMin(l.start)) * (l.shownDays ? l.shownDays.length : 1), 0);
  return { lessons: live.length, students: live.reduce((s, l) => s + (Number(l.studentCount) || 0), 0), busyRooms: new Set(live.map(l => l.roomId)).size, rooms: active, occupancy: Math.round(mins / (active * work * days) * 100) };
}
// Ziddiyatlar ekranda ko'rsatilmaydi (foydalanuvchi qarori); yangi ziddiyatli dars baribir saqlanmaydi
const SHOW_CONFLICTS = false;
const isConflict = it => SHOW_CONFLICTS && (it.day ? !!M.err.get(it.day)?.has(it.id) : (it.shownDays || it.days).some(d => M.err.get(d)?.has(it.id)));
const overCap = it => { const r = M.rooms.get(it.roomId); return r && r.capacity != null && Number(it.studentCount) > r.capacity ? r.capacity : 0; };

// ---------------------------------------------------------------- dialog yordamchisi (Promise)
function dlg({ title, body, buttons, size = 'sm', onMount }) {
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="modal ${size}"><header><h3>${title}</h3><button class="x" data-v="">&times;</button></header><div class="body">${body}</div><footer>${buttons.map(b => `<button class="btn ${b.cls || ''}" data-v="${esc(b.v)}">${b.t}</button>`).join('')}</footer></div>`;
    const done = v => { ov.remove(); resolve({ v, el: ov }); };
    ov.addEventListener('mousedown', e => { if (e.target === ov) done(''); });
    ov.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = b.dataset.v; if (v) { const r = ov.querySelector('[data-required]'); if (r && !r.value.trim()) { r.focus(); toast("Maydonni to'ldiring", 'err'); return; } } resolve({ v, el: ov, val: ov.querySelector('textarea,input')?.value }); ov.remove(); });
    document.body.appendChild(ov); onMount?.(ov); ov.querySelector('textarea,input')?.focus();
  });
}
const BUSY_T = { 'Z-01': "O'qituvchi band", 'Z-02': 'Xona band', 'Z-03': 'Guruh band' };
const conflictBox = j => { const cs = j.conflicts || []; const kinds = [...new Set(cs.map(c => BUSY_T[c.code]).filter(Boolean))];
  return dlg({ title: kinds.length ? kinds.join(', ') : 'Saqlanmadi', size: '', body: `<p style="margin:0 0 8px"><b>Dars saqlanmadi.</b> Bu vaqtda joy band, jadvalga ustma-ust dars qo'yilmaydi.</p><ul class="jx-clist">${(cs.length ? cs : [{ message: j.error }]).map(c => `<li>${c.code ? `<b>${BUSY_T[c.code] || c.code}:</b> ` : ''}${esc(c.message)}</li>`).join('')}</ul><p class="muted" style="margin:8px 0 0">Boshqa xona yoki vaqtni tanlang.</p>`, buttons: [{ t: 'Tushunarli', v: 'ok', cls: 'primary' }] }); };

// O'zgartiruvchi so'rov: 409 holatlari shu yerda ishlanadi (sabab so'rash, eskirgan ma'lumot, ziddiyat)
async function mutate(method, url, body = {}) {
  let r = await call(method, url, body);
  if (r.status === 409 && r.j.code === 'NEED_REASON') {
    const a = await dlg({ title: 'Ogohlantirish — sabab kerak', body: `<p style="margin:0 0 8px">${esc(r.j.error)}</p>${(r.j.warnings || []).filter(w => !w.needReason).map(w => `<p class="muted" style="margin:0 0 6px">${esc(w.message)}</p>`).join('')}<textarea rows="3" data-required placeholder="Sababini yozing"></textarea>`, buttons: [{ t: 'Bekor qilish', v: '' }, { t: 'Sabab bilan saqlash', v: 'ok', cls: 'primary' }] });
    if (a.v !== 'ok') return null;
    r = await call(method, url, { ...body, reason: a.val });
  }
  if (r.status === 409 && r.j.code === 'STALE') { toast(r.j.error, 'err'); await reload(); draw(); return null; }
  if (r.status === 409) { await conflictBox(r.j); draw(); return null; }
  if (!r.ok) { toast(r.j.error || 'Xatolik', 'err'); draw(); return null; }
  const w = (r.j.warnings || []).filter(x => !x.needReason);
  if (w.length) toast('Saqlandi. ' + w.map(x => x.message).join(' · '));
  return r.j;
}
// ---- Ctrl+Z / Ctrl+Shift+Z: har amal — qadamlar ro'yxati; qadam bajarilmasa to'xtaydi
const ver = id => M.les.get(id)?.version;
const step = {
  patch: (id, changes, action, extra = {}) => () => mutate('PATCH', `/api/lessons/${id}`, { version: ver(id), action, changes, ...extra }),
  archive: (id, action) => () => mutate('DELETE', `/api/lessons/${id}?action=${action}`),
  restore: (id, action) => () => mutate('POST', `/api/lessons/${id}/restore`, { action }),
};
const pick = (l, keys) => Object.fromEntries(keys.map(k => [k, l[k]]));
async function runSteps(steps) { for (const s of steps) { const r = await s(); if (!r) return false; await reload(); } return true; }
async function history(dirUndo) {
  const from = dirUndo ? undoStack : redoStack, to = dirUndo ? redoStack : undoStack;
  const e = from.pop(); if (!e || busy) { if (!e) toast(dirUndo ? 'Bekor qiladigan amal yo\'q' : 'Qayta bajariladigan amal yo\'q'); return; }
  busy = true;
  try { const ok = await runSteps(dirUndo ? e.undo : e.redo); if (ok) { to.push(e); toast((dirUndo ? 'Bekor qilindi: ' : 'Qayta bajarildi: ') + e.label); } else from.push(e); } finally { busy = false; draw(); }
}
const record = e => { undoStack.push(e); if (undoStack.length > 50) undoStack.shift(); redoStack.length = 0; };

// Darsni o'zgartirish (surish, tortish, karta oynasi): «faqat shu kun / barcha kunlar» so'raladi
async function askScope(l, ctxDays) {
  const days = ctxDays.filter(d => l.days.includes(d));
  if (l.days.length < 2 || !days.length) return { scope: 'all' };
  const a = await dlg({ title: "O'zgarish qaysi kunlarga?", body: `<p style="margin:0">${esc(lessonLabel(l))} — ${l.days.map(d => DS[d]).join(', ')} kunlari o'tiladi.</p>`, buttons: [{ t: 'Bekor qilish', v: '' }, ...days.map(d => ({ t: `Faqat ${DF[d]}`, v: 'd' + d })), { t: `Barcha kunlar (${l.days.map(d => DS[d]).join(', ')})`, v: 'all', cls: 'primary' }] });
  if (!a.v) return null;
  return a.v === 'all' ? { scope: 'all' } : { scope: 'day', day: Number(a.v.slice(1)) };
}
async function applyChange(l, changes, action, ctxDays, scopeForced) {
  const sc = scopeForced || await askScope(l, ctxDays); if (!sc) { draw(); return false; }
  const before = pick(l, Object.keys(changes).filter(k => k !== 'days' || sc.scope === 'all'));
  busy = true;
  try {
    const r = await mutate('PATCH', `/api/lessons/${l.id}`, { version: l.version, action, changes, scope: sc.scope, day: sc.day });
    if (!r) return false;
    if (r.created) record({ label: lessonLabel(l), undo: [step.archive(r.created.id, 'undo'), step.patch(l.id, { days: l.days }, 'undo')], redo: [step.patch(l.id, { days: r.lesson.days }, 'redo'), step.restore(r.created.id, 'redo')] });
    else record({ label: lessonLabel(l), undo: [step.patch(l.id, before, 'undo')], redo: [step.patch(l.id, pick(r.lesson, Object.keys(before)), 'redo')] });
    await reload(); return true;
  } finally { busy = false; draw(); }
}

// ---------------------------------------------------------------- yangi dizayn: yordamchilar
const OY = ['', 'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const longDate = d => `${+d.slice(8, 10)}-${OY[+d.slice(5, 7)]}`;
const IC = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  dl: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  sl: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  warn: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  door: '<path d="M11 20H2"/><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z"/><path d="M11 4H8a2 2 0 0 0-2 2v14"/><path d="M14 12h.01"/><path d="M22 20h-3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  l: '<path d="m15 18-6-6 6-6"/>', r: '<path d="m9 18 6-6-6-6"/>',
};
const ic = n => `<svg class="jx-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const narrow = () => window.innerWidth < 700;
const PER = () => [...D.periods].sort((a, b) => toMin(a.start_time) - toMin(b.start_time));
// Dars qaysi paraga tushadi: eng ko'p ustma-ust tushgani, bo'lmasa boshlanishi eng yaqini
function paraOf(l) {
  const s = toMin(l.start), e = toMin(l.end); let best = null, bv = -Infinity;
  for (const p of PER()) { const a = toMin(p.start_time), b = toMin(p.end_time); const o = Math.min(e, b) - Math.max(s, a); const v = o > 0 ? o : -Math.abs(s - a) - 1; if (v > bv) { bv = v; best = p; } }
  return best || { number: 0, start_time: l.start, end_time: l.end };
}
// Para vaqtidan farq qilsa — kartada ko'k rangda ko'rsatiladi
const offTime = (l, p) => l.start !== p.start_time ? l.start : l.end !== p.end_time ? '~' + l.end : '';
function curPara(date = st.date) {
  if (date !== D.today) return null; const n = tashNowMin();
  return PER().find(p => toMin(p.start_time) <= n && n <= toMin(p.end_time)) || null;
}
const nextPara = () => { const n = tashNowMin(); return curPara(D.today) || PER().find(p => toMin(p.start_time) > n) || PER()[0]; };
const TYPE_TXT = { teacher: "o'qituvchi", room: 'xona', group: 'guruh' };
// Ziddiyatlar «bir sabab — bitta karta»: bir o'qituvchi/xona/guruh, bir kun, bir-biriga ulangan darslar
function clusters(pred = () => true) {
  const out = new Map();
  for (const c of D.conflicts) {
    if (c.level !== 'error' || !pred(c)) continue;
    const a = M.les.get(c.lessons[0]), b = M.les.get(c.lessons[1]); if (!a || !b) continue;
    const ent = c.type === 'teacher' ? a.teacherId : c.type === 'room' ? a.roomId : a.groupIds.find(g => b.groupIds.includes(g));
    const k = `${c.type}|${ent}|${c.day}`;
    let g = out.get(k); if (!g) out.set(k, g = { type: c.type, ent, day: c.day, sets: [] });
    const hit = g.sets.filter(s => s.has(a.id) || s.has(b.id));
    const ns = new Set([a.id, b.id, ...hit.flatMap(s => [...s])]);
    g.sets = g.sets.filter(s => !hit.includes(s)); g.sets.push(ns);
  }
  const res = [];
  for (const g of out.values()) for (const s of g.sets) {
    const ls = [...s].map(id => M.les.get(id)).sort((x, y) => toMin(x.start) - toMin(y.start) || x.id - y.id);
    const who = g.type === 'teacher' ? tName(g.ent) || "O'qituvchi" : g.type === 'room' ? rName(g.ent) : (M.groups.get(g.ent)?.code || '?') + '-guruh';
    res.push({ type: g.type, ent: g.ent, day: g.day, lessons: ls, who, para: paraOf(ls[0]) });
  }
  return res.sort((x, y) => x.day - y.day || toMin(x.lessons[0].start) - toMin(y.lessons[0].start));
}
const joinUz = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' va ' + a[a.length - 1] : a[0] || '';
const tipOf = it => [lessonLabel(it), tName(it.teacherId) || "O'qituvchi biriktirilmagan", `${it.start}–${it.end}`, rName(it.roomId), `${it.studentCount ?? '?'} o'quvchi`, it.status === 'tekshirilsin' ? 'Holat: tekshirilsin (importdagi kesishuv)' : '', it.override ? `Bir martalik: ${it.override.reason || ''}` : ''].filter(Boolean).join('\n');

// Oddiy yon panel (o'ngdan chiqadi). Qaytaradi: { el, close } — modal() bilan bir xil
function drawer({ title, sub = '', body, foot = '' }) {
  const ov = document.createElement('div'); ov.className = 'overlay jx-dov';
  ov.innerHTML = `<aside class="jx-drawer" role="dialog" aria-label="${esc(title)}"><header><div><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</div><button class="x" data-close aria-label="Yopish">&times;</button></header><div class="jx-dbody">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</aside>`;
  const onEsc = e => { if (e.key === 'Escape' && document.querySelectorAll('.overlay').length && document.querySelector('.overlay:last-of-type') === ov) close(); };
  const close = () => { ov.remove(); document.removeEventListener('keydown', onEsc); };
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  ov.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  document.addEventListener('keydown', onEsc);
  document.body.appendChild(ov);
  return { el: ov, close };
}

// ---------------------------------------------------------------- chizish
function draw() {
  if (!alive()) return;
  const P = D.perms; const today = D.today; if (!st.date) st.date = today;
  if (P.view === 'own') { st.wk.kind = 'teacher'; st.mode = 'time'; if (st.view === 'day' || st.view === 'week') return ownDraw(); }
  const roomsSorted = [...D.rooms].sort((a, b) => (a.floor ?? 99) - (b.floor ?? 99) || a.name.localeCompare(b.name, 'uz', { numeric: true }));
  const wkList = st.wk.kind === 'group' ? D.groups.map(g => [g.id, g.code + '-guruh']) : st.wk.kind === 'teacher' ? D.teachers.map(t => [t.id, t.full_name]) : roomsSorted.map(r => [r.id, r.name]);
  if (['week', 'month', 'sem'].includes(st.view) && (!st.wk.id || !wkList.some(([v]) => String(v) === String(st.wk.id)))) st.wk.id = wkList[0] ? String(wkList[0][0]) : '';
  const p = params(); const items = viewItems(p); const s = stats(items);
  const wk = monday(st.date), w = wd(st.date);
  const fsel = (key, list, label) => `<select data-f="${key}" class="${st.f[key] ? 'on' : ''}" aria-label="${label}"><option value="">${label}</option>${list.map(([v, t]) => `<option value="${v}" ${String(st.f[key]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const floors = [...new Set(D.rooms.map(r => r.floor ?? '-'))].sort();
  const errCount = D.conflicts.filter(c => c.level === 'error').length;
  const wkName = wkList.find(([v]) => String(v) === String(st.wk.id))?.[1] || '';
  const ids = new Set(items.map(i => i.id));
  const set = st.view === 'odd' ? [1, 3, 5] : st.view === 'even' ? [2, 4, 6] : null;
  const pred = st.view === 'day' ? c => c.day === w : ['week', 'month', 'sem'].includes(st.view) ? c => c.lessons.some(i => ids.has(i)) : c => set.includes(c.day);
  const cl = clusters(pred);
  const capN = st.view === 'day' ? items.filter(i => !i.cancelled && overCap(i)).length : new Set(D.conflicts.filter(c => c.code === 'Z-04' && pred(c) && (!(['week', 'month', 'sem'].includes(st.view)) || ids.has(c.lessons[0]))).map(c => c.lessons[0] + ':' + c.day)).size;

  // sarlavha
  let title = 'Dars jadvali', sub;
  const ends = addD(wk, 5);
  if (st.view === 'day') sub = `${DF[w]}, ${longDate(st.date)}: ${s.lessons} ta dars, ${s.students} o'quvchi, ${s.rooms} xonadan ${s.busyRooms} tasi band`;
  else if (st.view === 'week') { title = `${esc(wkName)}, haftalik jadval`; const g = st.wk.kind === 'group' ? M.groups.get(+st.wk.id) : null; sub = `${wk.slice(5, 7) === ends.slice(5, 7) ? +wk.slice(8, 10) : longDate(wk)}–${longDate(ends)}, ${s.lessons} ta dars${g?.student_count != null ? `, ${g.student_count} o'quvchi` : ''}`; }
  else if (st.view === 'month' || st.view === 'sem') { const r = rangeOf(); const nd = new Set(items.map(i => i.date)).size;
    const who = P.view === 'own' ? 'Mening jadvalim' : esc(wkName);
    title = st.view === 'month' ? `${who}, ${OY[+st.date.slice(5, 7)]} ${st.date.slice(0, 4)} — oylik jadval` : `${who}, ${r.name.toLowerCase()} jadvali`;
    sub = `${ddmm(r.from)}.${r.from.slice(0, 4)} – ${ddmm(r.to)}.${r.to.slice(0, 4)}: ${s.lessons} ta dars, ${nd} o'quv kuni${st.view === 'sem' ? `, ${Math.ceil((Date.parse(r.to) - Date.parse(monday(r.from))) / 6048e5)} hafta` : ''}`; }
  else sub = `${st.view === 'odd' ? 'Toq kunlar (Du, Chor, Ju)' : 'Juft kunlar (Se, Pay, Sha)'}: ${s.lessons} ta dars, ${s.busyRooms} xona band`;

  // ziddiyat banneri
  let banner = '';
  if (SHOW_CONFLICTS && (cl.length || capN)) {
    const n = { teacher: 0, group: 0, room: 0 }; cl.forEach(c => n[c.type]++);
    const who = joinUz([n.teacher && `${n.teacher} o'qituvchi`, n.group && `${n.group} guruh`, n.room && `${n.room} xona`].filter(Boolean));
    const where = st.view === 'day' ? (st.date === today ? 'Bugun' : `${DF[w]} kuni`) : st.view === 'week' ? 'Bu haftada' : st.view === 'month' ? 'Bu oyda' : st.view === 'sem' ? 'Semestrda' : st.view === 'odd' ? 'Toq kunlarda' : 'Juft kunlarda';
    const one = st.view === 'week' && cl.length === 1 ? cl[0] : null;
    const head = one ? `${DF[one.day]} ${one.para.number}-parada ${one.lessons.length} ta dars ustma-ust` : cl.length ? `${where} ${cl.length} ta ziddiyat bor` : `${where} ${capN} ta darsda sig'im yetmaydi`;
    const txt = one ? `${esc(one.who)} bir vaqtda ${one.lessons.length} ta darsga qo'yilgan: ${one.lessons.map(l => `${esc(gCode(l))} (${l.start})`).join(', ')}.` : (cl.length ? `${who} bir vaqtda bir nechta darsga qo'yilgan.` : 'Guruhdagi o\'quvchilar xonaga sig\'maydi.') + (cl.length && capN ? ` Yana ${capN} ta darsda xona sig'imi yetmaydi.` : '');
    banner = `<div class="jx-banner ${cl.length ? '' : 'warn'}" role="status">${ic('warn')}<div><b>${head}</b><small>${txt}</small></div>${one && P.edit ? `<button class="btn" data-bfix="${one.lessons[one.lessons.length - 1].id}" data-bday="${one.day}">${ic('arrow')} Ko'chirish</button>` : `<button class="btn" data-panel="conflicts">${ic('arrow')} Ko'rib chiqish</button>`}</div>`;
  }

  const acts = `<div class="jx-acts">
      ${P.edit ? `<button class="jx-ibtn" data-undo title="Bekor qilish (Ctrl+Z)" aria-label="Bekor qilish" ${undoStack.length ? '' : 'disabled'}>${ic('undo')}</button><button class="jx-ibtn" data-redo title="Qayta bajarish (Ctrl+Shift+Z)" aria-label="Qayta bajarish" ${redoStack.length ? '' : 'disabled'}>${ic('redo')}</button>` : ''}
      ${P.export ? `<button class="btn" data-export>${ic('dl')} Eksport</button>` : ''}
      ${P.settings ? `<button class="btn" data-panel="settings">${ic('sl')} Sozlamalar</button>` : ''}
      <div class="jx-more"><button class="jx-ibtn" data-more title="Boshqa amallar" aria-label="Boshqa amallar">${ic('more')}</button><div class="jx-menu" hidden>
        ${SHOW_CONFLICTS ? `<button data-panel="conflicts">Ziddiyatlar <b>${errCount}</b></button>` : ''}${P.view === 'all' ? '<button data-panel="reports">Hisobotlar</button>' : ''}${P.history ? '<button data-panel="history">O\'zgarishlar tarixi</button>' : ''}<button data-print>Chop etish</button></div></div>
      ${P.edit ? `<button class="btn primary" data-add>${ic('plus')} Dars qo'shish</button>` : ''}
    </div>`;
  const tabs = `<div class="jx-tabs">${[['day', 'Kunlik'], ['week', 'Haftalik'], ['month', 'Oylik'], ['sem', 'Semestr']].map(([v, t]) => `<button data-view="${v}" class="${st.view === v ? 'active' : ''}">${t}</button>`).join('')}</div>`;
  const showSun = D.lessons.some(l => l.days.includes(7));
  const dayNav = `<div class="jx-dnav"><button class="jx-nav" data-wk="-7" title="Oldingi hafta" aria-label="Oldingi hafta">${ic('l')}</button>${[1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || showSun || w === 7).map(d => { const dt = addD(wk, d - 1); return `<button class="jx-dd ${dt === st.date ? 'active' : ''} ${dt === today ? 'today' : ''}" data-date="${dt}">${DS[d]} <b>${+dt.slice(8, 10)}</b></button>`; }).join('')}<button class="jx-nav" data-wk="7" title="Keyingi hafta" aria-label="Keyingi hafta">${ic('r')}</button>${monday(today) !== wk ? `<button class="btn sm" data-date="${today}">Bugun</button>` : ''}</div>`;

  // mobil: kunlik ro'yxat (para bo'yicha)
  if (narrow() && st.view === 'day' && st.mode === 'para') {
    rootEl.innerHTML = `<div class="jx-top"><div><h2>${title}</h2><div class="jx-subt">${sub}</div></div></div>
      <div class="jx-mtabs">${tabs}</div>
      <div class="jx-mdays">${[1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || showSun || w === 7).map(d => { const dt = addD(wk, d - 1); return `<button class="${dt === st.date ? 'active' : ''} ${dt === today ? 'today' : ''}" data-date="${dt}">${DS[d]}<b>${+dt.slice(8, 10)}</b></button>`; }).join('')}</div>
      ${SHOW_CONFLICTS && (cl.length || capN) ? `<div class="jx-banner ${cl.length ? '' : 'warn'} sm">${ic('warn')}<div><b>${cl.length ? `${st.date === today ? 'Bugun' : DF[w]} ${cl.length} ta ziddiyat` : `${capN} ta darsda sig'im yetmaydi`}</b></div><button class="btn sm" data-panel="conflicts">Ko'rish</button></div>` : ''}
      ${mobileHTML(items)}
      ${P.edit ? `<button class="btn primary jx-fab" data-add>${ic('plus')} Dars qo'shish</button>` : ''}`;
    return bind(items);
  }

  const gw = st.view === 'week' && st.wk.kind === 'group' && !!st.wk.id;
  const timeTools = st.mode === 'time' && st.view !== 'month' && st.view !== 'sem' && !gw ? `<div class="jx-tabs box sm">${[['v', 'Vertikal'], ['h', 'Gorizontal']].map(([v, t]) => `<button data-dir="${v}" class="${st.dir === v ? 'active' : ''}">${t}</button>`).join('')}</div><div class="jx-tabs box sm">${[[15, '15 daq'], [30, '30 daq'], [60, '1 soat']].map(([v, t]) => `<button data-zoom="${v}" class="${st.zoom === v ? 'active' : ''}">${t}</button>`).join('')}</div>` : '';
  const anyF = st.q || Object.values(st.f).some(Boolean);
  rootEl.innerHTML = `<div class="jx-top"><div><h2>${title}</h2><div class="jx-subt">${sub}</div></div><span class="sp"></span>${acts}</div>
    ${banner}
    <div class="jx-fcard">
      <div class="jx-r">${tabs}<span class="sp"></span>
        ${st.view === 'day' ? dayNav : ''}
        ${st.view === 'week' && st.wk.kind === 'group' && st.wk.id ? `<div class="jx-dnav"><button class="jx-nav" data-wk="-7" aria-label="Oldingi hafta">${ic('l')}</button><span class="jx-mlabel">${ddmm(wk)} – ${ddmm(addD(wk, 5))}</span><button class="jx-nav" data-wk="7" aria-label="Keyingi hafta">${ic('r')}</button>${monday(today) !== wk ? `<button class="btn sm" data-date="${today}">Bu hafta</button>` : ''}</div>` : ''}
        ${st.view === 'month' || st.view === 'sem' ? `<div class="jx-dnav"><button class="jx-nav" data-mnav="-1" aria-label="Oldingi">${ic('l')}</button><span class="jx-mlabel">${st.view === 'month' ? `${OY[+st.date.slice(5, 7)]} ${st.date.slice(0, 4)}` : `${rangeOf().name}, ${rangeOf().from.slice(0, 4)}`}</span><button class="jx-nav" data-mnav="1" aria-label="Keyingi">${ic('r')}</button></div>` : ''}
        ${['week', 'month', 'sem'].includes(st.view) && P.view !== 'own' ? `<div class="jx-tabs box">${[['group', 'Guruh'], ['teacher', "O'qituvchi"], ['room', 'Xona']].map(([v, t]) => `<button data-wkind="${v}" class="${st.wk.kind === v ? 'active' : ''}">${t}</button>`).join('')}</div><select data-wid aria-label="Tanlang">${wkList.map(([v, t]) => `<option value="${v}" ${String(v) === String(st.wk.id) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="jx-r" ${P.view === 'own' ? 'hidden' : ''}>
        <label class="jx-search">${ic('search')}<input type="search" data-q placeholder="Guruh, fan, o'qituvchi" value="${esc(st.q)}" aria-label="Qidirish"></label>
        ${P.view === 'all' && !(['week', 'month', 'sem'].includes(st.view) && st.wk.kind === 'teacher') ? fsel('teacher', D.teachers.map(t => [t.id, t.full_name]), "O'qituvchi") : ''}
        ${['week', 'month', 'sem'].includes(st.view) && st.wk.kind === 'room' ? '' : fsel('room', roomsSorted.map(r => [r.id, r.name]), 'Xona')}
        ${fsel('subject', D.subjects.map(x => [x.id, x.name]), 'Fan')}
        ${['week', 'month', 'sem'].includes(st.view) ? '' : fsel('floor', floors.map(f => [f, f === '-' ? 'Zallar' : f + '-qavat']), 'Qavat')}
        ${fsel('shift', [[1, '1-smena'], [2, '2-smena']], 'Smena')}
        ${st.f.onlyConflicts ? `<button class="jx-tg" data-untg="onlyConflicts">Faqat ziddiyatlar ✕</button>` : ''}
        ${st.mode === 'time' && !(['week', 'month', 'sem'].includes(st.view)) ? `<label class="jx-chk"><input type="checkbox" data-fc="withLessons" ${st.f.withLessons ? 'checked' : ''}> Darsi bor xonalar</label>` : ''}
        ${anyF ? '<button class="btn sm" data-clear>Tozalash</button>' : ''}
        <span class="sp"></span>${timeTools}
      </div>
    </div>
    ${P.view === 'own' ? `<p class="muted" style="margin:0 2px 8px">Faqat sizning darslaringiz ko'rsatilmoqda.${D.own && !D.own.length ? " Jadvalda sizning ismingiz topilmadi — administrator o'qituvchini bog'lashi kerak." : ''}</p>` : ''}
    <div class="jx-grid-wrap">${gw ? groupWeekHTML() : st.view === 'month' || st.view === 'sem' ? calHTML(items) : st.mode === 'para' ? (st.view === 'week' ? weekGridHTML(items) : paraGridHTML(items)) : gridHTML(items)}</div>
    ${gw ? '' : st.view === 'month' || st.view === 'sem' ? calFootHTML(items) : st.mode === 'para' ? footHTML(items) : `<div class="jx-foot"><span><b>${s.lessons}</b> dars</span><span><b>${s.students}</b> o'quvchi</span><span><b>${s.busyRooms}</b>/${s.rooms} xona band</span><span>O'rtacha bandlik <b>${s.occupancy}%</b></span>${P.edit ? '<span class="muted">Tahrirlash — darsni 2 marta bosing · surish va chetidan tortish mumkin · bo\'sh joyni 2 marta bosib dars qo\'shing</span>' : ''}</div>`}`;
  bind(items);
  if (gw) bindGW();
}

// ---------------------------------------------------------------- guruhning haftalik jadvali (kartalar)
// Kunlar — ustunlar, har kunda shu guruhning darslari para tartibida; sanaga bog'liq o'zgarishlar (bekor, xona/vaqt) hisobga olinadi
const gwDays = () => { const wk = monday(st.date); const sun = D.lessons.some(l => l.days.includes(7)); return [1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || sun).map(d => ({ d, dt: addD(wk, d - 1) })); };
const gwItems = dt => { const gid = +st.wk.id; return effectiveOn(dt).filter(l => l.groupIds.includes(gid) && pass(l, { ...params(), group: '' })).map(l => ({ ...l, day: wd(dt), date: dt })).sort((a, b) => toMin(a.start) - toMin(b.start)); };
function groupWeekHTML() {
  const g = M.groups.get(+st.wk.id); const days = gwDays(); const wk = monday(st.date); const nowM = tashNowMin(); const ed = D.perms.edit;
  const per = days.map(x => ({ ...x, items: gwItems(x.dt) }));
  const live = per.flatMap(x => x.items.filter(i => !i.cancelled)); const mins = live.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0);
  const subjN = new Set(live.map(i => i.subjectId)).size;
  // qatorlar — paralar: bir xil paradagi darslar hamma kunlarda bitta qatorda turadi
  const paras = [...new Set(per.flatMap(x => x.items.map(it => paraOf(it).number)))].sort((a, b) => a - b); if (!paras.length) paras.push(0);
  const cell = (it, dt) => {
    const p = paraOf(it); const done = !it.cancelled && (dt < D.today || (dt === D.today && nowM > toMin(it.end))); const now = !it.cancelled && dt === D.today && nowM >= toMin(it.start) && nowM <= toMin(it.end);
    const col = M.subjects.get(it.subjectId)?.color || '#5272be';
    const other = it.groupIds.length > 1 ? `<span class="gw-join" title="Qo'shma dars">+ ${esc(it.groupIds.filter(x => x !== +st.wk.id).map(x => M.groups.get(x)?.code || '?').join(', '))}</span>` : '';
    return `<div class="gw-les ${it.cancelled ? 'cancel' : ''} ${done ? 'done' : ''} ${now ? 'now' : ''}" style="--c:${col}" data-id="${it.id}" data-date="${dt}" title="${esc(tipOf(it))}">
      <div class="gw-lh"><span class="gw-p">${p.number || '•'}</span><b>${esc(subj(it.subjectId))}${it.subgroup ? ' · ' + esc(it.subgroup) : ''}</b>${done ? '<span class="gw-ok" aria-label="O\'tildi">✓</span>' : now ? '<span class="gw-now">Hozir</span>' : it.cancelled ? '<span class="gw-x">Bekor</span>' : ''}</div>
      <div class="gw-lm">${it.start}–${it.end}<i>|</i>${esc(rName(it.roomId))}</div>
      <div class="gw-lt">${esc(tShort(it.teacherId) || "o'qituvchi yo'q")}${other}</div></div>`;
  };
  return `<section class="gw">
    <header class="gw-top"><div class="gw-title"><span>${esc(g?.code || '')}-guruh</span> <b>DARS JADVALI</b></div><div class="gw-range">${longDate(wk)}${wk.slice(0, 4) !== addD(wk, days.length - 1).slice(0, 4) ? ' ' + wk.slice(0, 4) : ''} – ${longDate(addD(wk, days.length - 1))} ${addD(wk, days.length - 1).slice(0, 4)}</div></header>
    <div class="gw-body">
      <aside class="gw-side"><b>${esc(g?.code || '')}</b><span>guruh</span><div class="gw-sst"><div><b>${live.length}</b>dars</div><div><b>${Math.round(mins / 6) / 10}</b>soat</div><div><b>${subjN}</b>fan</div>${g?.student_count != null ? `<div><b>${g.student_count}</b>o'quvchi</div>` : ''}</div></aside>
      <div class="gw-days" style="--n:${days.length};--r:${paras.length}">${per.map((x, ci) => { const col = `grid-column:${ci + 1}`; const cls = `${x.dt === D.today ? 'cur' : ''} ${x.dt < D.today ? 'past' : ''}`;
        return `<div class="gw-dh ${cls}" style="${col};grid-row:1"><button data-goday="${x.dt}" title="Shu kunni ochish">${DF[x.d]}</button><small>${longDate(x.dt)}</small></div>`
          + paras.map((n, ri) => { const ls = x.items.filter(it => paraOf(it).number === n); return `<div class="gw-cell ${cls} ${ls.length ? '' : 'none'}" style="${col};grid-row:${ri + 2}">${ls.map(it => cell(it, x.dt)).join('')}</div>`; }).join('')
          + (x.items.length ? '' : `<div class="gw-cell ${cls} gw-mempty">Dars yo'q</div>`)
          + `<div class="gw-cell gw-cadd ${cls}" style="${col};grid-row:${paras.length + 2}">${ed ? `<button class="gw-add" data-gwadd="${x.d}" title="Shu kunga dars qo'shish">+ Dars</button>` : ''}</div>`; }).join('')}</div>
    </div>
    <footer class="gw-foot"><span><i class="gw-ok">✓</i> o'tilgan dars</span><span><i class="gw-p">1</i> para raqami</span><span>Kun nomini bossangiz, o'sha kun ochiladi${ed ? " · darsni 2 marta bosib tahrirlang" : ''}</span></footer>
  </section>`;
}
function bindGW() {
  const R = rootEl; fitHeight();
  R.querySelectorAll('.gw [data-goday]').forEach(b => b.onclick = () => { st.date = b.dataset.goday; st.view = 'day'; draw(); });
  R.querySelectorAll('.gw-les').forEach(c => c.addEventListener('dblclick', () => { const it = gwItems(c.dataset.date).find(x => x.id === +c.dataset.id); if (it) lessonModal(M.les.get(it.id), null, it); }));
  R.querySelectorAll('[data-gwadd]').forEach(b => b.onclick = () => newLesson({ days: [+b.dataset.gwadd], groupIds: [+st.wk.id] }));
}

// ---------------------------------------------------------------- o'qituvchi ko'rinishi
// O'qituvchi faqat o'z darslarini ko'radi: kun va hafta — vaqt tartibidagi ro'yxat (telefonda ham qulay)
function ownCard(it, date) {
  const p = paraOf(it); const now = date === D.today ? tashNowMin() : null; const a = toMin(it.start), b = toMin(it.end);
  const state = it.cancelled ? 'cancel' : date < D.today || (now != null && now > b) ? 'past' : now != null && now >= a ? 'now' : '';
  const badge = { cancel: 'Bekor qilindi', past: "O'tdi", now: 'Hozir' }[state];
  const base = M.les.get(it.id) || it; const o = it.override; const notes = [];
  if (o && !it.cancelled) {
    if (o.room_id && o.room_id !== base.roomId) notes.push(`Xona o'zgardi: ${esc(rName(base.roomId))} → ${esc(rName(o.room_id))}`);
    if ((o.start_time && o.start_time !== base.start) || (o.end_time && o.end_time !== base.end)) notes.push(`Vaqt o'zgardi: ${base.start}–${base.end} → ${it.start}–${it.end}`);
    if (o.teacher_id && o.teacher_id !== base.teacherId) notes.push(D.own?.includes(o.teacher_id) ? `O'rinbosar sifatida (asosiy: ${esc(tShort(base.teacherId) || '—')})` : `Darsni ${esc(tShort(o.teacher_id))} o'tadi`);
  }
  if (o?.note) notes.push(esc(o.note));
  return `<article class="jx-oc ${state}" data-id="${it.id}" data-day="${it.day}" data-date="${date}">
    <div class="jx-oct"><b>${it.start}</b><span>${it.end}</span>${p.number ? `<em>${p.number}-para</em>` : ''}</div>
    <div class="jx-ocb"><div class="jx-ocs"><b>${esc(subj(it.subjectId))}${it.subgroup ? ' · ' + esc(it.subgroup) : ''}</b>${badge ? `<span class="jx-ocbad">${badge}</span>` : ''}</div>
      <div class="jx-ocm"><span>${ic('users')} ${esc(gCode(it))}-guruh · ${Number(it.studentCount) || 0} o'quvchi</span><span>${ic('door')} ${esc(rName(it.roomId))}</span></div>
      ${notes.length ? `<div class="jx-ocn">${notes.join('<br>')}</div>` : ''}</div></article>`;
}
const ownDay = date => effectiveOn(date).filter(l => !st.q || pass(l, { q: st.q })).map(l => ({ ...l, day: wd(date), date })).sort((a, b) => toMin(a.start) - toMin(b.start));
const hm = min => `${Math.floor(min / 60)} soat${min % 60 ? ' ' + (min % 60) + ' daq' : ''}`;
function ownDraw() {
  const P = D.perms; const today = D.today; const wk = monday(st.date); const w = wd(st.date);
  const showSun = D.lessons.some(l => l.days.includes(7));
  const days = [1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || showSun);
  const tabs = `<div class="jx-tabs">${[['day', 'Kunlik'], ['week', 'Haftalik'], ['month', 'Oylik'], ['sem', 'Semestr']].map(([v, t]) => `<button data-view="${v}" class="${st.view === v ? 'active' : ''}">${t}</button>`).join('')}</div>`;
  const acts = `<div class="jx-acts">${P.export ? `<button class="btn" data-export>${ic('dl')} Eksport</button>` : ''}<button class="btn" data-print>Chop etish</button></div>`;
  const live = l => l.filter(i => !i.cancelled);
  let title, sub, nav, body;
  if (st.view === 'day') {
    const items = ownDay(st.date); const L = live(items);
    title = st.date === today ? 'Bugungi darslarim' : `${DF[w]} darslarim`;
    sub = `${DF[w]}, ${longDate(st.date)}: ${L.length ? `${L.length} ta dars, ${L[0].start}–${L[L.length - 1].end}` : "dars yo'q"}`;
    if (st.date === today && L.length) { const n = tashNowMin(); const cur = L.find(i => toMin(i.start) <= n && n <= toMin(i.end)); const nx = L.find(i => toMin(i.start) > n);
      sub += cur ? ` · hozir: ${esc(subj(cur.subjectId))}, ${esc(rName(cur.roomId))}` : nx ? ` · keyingisi ${nx.start} da, ${esc(rName(nx.roomId))}` : ' · bugungi darslar tugadi'; }
    nav = `<div class="jx-dnav"><button class="jx-nav" data-wk="-7" aria-label="Oldingi hafta">${ic('l')}</button>${days.map(d => { const dt = addD(wk, d - 1); const n = live(ownDay(dt)).length; return `<button class="jx-dd ${dt === st.date ? 'active' : ''} ${dt === today ? 'today' : ''}" data-date="${dt}">${DS[d]} <b>${+dt.slice(8, 10)}</b>${n ? `<i class="jx-ddn">${n}</i>` : ''}</button>`; }).join('')}<button class="jx-nav" data-wk="7" aria-label="Keyingi hafta">${ic('r')}</button>${st.date !== today ? `<button class="btn sm" data-date="${today}">Bugun</button>` : ''}</div>`;
    body = items.length ? `<div class="jx-olist">${items.map(it => ownCard(it, st.date)).join('')}</div>` : `<div class="card jx-oempty">${ic('clock')}<b>${st.date === today ? "Bugun darsingiz yo'q" : "Bu kuni darsingiz yo'q"}</b><small>Boshqa kunni tanlang yoki haftalik jadvalni oching</small></div>`;
  } else {
    const per = days.map(d => { const dt = addD(wk, d - 1); return { d, dt, items: ownDay(dt) }; });
    const all = per.flatMap(x => live(x.items)); const mins = all.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0);
    const ends = addD(wk, 5);
    title = 'Haftalik darslarim';
    sub = `${wk.slice(5, 7) === ends.slice(5, 7) ? +wk.slice(8, 10) : longDate(wk)}–${longDate(ends)}: ${all.length} ta dars${all.length ? ', ' + hm(mins) : ''}`;
    nav = `<div class="jx-dnav"><button class="jx-nav" data-wk="-7" aria-label="Oldingi hafta">${ic('l')}</button><span class="jx-mlabel">${ddmm(wk)} – ${ddmm(ends)}</span><button class="jx-nav" data-wk="7" aria-label="Keyingi hafta">${ic('r')}</button>${monday(today) !== wk ? `<button class="btn sm" data-date="${today}">Bu hafta</button>` : ''}</div>`;
    body = `<div class="jx-oweek">${per.map(x => `<section class="jx-oday ${x.dt === today ? 'cur' : ''} ${x.dt < today ? 'past' : ''}"><header><button data-goday="${x.dt}" title="Shu kunni ochish"><b>${DF[x.d]}</b><span>${longDate(x.dt)}</span></button><small>${live(x.items).length ? live(x.items).length + ' ta dars' : "dars yo'q"}</small></header>${x.items.map(it => ownCard(it, x.dt)).join('')}</section>`).join('')}</div>`;
  }
  rootEl.innerHTML = `<div class="jx-top"><div><h2>${title}</h2><div class="jx-subt">${sub}</div></div><span class="sp"></span>${acts}</div>
    <div class="jx-fcard jx-ofcard"><div class="jx-r">${tabs}<span class="sp"></span>${nav}</div>
      <div class="jx-r"><label class="jx-search">${ic('search')}<input type="search" data-q placeholder="Guruh yoki fan bo'yicha qidirish" value="${esc(st.q)}" aria-label="Qidirish"></label></div></div>
    ${D.own && !D.own.length ? `<div class="jx-banner warn" role="status">${ic('warn')}<div><b>Jadvalda sizning ismingiz topilmadi</b><small>O'quv bo'limi yoki administrator jadvaldagi o'qituvchini sizning hisobingizga bog'lashi kerak.</small></div></div>` : ''}
    ${body}`;
  bind([]);
  rootEl.querySelectorAll('[data-goday]').forEach(b => b.onclick = () => { st.date = b.dataset.goday; st.view = 'day'; draw(); });

}

// Xonalar × paralar (kunlik, toq/juft)
function paraGridHTML(items) {
  const pers = PER(); const tracks = tracksOf(items); const cur = st.view === 'day' ? curPara() : null;
  if (!tracks.length) return `<div class="card muted" style="text-align:center;padding:40px">Tanlangan filtr bo'yicha xona yoki dars yo'q</div>`;
  const ed = D.perms.edit ? 'ed' : '';
  let lastF; const rows = [];
  for (const t of tracks) {
    const r = M.rooms.get(t.key); const f = r?.floor ?? null;
    if (f !== lastF) { lastF = f; rows.push(`<tr class="jx-fl"><td colspan="${pers.length + 1}">${f == null ? 'Zallar' : f + '-qavat'}</td></tr>`); }
    const byP = new Map(); for (const it of t.items) { const n = paraOf(it).number; (byP.get(n) || byP.set(n, []).get(n)).push(it); }
    rows.push(`<tr><th class="jx-rh2 c0" scope="row"><b>${esc(t.label)}</b><small class="${t.unknown ? 'unk' : ''}">${t.unknown ? "sig'im yo'q" : esc(t.sub)}</small></th>${pers.map(p => `<td class="jx-cell ${ed} ${cur?.number === p.number ? 'cur' : ''}" data-room="${t.key}" data-para="${p.number}">${(byP.get(p.number) || []).map(cardP).join('')}</td>`).join('')}</tr>`);
  }
  return `<div class="jx-pscroll" data-scroll><table class="jx-pt" style="--minw:${130 + pers.length * 150}px"><thead><tr><th class="c0">Xona</th>${pers.map(p => `<th class="${cur?.number === p.number ? 'cur' : ''}">${p.number}-para<small>${p.start_time}–${p.end_time}</small></th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
// Haftalik: paralar × kunlar (tanlangan guruh / o'qituvchi / xona)
function weekGridHTML(items) {
  const pers = PER(); const wk = monday(st.date); const ed = D.perms.edit ? 'ed' : '';
  const days = [1, 2, 3, 4, 5, 6]; if (items.some(i => i.day === 7)) days.push(7);
  const cell = new Map(); for (const it of items) { const k = it.day + ':' + paraOf(it).number; (cell.get(k) || cell.set(k, []).get(k)).push(it); }
  const isT = d => addD(wk, d - 1) === D.today;
  return `<div class="jx-pscroll" data-scroll><table class="jx-pt wk" style="--minw:${110 + days.length * 150}px"><thead><tr><th class="c0">Para</th>${days.map(d => { const n = items.filter(i => i.day === d).length; return `<th class="${isT(d) ? 'cur' : ''}">${DF[d]}<small>${ddmm(addD(wk, d - 1))}, ${n} dars</small></th>`; }).join('')}</tr></thead>
    <tbody>${pers.map(p => `<tr><th class="jx-rh2 c0" scope="row"><b>${p.number}-para</b><small>${p.start_time}–${p.end_time}</small></th>${days.map(d => `<td class="jx-cell ${ed} ${isT(d) ? 'cur' : ''}" data-day="${d}" data-para="${p.number}">${(cell.get(d + ':' + p.number) || []).map(cardP).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function cardP(it) {
  const p = paraOf(it); const off = offTime(it, p); const cap = overCap(it); const conf = isConflict(it);
  const wk = st.view === 'week';
  const cls = ['jx-pc', conf ? 'conf' : '', cap && !conf ? 'cap' : '', SHOW_CONFLICTS && it.status === 'tekshirilsin' ? 'chk' : '', !it.teacherId ? 'draft' : '', it.cancelled ? 'cancel' : '', it.override && !it.cancelled ? 'ov' : ''].join(' ');
  const top = wk && st.wk.kind !== 'room' ? rName(it.roomId) : gCode(it) + (it.subgroup ? ' ' + it.subgroup : '');
  const bottom = wk && st.wk.kind === 'teacher' ? gCode(it) + '-guruh' : it.teacherId ? tShort(it.teacherId) : "o'qituvchi yo'q";
  const n = it.studentCount ?? '?'; const days = it.shownDays ? it.shownDays.map(d => DS[d]).join(', ') : '';
  const drag = D.perms.edit && !it.cancelled && !it.override && !narrow();
  return `<div class="${cls}" data-id="${it.id}" data-day="${it.day || ''}" ${drag ? 'draggable="true"' : ''} title="${esc(tipOf(it))}" tabindex="0">
    <div class="jx-p1"><b>${esc(top)}</b>${it.override ? `<span class="jx-tag ov">${it.cancelled ? 'bekor' : '1 kun'}</span>` : ''}${off ? `<span class="jx-off">${off}</span>` : ''}</div>
    <div class="jx-p2"><span>${esc(subj(it.subjectId))}</span><em>${cap ? `${n}/${cap}` : n}</em></div>
    <div class="jx-p3">${esc(bottom)}${days ? ` · ${days}` : ''}</div></div>`;
}
function footHTML(items) {
  const P = D.perms; let free = '';
  if (st.view === 'day') {
    const used = new Set(effectiveOn(st.date).filter(l => !l.cancelled).map(l => l.roomId));
    const fr = D.rooms.filter(r => r.is_active && !used.has(r.id)).sort((a, b) => (b.capacity ?? 0) - (a.capacity ?? 0));
    free = `<div class="jx-free"><b>${st.date === D.today ? 'Bugun' : DF[wd(st.date)]} bo'sh:</b>${fr.slice(0, 8).map(r => `<span class="ch">${esc(r.name)}${r.capacity != null ? `, ${r.capacity} o'rin` : ''}</span>`).join('') || '<span class="muted">bo\'sh xona yo\'q</span>'}${fr.length > 8 ? `<span class="muted">+${fr.length - 8}</span>` : ''}</div>`;
  }
  return `<div class="jx-pfoot">${free}<div class="jx-legend"><span class="lw"><i></i>Sig'imdan oshgan</span><span class="muted">${P.edit ? "Darsni suring yoki bo'sh katakni bosing · tahrirlash uchun 2 marta bosing" : "Darsni ko'rish uchun 2 marta bosing"}</span></div></div>`;
}
// Mobil: tanlangan para bo'yicha xonalar ro'yxati
function mobileHTML(items) {
  const pers = PER(); if (!pers.length) return '';
  const cur = curPara(); if (!st.mPara || !pers.some(p => p.number === st.mPara)) st.mPara = (cur || (st.date === D.today ? nextPara() : pers[0])).number;
  const p = pers.find(x => x.number === st.mPara);
  const here = items.filter(i => paraOf(i).number === p.number);
  const tracks = tracksOf(here).filter(t => t.items.length);
  const used = new Set(here.filter(i => !i.cancelled).map(i => i.roomId));
  const fr = D.rooms.filter(r => r.is_active && !used.has(r.id));
  return `<div class="jx-mpara"><div><b>${p.number}-para, ${p.start_time}–${p.end_time}</b><small>${cur?.number === p.number ? 'Hozir davom etmoqda' : `${here.length} ta dars`}</small></div>${st.date === D.today ? '<button class="btn sm" data-mnow>Hozir</button>' : ''}</div>
    <div class="jx-mchips">${pers.map(x => `<button data-mp="${x.number}" class="${x.number === p.number ? 'active' : ''} ${cur?.number === x.number ? 'now' : ''}">${x.number}</button>`).join('')}</div>
    ${tracks.map(t => `<div class="jx-mrow"><div class="jx-mroom"><b>${esc(t.label)}</b><small class="${t.unknown ? 'unk' : ''}">${t.unknown ? "sig'im yo'q" : esc(t.sub)}</small></div><div class="jx-mcards">${t.items.map(cardP).join('')}</div></div>`).join('') || '<div class="card muted" style="text-align:center;padding:24px">Bu parada dars yo\'q</div>'}
    ${fr.length ? `<div class="jx-free" style="margin:6px 2px 10px"><b>Bo'sh:</b>${fr.slice(0, 6).map(r => `<span class="ch">${esc(r.name)}</span>`).join('')}${fr.length > 6 ? `<span class="muted">+${fr.length - 6}</span>` : ''}</div>` : ''}`;
}
// Oylik / semestr: haftalar × kunlar, har katakda shu sanadagi darslar
function calHTML(items) {
  const r = rangeOf(); const k = st.wk.kind; const by = new Map(); for (const it of items) (by.get(it.date) || by.set(it.date, []).get(it.date)).push(it);
  const sun = items.some(i => i.day === 7); const days = sun ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6];
  const rows = []; let n = 0;
  for (let m = monday(r.from); m <= r.to; m = addD(m, 7)) {
    n++;
    const cells = days.map(d => { const dt = addD(m, d - 1); const out = dt < r.from || dt > r.to; const ls = out ? [] : (by.get(dt) || []).sort((a, b) => toMin(a.start) - toMin(b.start));
      return `<td class="jx-cd ${out ? 'out' : ''} ${dt === D.today ? 'cur' : ''} ${dt < D.today ? 'past' : ''}"><button class="jx-cdh" data-goday="${dt}" title="Kunlik ko'rinishda ochish">${+dt.slice(8, 10)}${dt.slice(8, 10) === '01' || dt === r.from ? '-' + OY[+dt.slice(5, 7)] : ''}${ls.length ? `<small>${ls.length} dars</small>` : ''}</button>${ls.map(it => { const p = paraOf(it); const lab = k === 'group' ? `${subj(it.subjectId)} · ${rName(it.roomId)}` : `${gCode(it)} · ${subj(it.subjectId)}${k === 'teacher' ? ' · ' + rName(it.roomId) : ''}`;
        return `<div class="jx-mc ${isConflict(it) ? 'conf' : overCap(it) ? 'cap' : ''} ${it.cancelled ? 'cancel' : ''}" data-id="${it.id}" data-day="${it.day}" data-date="${it.date}" title="${esc(tipOf(it))}"><b>${p.number}</b><span>${esc(lab)}</span></div>`; }).join('')}</td>`; }).join('');
    rows.push(`<tr>${st.view === 'sem' ? `<th class="jx-rh2 c0" scope="row"><b>${n}-hafta</b><small>${ddmm(m)}–${ddmm(addD(m, 5))}</small></th>` : ''}${cells}</tr>`);
  }
  return `<div class="jx-pscroll full"><table class="jx-pt jx-cal" style="--minw:${(st.view === 'sem' ? 90 : 0) + days.length * 150}px"><thead><tr>${st.view === 'sem' ? '<th class="c0">Hafta</th>' : ''}${days.map(d => `<th>${DF[d]}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
// Semestr/oy yakuni: fanlar bo'yicha darslar soni
function calFootHTML(items) {
  const live = items.filter(i => !i.cancelled); const m = new Map();
  for (const it of live) { const key = it.subjectId + '|' + (st.wk.kind === 'teacher' ? it.groupIds.join('-') : it.teacherId || 0); const x = m.get(key) || m.set(key, { it, n: 0, min: 0 }).get(key); x.n++; x.min += toMin(it.end) - toMin(it.start); }
  const rows = [...m.values()].sort((a, b) => b.n - a.n);
  const col2 = st.wk.kind === 'teacher' ? 'Guruh' : "O'qituvchi";
  return `<div class="jx-pfoot">${rows.length ? `<div class="jx-sumt"><b>${st.view === 'sem' ? 'Semestr' : 'Oy'} bo'yicha jami:</b> ${live.length} ta dars, ${Math.round(live.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0) / 60)} soat</div>
    <table class="tbl jx-sum"><thead><tr><th>Fan</th><th>${col2}</th><th>Darslar</th><th>Soat</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(subj(x.it.subjectId))}</td><td>${esc(st.wk.kind === 'teacher' ? gCode(x.it) + '-guruh' : tName(x.it.teacherId) || '—')}</td><td>${x.n}</td><td>${Math.round(x.min / 6) / 10}</td></tr>`).join('')}</tbody></table>` : '<span class="muted">Bu davrda dars yo\'q</span>'}
    <div class="jx-legend"><span class="lw"><i></i>Sig'imdan oshgan</span><span class="muted">Raqam — para. Sanani bossangiz, o'sha kun ochiladi; darsni 2 marta bosib tahrirlang</span></div></div>`;
}
// Yangi dars: joriy ko'rinishdan kun, para, xona/guruh oldindan to'ldiriladi
function newLesson(pre = {}) {
  const p = (st.view === 'day' && narrow() && PER().find(x => x.number === st.mPara)) || curPara() || nextPara();
  const base = { start: p?.start_time || '08:30', end: p?.end_time || '09:50' };
  if (st.view === 'day') base.days = [wd(st.date)];
  else if (st.view === 'odd') base.days = [1, 3, 5];
  else if (st.view === 'even') base.days = [2, 4, 6];
  else { base.days = [Math.min(6, wd(D.today))]; if (st.wk.id) { if (st.wk.kind === 'room') base.roomId = +st.wk.id; if (st.wk.kind === 'teacher') base.teacherId = +st.wk.id; if (st.wk.kind === 'group') base.groupIds = [+st.wk.id]; } }
  lessonModal(null, { ...base, ...pre });
}
// Kartani boshqa katakka tashlash: xona/kun va para o'zgaradi (davomiylik saqlanadi)
async function dropTo(it, td) {
  const l = M.les.get(it.id); if (!l) return;
  const p = PER().find(x => x.number === +td.dataset.para); if (!p) return;
  const changes = {};
  if (p.number !== paraOf(it).number) { const dur = toMin(l.end) - toMin(l.start); changes.start = p.start_time; changes.end = toHM(Math.min(toMin(p.start_time) + dur, 24 * 60 - 5)); }
  if (st.view === 'week') {
    const nd = +td.dataset.day;
    if (nd !== it.day) {
      if (l.days.includes(nd)) { toast(`Bu dars ${DF[nd]} kuni allaqachon bor`, 'err'); return; }
      if (l.days.length === 1) return applyChange(l, { ...changes, days: [nd] }, 'move', [], { scope: 'all' });
      return applyChange(l, { ...changes, days: [nd] }, 'move', [], { scope: 'day', day: it.day });
    }
    if (!Object.keys(changes).length) return;
    return applyChange(l, changes, 'move', [it.day]);
  }
  const room = +td.dataset.room; if (room && room !== l.roomId) changes.roomId = room;
  if (!Object.keys(changes).length) return;
  return applyChange(l, changes, 'move', st.view === 'day' ? [wd(st.date)] : it.shownDays);
}
function bindPara(items) {
  const R = rootEl; const P = D.perms;
  const find = c => items.find(x => x.id === +c.dataset.id && String(x.day || '') === c.dataset.day);
  const open = c => { const it = find(c); if (it) lessonModal(M.les.get(it.id), null, it); };
  R.querySelectorAll('.jx-pc').forEach(c => {
    c.addEventListener('dblclick', () => open(c));
    c.addEventListener('keydown', e => { if (e.key === 'Enter') open(c); });
    if (narrow()) c.addEventListener('click', () => open(c));
    else c.addEventListener('click', () => { R.querySelectorAll('.jx-pc.sel').forEach(x => x.classList.remove('sel')); c.classList.add('sel'); });
    c.addEventListener('dragstart', e => { dragging = true; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.dataset.id + '|' + c.dataset.day); });
    c.addEventListener('dragend', () => { dragging = false; c.classList.remove('dragging'); R.querySelectorAll('.jx-cell.over').forEach(x => x.classList.remove('over')); });
  });
  R.querySelectorAll('.jx-cell').forEach(td => {
    if (P.edit) td.addEventListener('click', e => {
      if (e.target !== td || busy) return; const p = PER().find(x => x.number === +td.dataset.para); if (!p) return;
      const pre = { start: p.start_time, end: p.end_time };
      if (st.view === 'week') { pre.days = [+td.dataset.day]; if (st.wk.kind === 'room') pre.roomId = +st.wk.id; if (st.wk.kind === 'teacher') pre.teacherId = +st.wk.id; if (st.wk.kind === 'group') pre.groupIds = [+st.wk.id]; }
      else pre.roomId = +td.dataset.room;
      newLesson(pre);
    });
    td.addEventListener('dragover', e => { if (!dragging) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (!td.classList.contains('over')) { R.querySelectorAll('.jx-cell.over').forEach(x => x.classList.remove('over')); td.classList.add('over'); } });
    td.addEventListener('dragleave', e => { if (!td.contains(e.relatedTarget)) td.classList.remove('over'); });
    td.addEventListener('drop', e => { e.preventDefault(); td.classList.remove('over'); dragging = false; const [id, day] = (e.dataTransfer.getData('text/plain') || '').split('|'); const it = items.find(x => x.id === +id && String(x.day || '') === day); if (it) dropTo(it, td); });
  });
  R.querySelectorAll('[data-mp]').forEach(b => b.onclick = () => { st.mPara = +b.dataset.mp; draw(); });
  R.querySelectorAll('[data-goday]').forEach(b => b.onclick = () => { st.view = 'day'; st.date = b.dataset.goday; draw(); });
  R.querySelectorAll('.jx-mc').forEach(c => c.addEventListener('dblclick', () => { const l = M.les.get(+c.dataset.id); const it = items.find(x => x.id === +c.dataset.id && x.date === c.dataset.date); if (l) lessonModal(l, null, it || { ...l, day: +c.dataset.day }); }));
  R.querySelectorAll('[data-mnav]').forEach(b => b.onclick = () => { const r = rangeOf(); st.date = +b.dataset.mnav < 0 ? (st.view === 'month' ? addD(r.from, -1).slice(0, 8) + '01' : addD(r.from, -1)) : addD(r.to, 1); draw(); });
  R.querySelector('[data-mnow]')?.addEventListener('click', () => { st.mPara = nextPara().number; draw(); });
}

// Treklar: kun/toq/juft — xonalar; haftalik — kunlar. Har trekda ustma-ust darslar yonma-yon (yo'laklar)
function tracksOf(items) {
  let tracks;
  if (st.view === 'week') {
    const days = [1, 2, 3, 4, 5, 6]; if (items.some(i => i.day === 7)) days.push(7);
    tracks = days.map(d => ({ key: d, label: DF[d], sub: '', items: items.filter(i => i.day === d) }));
  } else {
    const p = params();
    let rooms = D.rooms.filter(r => r.is_active || items.some(i => i.roomId === r.id));
    if (p.room) rooms = rooms.filter(r => r.id === +p.room);
    if (p.floor) rooms = rooms.filter(r => String(r.floor ?? '-') === p.floor);
    if (st.f.withLessons) rooms = rooms.filter(r => items.some(i => i.roomId === r.id));
    rooms.sort((a, b) => (a.floor ?? 99) - (b.floor ?? 99) || a.name.localeCompare(b.name, 'uz', { numeric: true }));
    tracks = rooms.map(r => ({ key: r.id, label: r.name, sub: r.capacity == null ? "sig'im noma'lum" : r.capacity + " o'rin", unknown: r.capacity == null, items: items.filter(i => i.roomId === r.id) }));
  }
  for (const t of tracks) {
    const ends = []; t.items.sort((a, b) => toMin(a.start) - toMin(b.start) || a.id - b.id);
    for (const it of t.items) { let k = ends.findIndex(e => e <= toMin(it.start)); if (k < 0) { k = ends.length; ends.push(0); } ends[k] = toMin(it.end); it._lane = k; }
    t.lanes = Math.max(1, ends.length);
  }
  return tracks;
}
let G = null; // joriy geometriya (surish uchun)
function gridHTML(items) {
  const dir = st.dir, gut = GUT[dir]; let ppm = PPM[dir][st.zoom], lane = LANE[dir];
  const tracks = tracksOf(items);
  if (!tracks.length) return `<div class="card muted" style="text-align:center;padding:40px">Tanlangan filtr bo'yicha xona yoki dars yo'q</div>`;
  const all = items.flatMap(i => [toMin(i.start), toMin(i.end)]);
  const t0 = Math.floor(Math.min(toMin(D.settings.work_start), ...all) / 60) * 60, t1 = Math.ceil(Math.max(toMin(D.settings.work_end), ...all) / 60) * 60;
  // Ustunlar ekran kengligini to'ldiradi: xona kam bo'lsa o'ng tomonda bo'sh joy qolmaydi
  const cs = rootEl ? getComputedStyle(rootEl) : null;
  const avail = (rootEl?.clientWidth || 1200) - (cs ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 0) - gut - 30;
  if (dir === 'v') lane = Math.max(lane, Math.floor(avail / tracks.reduce((s, t) => s + t.lanes, 0)));
  else ppm = Math.max(ppm, avail / (t1 - t0));
  const L = (t1 - t0) * ppm; let off = 0;
  for (const t of tracks) { t.off = off; t.size = t.lanes * lane; off += t.size; }
  const W = off; G = { dir, ppm, lane, t0, t1, tracks, L, W };
  const pos = (it, t) => { const a = (toMin(it.start) - t0) * ppm, len = (toMin(it.end) - toMin(it.start)) * ppm; return dir === 'v' ? `left:${t.off + it._lane * lane + 3}px;top:${a}px;width:${lane - 6}px;height:${Math.max(18, len - 2)}px` : `top:${t.off + it._lane * lane + 3}px;left:${a}px;height:${lane - 6}px;width:${Math.max(24, len - 2)}px`; };
  const cards = tracks.flatMap(t => t.items.map(it => cardHTML(it, pos(it, t), t))).join('');
  const hours = []; for (let m = t0; m <= t1; m += 60) hours.push(m);
  const ticks = []; for (let m = t0; m < t1; m += st.zoom) ticks.push(m);
  const paras = D.periods.map(p => ({ n: p.number, a: (toMin(p.start_time) - t0) * ppm, len: (toMin(p.end_time) - toMin(p.start_time)) * ppm, t: `${p.start_time}–${p.end_time}` }));
  const now = st.view === 'day' && st.date === D.today ? tashNowMin() : null;
  const nowLine = now != null && now >= t0 && now <= t1 ? `<div class="jx-now ${dir}" style="${dir === 'v' ? 'top' : 'left'}:${(now - t0) * ppm}px"><span>${toHM(now)}</span></div>` : '';
  const stripes = `background-size:${dir === 'v' ? `100% ${st.zoom * ppm}px` : `${st.zoom * ppm}px 100%`}`;
  const editable = D.perms.edit && !(window.innerWidth < 700);
  if (dir === 'v') {
    return `<div class="jx-scroll" data-scroll><div class="jx-v" style="width:${gut + W}px">
      <div class="jx-thead"><div class="jx-corner" style="width:${gut}px">Vaqt</div>${tracks.map(t => `<div class="jx-th ${t.unknown ? 'unk' : ''}" style="width:${t.size}px" title="${esc(t.label)}">${esc(t.label)}<small>${esc(t.sub)}${t.items.length ? ` · ${t.items.filter(i => !i.cancelled).length} dars` : ''}</small></div>`).join('')}</div>
      <div class="jx-body" style="height:${L}px"><div class="jx-gut" style="width:${gut}px">${paras.map(p => `<div class="jx-para" style="top:${p.a}px;height:${p.len}px" title="${p.n}-para ${p.t}"><b>${p.n}</b></div>`).join('')}${hours.map(m => `<div class="jx-hr" style="top:${(m - t0) * ppm}px">${toHM(m)}</div>`).join('')}</div>
        <div class="jx-cols">${tracks.map(t => `<div class="jx-col" style="width:${t.size}px;${stripes}"></div>`).join('')}</div>
        <div class="jx-layer ${editable ? 'ed' : ''}" data-layer style="left:${gut}px;width:${W}px;height:${L}px">${cards}${nowLine}</div></div></div></div>`;
  }
  return `<div class="jx-scroll" data-scroll><div class="jx-h" style="width:${gut + L}px">
    <div class="jx-thead"><div class="jx-corner" style="width:${gut}px">${st.view === 'week' ? 'Kun' : 'Xona'}</div><div class="jx-axis" style="width:${L}px">${paras.map(p => `<div class="jx-para h" style="left:${p.a}px;width:${p.len}px" title="${p.t}">${p.n}-para</div>`).join('')}${ticks.map(m => `<div class="jx-tick ${m % 60 ? '' : 'hr'}" style="left:${(m - t0) * ppm}px">${m % 60 && st.zoom > 15 ? '' : toHM(m)}</div>`).join('')}</div></div>
    <div class="jx-body" style="height:${W}px">${tracks.map(t => `<div class="jx-row" style="height:${t.size}px"><div class="jx-rh ${t.unknown ? 'unk' : ''}" style="width:${gut}px">${esc(t.label)}<small>${esc(t.sub)}</small></div><div class="jx-rowbg" style="width:${L}px;${stripes}"></div></div>`).join('')}
      <div class="jx-layer ${editable ? 'ed' : ''}" data-layer style="left:${gut}px;width:${L}px;height:${W}px">${cards}${nowLine}</div></div></div></div>`;
}
function cardHTML(it, style) {
  const col = M.subjects.get(it.subjectId)?.color || '#5272be';
  const cap = overCap(it); const conf = isConflict(it);
  const cls = ['jx-card', conf ? 'conf' : '', !it.teacherId ? 'draft' : '', it.cancelled ? 'cancel' : '', it.override && !it.cancelled ? 'ov' : '', D.perms.edit && !it.cancelled ? 'drag' : ''].join(' ');
  const where = st.view === 'week' ? rName(it.roomId) : '';
  const days = it.shownDays ? it.shownDays.map(d => DS[d]).join(', ') : '';
  const tip = [lessonLabel(it), tName(it.teacherId) || "O'qituvchi biriktirilmagan", `${it.start}–${it.end}`, rName(it.roomId), `${it.studentCount ?? '?'} o'quvchi`, it.status === 'tekshirilsin' ? 'Holat: tekshirilsin (importdagi kesishuv)' : '', it.override ? `Bir martalik: ${it.override.reason || ''}` : ''].filter(Boolean).join('\n');
  return `<div class="${cls}" data-id="${it.id}" data-day="${it.day || ''}" style="${style};--c:${col}" title="${esc(tip)}">
    <div class="jx-c1"><b>${esc(gCode(it))}</b>${it.subgroup ? `<span class="jx-sub">${it.subgroup}</span>` : ''}${cap ? `<span class="jx-cap" title="Sig'imdan oshgan: ${it.studentCount}/${cap}">⚠ ${it.studentCount}/${cap}</span>` : ''}${SHOW_CONFLICTS && it.status === 'tekshirilsin' ? '<span class="jx-tag">tekshirilsin</span>' : ''}${it.override ? `<span class="jx-tag ov">${it.cancelled ? 'bekor' : '1 kunlik'}</span>` : ''}${days ? `<span class="jx-dt">${days}</span>` : ''}</div>
    <div class="jx-c2">${esc(subj(it.subjectId))}</div>
    <div class="jx-c3">${it.teacherId ? esc(tShort(it.teacherId)) : "<i>o'qituvchi yo'q</i>"}</div>
    <div class="jx-c4"><span data-time>${it.start}–${it.end}</span> · 👥${it.studentCount ?? '?'}${it.passed != null ? ` · ✓${it.passed}` : ''}${where ? ' · ' + esc(where) : ''}</div>
    ${D.perms.edit && !it.cancelled ? '<div class="jx-rs" data-rs></div>' : ''}</div>`;
}

// ---------------------------------------------------------------- hodisalar
function bind(items) {
  const R = rootEl;
  R.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { st.view = b.dataset.view; draw(); });
  R.querySelectorAll('[data-date]').forEach(b => b.onclick = () => { st.date = b.dataset.date; draw(); });
  R.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { st.date = addD(st.date, +b.dataset.wk); draw(); });
  R.querySelector('[data-pick]')?.addEventListener('change', e => { if (e.target.value) { st.date = e.target.value; draw(); } });
  R.querySelectorAll('[data-wkind]').forEach(b => b.onclick = () => { st.wk = { kind: b.dataset.wkind, id: '' }; draw(); });
  R.querySelector('[data-wid]')?.addEventListener('change', e => { st.wk.id = e.target.value; draw(); });
  R.querySelectorAll('[data-f]').forEach(s => s.onchange = () => { st.f[s.dataset.f] = s.value; draw(); });
  R.querySelectorAll('[data-fc]').forEach(c => c.onchange = () => { st.f[c.dataset.fc] = c.checked; draw(); });
  const q = R.querySelector('[data-q]'); let qt; if (q) q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { st.q = q.value; draw(); const n = rootEl.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  const clr = R.querySelector('[data-clear]'); if (clr) clr.onclick = () => { st.q = ''; st.f = { teacher: '', room: '', subject: '', floor: '', shift: '', withLessons: false, onlyConflicts: false }; draw(); };
  R.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { st.dir = b.dataset.dir; draw(); });
  R.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => { st.zoom = +b.dataset.zoom; draw(); });
  R.querySelector('[data-undo]')?.addEventListener('click', () => history(true));
  R.querySelector('[data-redo]')?.addEventListener('click', () => history(false));
  R.querySelectorAll('[data-panel]').forEach(b => b.onclick = () => ({ conflicts: conflictsPanel, reports: reportsPanel, history: historyPanel, settings: settingsPanel })[b.dataset.panel]());
  R.querySelector('[data-export]')?.addEventListener('click', exportXlsx);
  R.querySelectorAll('[data-print]').forEach(b => b.onclick = printDlg);
  R.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { st.mode = b.dataset.mode; st._scrolled = false; draw(); });
  R.querySelectorAll('[data-add]').forEach(b => b.onclick = () => newLesson());
  R.querySelectorAll('[data-untg]').forEach(b => b.onclick = () => { st.f[b.dataset.untg] = false; draw(); });
  const more = R.querySelector('[data-more]');
  if (more) { const menu = more.nextElementSibling; more.onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; }; menu.addEventListener('click', () => { menu.hidden = true; }); document.addEventListener('click', function h(e) { if (!menu.isConnected) return document.removeEventListener('click', h); if (!more.parentElement.contains(e.target)) menu.hidden = true; }); }
  R.querySelector('[data-bfix]')?.addEventListener('click', e => { const b = e.currentTarget; const l = M.les.get(+b.dataset.bfix); if (l) lessonModal(l, null, { ...l, day: +b.dataset.bday }); });
  if (st.mode === 'para' || !R.querySelector('[data-layer]')) { bindPara(items); fitHeight(); lastW = rootEl.clientWidth; return; }
  const layer = R.querySelector('[data-layer]'); if (!layer) return;
  layer.addEventListener('pointerdown', e => onDown(e, layer));
  layer.addEventListener('dblclick', e => onDbl(e, layer));
  fitHeight(); lastW = rootEl.clientWidth;
  // hozirgi vaqtga aylantirish (bugun)
  const sc = R.querySelector('[data-scroll]'); const nl = R.querySelector('.jx-now');
  if (sc && nl && !st._scrolled) { st._scrolled = true; if (st.dir === 'v') sc.scrollTop = Math.max(0, nl.offsetTop - 120); else sc.scrollLeft = Math.max(0, nl.offsetLeft - 200); }
}
const trackAt = (layer, cx, cy) => { const r = layer.getBoundingClientRect(); const v = G.dir === 'v' ? cx - r.left : cy - r.top; return G.tracks.find(t => v >= t.off && v < t.off + t.size) || null; };
const minAt = (layer, cx, cy) => { const r = layer.getBoundingClientRect(); return G.t0 + (G.dir === 'v' ? cy - r.top : cx - r.left) / G.ppm; };

// Ikki marta bosish: kartada — tahrirlash oynasi, bo'sh joyda — yangi dars (F-16)
function onDbl(e, layer) {
  if (busy || dragging) return;
  const card = e.target.closest('.jx-card');
  if (card) { const it = viewItems().find(x => x.id === +card.dataset.id && String(x.day || '') === card.dataset.day); if (it) lessonModal(M.les.get(it.id), null, it); return; }
  if (!D.perms.edit || e.target !== layer) return;
  const t = trackAt(layer, e.clientX, e.clientY); if (!t) return;
  const start = Math.max(G.t0, Math.floor(minAt(layer, e.clientX, e.clientY) / 5) * 5);
  const pre = { start: toHM(start), end: toHM(Math.min(start + 80, 24 * 60 - 5)) };
  if (st.view === 'week') { pre.days = [t.key]; if (st.wk.kind === 'room') pre.roomId = +st.wk.id; if (st.wk.kind === 'teacher') pre.teacherId = +st.wk.id; if (st.wk.kind === 'group') pre.groupIds = [+st.wk.id]; }
  else { pre.roomId = t.key; pre.days = st.view === 'day' ? [wd(st.date)] : st.view === 'odd' ? [1, 3, 5] : [2, 4, 6]; }
  lessonModal(null, pre);
}
// Jadval balandligi ekranga moslanadi: pastki qator doim ko'rinadi
function fitHeight() {
  const gw = rootEl?.querySelector('.gw'); if (gw) { const top = gw.getBoundingClientRect().top + window.scrollY; const foot = document.querySelector('.app-foot, footer.foot, .footer')?.offsetHeight || 48; gw.style.minHeight = narrow() ? '' : Math.max(420, window.innerHeight - top - foot - 16) + 'px'; }
  const sc = rootEl?.querySelector('[data-scroll]'); if (!sc) return;
  const top = sc.getBoundingClientRect().top; const foot = rootEl.querySelector('.jx-foot, .jx-pfoot')?.offsetHeight || 40;
  sc.style.maxHeight = Math.max(320, window.innerHeight - Math.max(top, 60) - foot - 24) + 'px';
}
let lastW = 0, rzT;
window.addEventListener('resize', () => { fitHeight(); clearTimeout(rzT); rzT = setTimeout(() => { const w = alive() ? rootEl.clientWidth : 0; if (w && lastW && Math.abs(w - lastW) > 8 && !dragging) draw(); lastW = w; }, 150); });
function onDown(e, layer) {
  if (e.button > 0 || busy) return;
  const card = e.target.closest('.jx-card');
  if (!card) return; // bo'sh joy — ikki marta bosilganda yangi dars (onDbl)


  const it = viewItems().find(x => x.id === +card.dataset.id && String(x.day || '') === card.dataset.day);
  if (!it) return;
  const canDrag = card.classList.contains('drag') && layer.classList.contains('ed') && !it.override;
  const resizing = !!e.target.closest('[data-rs]') && canDrag;
  const sx = e.clientX, sy = e.clientY, s0 = toMin(it.start), e0 = toMin(it.end), dur = e0 - s0;
  const orig = card.getAttribute('style'); const tOrig = G.tracks.find(t => t.items.some(x => x.id === it.id && (x.day || 0) === (it.day || 0))) || trackAt(layer, sx, sy);
  let moved = false, ns = s0, ne = e0, nt = tOrig;
  const sc = rootEl.querySelector('[data-scroll]');
  card.setPointerCapture(e.pointerId);
  const mv = ev => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!canDrag) return;
    moved = true; dragging = true; card.classList.add('moving');
    const d = (G.dir === 'v' ? dy : dx) / G.ppm;
    if (resizing) { ne = Math.min(s0 + 300, Math.max(s0 + 15, r5(e0 + d))); ns = s0; }
    else { ns = Math.max(G.t0, Math.min(G.t1 - dur, r5(s0 + d))); ne = ns + dur; nt = trackAt(layer, ev.clientX, ev.clientY) || nt; }
    const a = (ns - G.t0) * G.ppm, len = (ne - ns) * G.ppm, lane = G.lane;
    card.style.cssText = (G.dir === 'v' ? `left:${nt.off + 3}px;top:${a}px;width:${lane - 6}px;height:${len - 2}px` : `top:${nt.off + 3}px;left:${a}px;height:${lane - 6}px;width:${len - 2}px`) + `;--c:${card.style.getPropertyValue('--c')}`;
    card.querySelector('[data-time]').textContent = `${toHM(ns)}–${toHM(ne)}${nt !== tOrig ? ' → ' + (st.view === 'week' ? DS[nt.key] : rName(nt.key)) : ''}`;
    if (sc) { const r = sc.getBoundingClientRect(); const E = 40; if (ev.clientY > r.bottom - E) sc.scrollTop += 12; else if (ev.clientY < r.top + E) sc.scrollTop -= 12; if (ev.clientX > r.right - E) sc.scrollLeft += 12; else if (ev.clientX < r.left + E) sc.scrollLeft -= 12; }
  };
  const up = async () => {
    card.removeEventListener('pointermove', mv); card.removeEventListener('pointerup', up); card.removeEventListener('pointercancel', up);
    dragging = false;
    if (!moved) { rootEl.querySelectorAll('.jx-card.sel').forEach(c => c.classList.remove('sel')); card.classList.add('sel'); return; }
    const l = M.les.get(it.id);
    if (ns === s0 && ne === e0 && nt === tOrig) { card.setAttribute('style', orig); card.classList.remove('moving'); return; }
    const changes = { start: toHM(ns), end: toHM(ne) };
    const action = resizing ? 'resize' : 'move';
    if (st.view === 'week') {
      if (nt.key !== it.day) { // boshqa kunga
        if (l.days.includes(nt.key)) { toast(`Bu dars ${DF[nt.key]} kuni allaqachon bor`, 'err'); return draw(); }
        if (l.days.length === 1) return applyChange(l, { ...changes, days: [nt.key] }, action, [], { scope: 'all' });
        return applyChange(l, { ...changes, days: [nt.key] }, action, [], { scope: 'day', day: it.day });
      }
      return applyChange(l, changes, action, [it.day]);
    }
    if (nt.key !== l.roomId) changes.roomId = nt.key;
    return applyChange(l, changes, action, st.view === 'day' ? [wd(st.date)] : it.shownDays);
  };
  card.addEventListener('pointermove', mv); card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
}

// ---------------------------------------------------------------- karta oynasi (F-14, F-15, F-19)
function lessonModal(l, pre = {}, inst = null) {
  if (!D.perms.edit) return; // tahrirlash huquqi yo'q (masalan, o'qituvchi) — oyna ochilmaydi
  const P = D.perms; const ro = !P.edit;
  const base = l ? { ...l } : { subjectId: '', teacherId: '', roomId: '', subgroup: '', studentCount: '', start: '08:30', end: '09:50', days: [], groupIds: [], ...pre };
  const dur = toMin(base.end) - toMin(base.start);
  const opt = (list, v, empty) => `${empty != null ? `<option value="">${empty}</option>` : ''}${list.map(([id, t]) => `<option value="${id}" ${String(id) === String(v ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}`;
  const ovs = l ? D.overrides.filter(o => o.lesson_id === l.id).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const ovDate = (() => { if (!l) return ''; if (st.view === 'day' && l.days.includes(wd(st.date))) return st.date; let d = D.today; for (let i = 0; i < 14; i++, d = addD(d, 1)) if (l.days.includes(wd(d))) return d; return D.today; })();
  const body = `<div class="jx-form ${ro ? 'ro' : ''}">
    <div data-capwarn></div>
    <div class="jx-lbl">Guruh <small class="muted">(qo'shma dars uchun bir nechtasini tanlang)</small></div><div class="jx-gchips" data-groups>${D.groups.map(g => `<label class="jx-gchip"><input type="checkbox" value="${g.id}" ${base.groupIds.includes(g.id) ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>${esc(g.code)}${g.student_count != null ? ` <small>${g.student_count}</small>` : ''}</span></label>`).join('')}</div>
    <div class="grid2"><label>Fan<select name="subjectId" ${ro ? 'disabled' : ''}>${opt(D.subjects.map(s => [s.id, s.name]), base.subjectId, '— tanlang —')}</select></label>
      <label>Kichik guruh<select name="subgroup" ${ro ? 'disabled' : ''}>${opt([['A', 'A'], ['B', 'B']], base.subgroup, "Bo'linmagan")}</select></label></div>
    <label>O'qituvchi<select name="teacherId" ${ro ? 'disabled' : ''}></select></label>
    <div class="grid2"><label>Xona<select name="roomId" ${ro ? 'disabled' : ''}></select></label>
      <label>O'quvchilar soni<input name="studentCount" type="number" min="0" value="${base.studentCount ?? ''}" ${ro ? 'disabled' : ''}></label></div>
    <div class="grid3"><label>Boshlanish<input name="start" type="time" step="300" value="${base.start}" ${ro ? 'disabled' : ''}></label><label>Tugash<input name="end" type="time" step="300" value="${base.end}" ${ro ? 'disabled' : ''}></label><label>Davomiyligi<span class="jx-durw"><input name="dur" type="number" min="15" max="300" step="5" value="${dur}" ${ro ? 'disabled' : ''}> daqiqa</span></label></div>
    <div class="jx-lbl">Hafta kunlari</div><div class="jx-dchips">${[1, 2, 3, 4, 5, 6, 7].map(d => `<label class="jx-dchip"><input type="checkbox" name="d${d}" ${base.days.includes(d) ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>${DS[d]}</span></label>`).join('')}</div>
    ${l ? `<p class="muted" style="margin:6px 0 0">Holat: <b>${l.status}</b>${l.passed != null ? ` · o'tilgan darslar: <b>${l.passed}</b>` : ''}${l.lcupId ? ` · LC-UP #${l.lcupId}` : ''}${l.reason ? ` · sabab: ${esc(l.reason)}` : ''}</p>` : ''}
    <div class="jx-check" data-check></div>
    ${l ? `<details class="jx-sec" ${inst?.override ? 'open' : ''}><summary>Faqat bir kunga almashtirish</summary>
      ${ovs.length ? `<ul class="jx-ovs">${ovs.map(o => `<li>${ddmm(o.date)} (${DS[wd(o.date)]}) — ${o.is_cancelled ? '<b>bekor qilingan</b>' : [o.teacher_id ? tShort(o.teacher_id) : '', o.room_id ? rName(o.room_id) : '', o.start_time ? `${o.start_time}–${o.end_time}` : ''].filter(Boolean).join(', ')} · <i>${esc(o.reason || '')}</i> ${P.edit ? `<button class="btn sm" data-ovdel="${o.id}">O'chirish</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">Almashtirish yo\'q</p>'}
      ${P.edit ? `<div class="grid3"><label>Sana<input type="date" data-o="date" value="${ovDate}"></label><label>O'qituvchi<select data-o="teacherId">${opt(D.teachers.map(t => [t.id, t.full_name]), '', "— o'zgarmaydi —")}</select></label><label>Xona<select data-o="roomId">${opt(D.rooms.filter(r => r.is_active).map(r => [r.id, r.name]), '', '— o\'zgarmaydi —')}</select></label></div>
      <div class="grid3"><label>Boshlanish<input type="time" step="300" data-o="start" value="${l.start}"></label><label>Tugash<input type="time" step="300" data-o="end" value="${l.end}"></label><label class="jx-chk" style="margin-top:22px"><input type="checkbox" data-o="isCancelled"> Dars bekor</label></div>
      <label>Sabab<input data-o="reason" placeholder="Masalan: o'qituvchi kasal"></label><button class="btn" data-ovsave>Almashtirishni saqlash</button>` : ''}</details>` : ''}
    ${l && P.history ? `<details class="jx-sec" data-hist><summary>O'zgarishlar tarixi</summary><div data-histbody class="muted">Yuklanmoqda…</div></details>` : ''}
  </div>`;
  const onOk = async (ov, close) => {
      const v = read(ov); if (!v) return false;
      if (!l) {
        const r = await mutate('POST', '/api/lessons', { lesson: v, action: 'create' }); if (!r) return false;
        record({ label: lessonLabel(r.lesson), undo: [step.archive(r.lesson.id, 'undo')], redo: [step.restore(r.lesson.id, 'redo')] });
        await reload(); draw(); toast("Dars qo'shildi"); return;
      }
      const changes = {}; for (const k of Object.keys(v)) if (JSON.stringify(v[k]) !== JSON.stringify(l[k])) changes[k] = v[k];
      if (!Object.keys(changes).length) return;
      const daysChanged = 'days' in changes;
      const ctxDays = daysChanged ? [] : inst?.day ? [inst.day] : inst?.shownDays || (st.view === 'day' ? [wd(st.date)] : []);
      return (await applyChange(l, changes, 'edit', ctxDays)) ? undefined : false;
    };
  const title = l ? `${esc(gCode(l))}-guruh, ${esc(subj(l.subjectId))}${l.subgroup ? ' ' + l.subgroup : ''}` : 'Yangi dars';
  const subT = l ? (inst?.day ? `${DF[inst.day]}, ${paraOf(inst).number}-para · ${inst.start}–${inst.end}` : `${l.days.map(d => DS[d]).join(', ')} · ${l.start}–${l.end}`) : `${(base.days || []).map(d => DF[d]).join(', ')}${base.days?.length ? ', ' : ''}${paraOf(base).number}-para`;
  const m = drawer({ title, sub: subT, body, foot: ro ? '<span class="sp"></span><button class="btn" data-close>Yopish</button>' : `${l && P.edit ? '<button class="btn jx-arch" data-del>Arxivlash</button>' : ''}<span class="sp"></span><button class="btn" data-close>Bekor qilish</button><button class="btn primary" data-ok>Saqlash</button>` });
  const ov = m.el;
  const okb = ov.querySelector('[data-ok]');
  if (okb) okb.onclick = async () => { okb.disabled = true; try { const r = await onOk(ov, m.close); if (r !== false) m.close(); } catch (e) { toast(e.message, 'err'); } okb.disabled = false; };
  const read = el => {
    const g = n => el.querySelector(`[name="${n}"]`);
    const days = [1, 2, 3, 4, 5, 6, 7].filter(d => g('d' + d).checked);
    const v = { groupIds: [...el.querySelectorAll('[data-groups] input:checked')].map(o => +o.value), subjectId: +g('subjectId').value || null, subgroup: g('subgroup').value, studentCount: g('studentCount').value === '' ? null : +g('studentCount').value, teacherId: +g('teacherId').value || null, roomId: +g('roomId').value || null, start: g('start').value, end: g('end').value, days };
    return v;
  };
  const showFree = async () => {
    const v = read(ov); const day = v.days[0] || inst?.day || wd(st.date);
    const r = await call('GET', `/api/rooms/free?day=${day}&start=${v.start}&end=${v.end}&seats=${v.studentCount || 0}`); const box = ov.querySelector('[data-freel]'); if (!box) return;
    if (!r.ok) { box.innerHTML = `<span class="bad">${esc(r.j.error || 'Xatolik')}</span>`; return; }
    box.innerHTML = r.j.free.length ? r.j.free.map(x => `<button type="button" data-setroom="${x.id}">${esc(x.name)} <small>${x.unknownCapacity ? "sig'im ?" : x.capacity + " o'rin"}</small></button>`).join('') : '<span class="muted">Bu vaqtda sig\'adigan bo\'sh xona yo\'q</span>';
    box.querySelectorAll('[data-setroom]').forEach(b => b.onclick = () => { ov.querySelector('[name=roomId]').value = b.dataset.setroom; refresh(); });
  };
  // band xona va o'qituvchilarni belgilash (F-14) + serverda jonli tekshiruv
  const refresh = () => {
    const v = read(ov); const others = D.lessons.filter(x => !l || x.id !== l.id);
    const busyBy = key => { const s = new Map(); for (const o of others) if (o[key] && o.days.some(d => v.days.includes(d)) && overlap(o, v)) s.set(o[key], o); return s; };
    const br = busyBy('roomId'), bt = busyBy('teacherId');
    const rs = ov.querySelector('[name=roomId]'), ts = ov.querySelector('[name=teacherId]');
    const rv = rs.value || base.roomId, tv = ts.value || base.teacherId;
    rs.innerHTML = `<option value="">— tanlang —</option>` + [...D.rooms].filter(r => r.is_active || r.id === base.roomId).sort((a, b) => a.name.localeCompare(b.name, 'uz', { numeric: true })).map(r => { const b = br.get(r.id); return `<option value="${r.id}" ${String(r.id) === String(rv) ? 'selected' : ''} ${b ? `class="busy" ${r.id === base.roomId && l ? '' : 'disabled'}` : ''}>${esc(r.name)} (${r.capacity ?? "sig'im ?"})${b ? ` — band: ${esc(gCode(b))} ${b.start}–${b.end}` : ''}</option>`; }).join('');
    ts.innerHTML = `<option value="">— biriktirilmagan —</option>` + D.teachers.filter(t => t.is_active || t.id === base.teacherId).map(t => { const b = bt.get(t.id); return `<option value="${t.id}" ${String(t.id) === String(tv) ? 'selected' : ''} ${b && !(t.id === base.teacherId && l) ? 'disabled class="busy"' : ''}>${esc(t.full_name)}${b ? ` — band: ${esc(gCode(b))} ${b.start}–${b.end}` : ''}</option>`; }).join('');
    const cw = ov.querySelector('[data-capwarn]'); const rr = M.rooms.get(+rs.value); const nn = Number(ov.querySelector('[name=studentCount]').value);
    if (cw) { const over = rr && rr.capacity != null && nn > rr.capacity; if (!over) { cw.innerHTML = ''; cw.dataset.k = ''; } else if (cw.dataset.k !== rr.id + ':' + nn) { cw.dataset.k = rr.id + ':' + nn; cw.innerHTML = `<div class="jx-capw">${ic('warn')}<div><b>${esc(rr.name)}ga ${nn - rr.capacity} o'quvchi sig'maydi</b><small>Guruhda ${nn} o'quvchi, xonada ${rr.capacity} o'rin bor</small></div>${ro ? '' : '<button type="button" class="btn sm" data-freebtn>Bo\'sh xonalarni ko\'rish</button>'}</div><div class="jx-freel" data-freel></div>`; cw.querySelector('[data-freebtn]')?.addEventListener('click', showFree); } }
    clearTimeout(ov._ct); ov._ct = setTimeout(async () => {
      const r = await call('POST', '/api/lessons/check', { id: l?.id, lesson: read(ov) }); const box = ov.querySelector('[data-check]'); if (!box || !r.ok) return;
      const j = r.j; const okb2 = ov.querySelector('[data-ok]'); if (okb2) { const blocked = j.invalid.length || j.conflicts.length; okb2.disabled = !!blocked; okb2.title = j.conflicts.length ? 'Bu vaqtda band — saqlab bo\'lmaydi' : ''; }
      box.innerHTML = [...j.invalid.map(x => `<div class="bad">${esc(x)}</div>`), ...j.conflicts.map(c => `<div class="bad"><b>${BUSY_T[c.code] || c.code}:</b> ${esc(c.message)}</div>`), ...(SHOW_CONFLICTS ? j.known : []).map(c => `<div class="warn"><b>${c.code}</b> ${esc(c.message)} <small>(importdan qolgan, tekshirilsin)</small></div>`), ...j.warnings.map(w => `<div class="warn"><b>${w.code}</b> ${esc(w.message)}${w.link && D.perms.settings ? ' <a href="#" data-gosettings>Sozlamalar</a>' : ''}</div>`)].join('') || (ro ? '' : '<div class="ok">Ziddiyat yo\'q</div>');
      box.querySelector('[data-gosettings]')?.addEventListener('click', e => { e.preventDefault(); m.close(); settingsPanel(); });
    }, 250);
  };
  if (!ro) {
    const s = ov.querySelector('[name=start]'), du = ov.querySelector('[name=dur]'), en = ov.querySelector('[name=end]');
    s.onchange = () => { en.value = toHM(Math.min(toMin(s.value) + (+du.value || 80), 24 * 60 - 5)); refresh(); };
    du.oninput = () => { if (+du.value >= 15) { en.value = toHM(Math.min(toMin(s.value) + +du.value, 24 * 60 - 5)); refresh(); } };
    en.onchange = () => { du.value = toMin(en.value) - toMin(s.value); refresh(); };
    ov.querySelectorAll('[name^=d],[name=roomId],[name=teacherId],[name=subgroup],[name=studentCount],[data-groups] input,[name=subjectId]').forEach(x => x.addEventListener('change', refresh));
    ov.querySelector('[data-groups]').addEventListener('change', () => { const c = ov.querySelector('[name=studentCount]'); if (!l && !ov.querySelector('[name=subgroup]').value) { const v = read(ov); const n = v.groupIds.map(g => M.groups.get(g)?.student_count).filter(x => x != null); if (n.length === v.groupIds.length && n.length) c.value = n.reduce((a, b) => a + b, 0); } });
  }
  if (!l && !ro && base.groupIds?.length && base.studentCount === '') { const n = base.groupIds.map(g => M.groups.get(g)?.student_count); if (n.every(x => x != null)) ov.querySelector('[name=studentCount]').value = n.reduce((a, b) => a + b, 0); }
  refresh();
  ov.querySelector('[data-del]')?.addEventListener('click', async () => {
    const a = await dlg({ title: "Darsni o'chirish", body: `<p style="margin:0">${esc(lessonLabel(l))} (${l.days.map(d => DS[d]).join(', ')} ${l.start}–${l.end}) arxivga o'tadi. Ctrl+Z bilan qaytarish mumkin.</p>`, buttons: [{ t: 'Bekor qilish', v: '' }, { t: "O'chirish", v: 'ok', cls: 'danger' }] });
    if (a.v !== 'ok') return;
    const r = await mutate('DELETE', `/api/lessons/${l.id}?version=${l.version}&action=archive`); if (!r) return;
    record({ label: lessonLabel(l), undo: [step.restore(l.id, 'undo')], redo: [step.archive(l.id, 'redo')] });
    m.close(); await reload(); draw(); toast("Dars arxivga o'tdi");
  });
  ov.querySelector('[data-ovsave]')?.addEventListener('click', async () => {
    const o = k => ov.querySelector(`[data-o="${k}"]`);
    const body = { date: o('date').value, teacherId: o('teacherId').value || null, roomId: o('roomId').value || null, start: o('start').value !== l.start || o('end').value !== l.end ? o('start').value : '', end: o('start').value !== l.start || o('end').value !== l.end ? o('end').value : '', isCancelled: o('isCancelled').checked, reason: o('reason').value };
    const r = await mutate('POST', `/api/lessons/${l.id}/overrides`, body); if (!r) return;
    m.close(); await reload(); draw(); toast('Bir martalik almashtirish saqlandi');
  });
  ov.querySelectorAll('[data-ovdel]').forEach(b => b.onclick = async () => { const r = await mutate('DELETE', `/api/lessons/${l.id}/overrides/${b.dataset.ovdel}`); if (!r) return; m.close(); await reload(); draw(); });
  ov.querySelector('[data-hist]')?.addEventListener('toggle', async e => { if (!e.target.open || e.target._ld) return; e.target._ld = 1; const r = await call('GET', `/api/schedule/history?lesson=${l.id}&limit=50`); ov.querySelector('[data-histbody]').innerHTML = r.ok ? histTable(r.j) : esc(r.j.error); });
}

// ---------------------------------------------------------------- panellar
function conflictsPanel(tab) {
  const P = D.perms;
  const daysAll = [1, 2, 3, 4, 5, 6]; if (D.conflicts.some(c => c.day === 7)) daysAll.push(7);
  let cur = tab ?? (st.view === 'day' ? wd(st.date) : 'week');
  const m = drawer({ title: 'Ziddiyatlar', sub: 'Bir sabab bitta kartaga jamlandi', body: '<div class="jx-dtabs" data-tabs></div><div data-cbody></div>',
    foot: `${P.export ? `<button class="btn" data-cexp>${ic('dl')} Eksport</button>` : ''}<span class="sp"></span><button class="btn primary" data-cshow>${ic('arrow')} Jadvalda ko'rsatish</button>` });
  const el = m.el;
  const go = (id, day) => { m.close(); st.view = 'day'; st.date = addD(monday(st.date || D.today), day - 1); draw(); const l = M.les.get(id); if (l) lessonModal(l, null, { ...l, day }); };
  const row = (l, day, extra = '') => `<div class="jx-ccr"><div><b>${esc(gCode(l))}-guruh, ${esc(subj(l.subjectId))}</b><small>${esc(rName(l.roomId))}, ${l.studentCount ?? '?'} o'quvchi · ${l.start}–${l.end}${extra}</small></div><button class="btn sm" data-go="${l.id}" data-gday="${day}">${P.edit ? "Ko'chirish" : 'Ochish'} ›</button></div>`;
  const render = () => {
    const pred = c => cur === 'week' || c.day === cur;
    const count = d => clusters(c => d === 'week' || c.day === d).length;
    el.querySelector('[data-tabs]').innerHTML = [['week', 'Hafta'], ...daysAll.map(d => [d, DS[d]])].map(([v, t]) => { const n = count(v); return `<button data-ct="${v}" class="${String(v) === String(cur) ? 'active' : ''}">${t}${n ? `<small>${n}</small>` : ''}</button>`; }).join('');
    const cl = clusters(pred);
    const warn = code => { const seen = new Set(); return D.conflicts.filter(c => c.code === code && pred(c) && !seen.has(c.lessons[0] + ':' + c.day) && seen.add(c.lessons[0] + ':' + c.day)); };
    const cap = warn('Z-04'), noT = warn('Z-05'), noCap = warn('Z-07');
    const wl = (list, label, cls, txt) => list.length ? `<details class="jx-capd ${cls}"><summary><span>${label}: ${list.length} ta dars</span><b>Ochish</b></summary><ul>${list.map(c => { const l = M.les.get(c.lessons[0]); return l ? `<li><span>${cur === 'week' ? `<b>${DS[c.day]}</b> ` : ''}${esc(gCode(l))}-guruh, ${esc(subj(l.subjectId))} · ${esc(txt(l))}</span><button class="btn sm" data-go="${l.id}" data-gday="${c.day}">Ochish</button></li>` : ''; }).join('')}</ul></details>` : '';
    el.querySelector('[data-cbody]').innerHTML = cl.map(c => `<div class="jx-cc"><div class="jx-cch">${ic('warn')}<b>${esc(c.who)}</b><span>— ${cur === 'week' ? DF[c.day] + ', ' : ''}${c.para.number}-para, ${c.lessons.length} dars</span><small>${TYPE_TXT[c.type]}</small></div>${c.lessons.map(l => row(l, c.day, c.type !== 'teacher' && l.teacherId ? ' · ' + esc(tShort(l.teacherId)) : '')).join('')}</div>`).join('')
      + wl(cap, "Sig'im yetmaydi", '', l => `${rName(l.roomId)}: ${l.studentCount}/${M.rooms.get(l.roomId)?.capacity}`)
      + wl(noT, "O'qituvchi biriktirilmagan", 'gray', l => rName(l.roomId))
      + wl(noCap, "Xona sig'imi kiritilmagan", 'gray', l => rName(l.roomId))
      || `<div class="jx-empty">${cur === 'week' ? 'Bu haftada' : DF[cur] + ' kuni'} ziddiyat yo'q</div>`;
    el.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { cur = b.dataset.ct === 'week' ? 'week' : +b.dataset.ct; render(); });
    el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go, +b.dataset.gday));
  };
  render();
  el.querySelector('[data-cshow]').onclick = () => { st.f.onlyConflicts = true; if (cur !== 'week') { st.view = 'day'; st.date = addD(monday(st.date || D.today), cur - 1); } m.close(); draw(); };
  el.querySelector('[data-cexp]')?.addEventListener('click', async () => { const prev = st.f.onlyConflicts; st.f.onlyConflicts = true; try { await exportXlsx(); } finally { st.f.onlyConflicts = prev; } });
}
function histTable(rows) {
  const val = (k, v) => v == null ? '—' : k === 'roomId' ? rName(v) : k === 'teacherId' ? (tName(v) || '—') : k === 'subjectId' ? subj(v) : k === 'groupIds' ? v.map(g => M.groups.get(g)?.code).join('-') : k === 'days' ? v.map(d => DS[d]).join(', ') : String(v);
  const NAMES = { start: 'boshlanish', end: 'tugash', roomId: 'xona', teacherId: "o'qituvchi", days: 'kunlar', subjectId: 'fan', groupIds: 'guruh', subgroup: 'kichik guruh', studentCount: "o'quvchilar" };
  const diff = r => { const a = r.old_value || {}, b = r.new_value || {}; if (r.action.startsWith('settings')) return esc(JSON.stringify(b).slice(0, 120)); if (r.action === 'override' || r.action === 'override_delete') { const o = b || a; return `${o.date} ${o.is_cancelled ? 'bekor' : [o.room_id && rName(o.room_id), o.teacher_id && tShort(o.teacher_id), o.start_time && `${o.start_time}–${o.end_time}`].filter(Boolean).join(', ')}`; } return Object.keys(NAMES).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]) && (k in a || k in b)).map(k => `${NAMES[k]}: ${esc(val(k, a[k]))} → <b>${esc(val(k, b[k]))}</b>`).join('; ') || (r.action === 'create' ? esc(`${val('groupIds', b.groupIds)} ${val('subjectId', b.subjectId)} ${b.start}–${b.end}`) : ''); };
  const when = s => { const d = new Date(String(s).replace(' ', 'T') + 'Z'); const t = new Date(d.getTime() + 5 * 3600e3).toISOString(); return `${t.slice(8, 10)}.${t.slice(5, 7)} ${t.slice(11, 16)}`; };
  return rows.length ? `<table class="tbl jx-hist"><thead><tr><th>Vaqt</th><th>Kim</th><th>Amal</th><th>Dars</th><th>O'zgarish</th><th>Sabab</th></tr></thead><tbody>${rows.map(r => { const l = M.les.get(r.lesson_id); return `<tr><td>${when(r.created_at)}</td><td>${esc(r.user_name || '')}</td><td>${ACTIONS[r.action] || (r.action.startsWith('settings') ? 'Sozlama' : r.action)}</td><td>${l ? esc(lessonLabel(l)) : r.lesson_id ? '#' + r.lesson_id : '—'}</td><td>${diff(r)}</td><td>${esc(r.reason || '')}</td></tr>`; }).join('')}</tbody></table>` : '<p class="muted">Hali o\'zgarish yo\'q</p>';
}
async function historyPanel() {
  const r = await call('GET', '/api/schedule/history?limit=300'); if (!r.ok) return toast(r.j.error, 'err');
  modal({ title: "O'zgarishlar tarixi", size: 'lg', body: histTable(r.j), footer: false });
}
function reportsPanel() {
  const wk = monday(D.today);
  const m = modal({ title: 'Hisobotlar', size: 'lg', footer: false, body: `<div class="seg" style="margin-bottom:12px"><button data-tab="eff" class="active">Xonalar samaradorligi</button><button data-tab="free">Bo'sh xona topish</button></div>
    <div data-pane="eff"><div class="jx-filters"><label>Dan <input type="date" data-ef="from" value="${wk}"></label><label>Gacha <input type="date" data-ef="to" value="${addD(wk, 5)}"></label><button class="btn primary" data-efgo>Hisoblash</button></div><div data-efout></div></div>
    <div data-pane="free" hidden><div class="jx-filters"><label>Kun <select data-fr="day">${[1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}" ${d === wd(st.date || D.today) ? 'selected' : ''}>${DF[d]}</option>`).join('')}</select></label><label>Boshlanish <input type="time" step="300" data-fr="start" value="08:30"></label><label>Tugash <input type="time" step="300" data-fr="end" value="09:50"></label><label>O'quvchilar <input type="number" min="0" data-fr="seats" value="25" style="width:80px"></label><button class="btn primary" data-frgo>Topish</button></div><div data-frout></div></div>` });
  const el = m.el;
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { el.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b)); el.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab); });
  const eff = async () => {
    const q = k => el.querySelector(`[data-ef="${k}"]`).value; const r = await call('GET', `/api/rooms/efficiency?from=${q('from')}&to=${q('to')}`); const out = el.querySelector('[data-efout]');
    if (!r.ok) { out.innerHTML = `<p class="bad">${esc(r.j.error)}</p>`; return; }
    const j = r.j; const bar = v => v == null ? '<span class="muted">—</span>' : `<div class="jx-bar"><i style="width:${Math.min(100, v)}%"></i><span>${v}%</span></div>`;
    out.innerHTML = `<p class="muted">${j.days} ish kuni, ish vaqti ${j.work}. Vaqt bo'yicha — band daqiqalar (ustma-ust darslar bir marta) ÷ ish daqiqalari; o'rin bo'yicha — o'quvchilar ÷ sig'im, darslar bo'yicha o'rtacha.${j.total.excluded.length ? ` Sig'imi kiritilmagan xonalar o'rin hisobidan chiqarildi: ${j.total.excluded.map(esc).join(', ')}.` : ''}</p>
      <table class="tbl"><thead><tr><th>Xona</th><th>Qavat</th><th>Sig'im</th><th>Darslar</th><th>Band soat</th><th>Vaqt bo'yicha</th><th>O'rin bo'yicha</th></tr></thead><tbody>${j.rooms.map(x => `<tr><td>${esc(x.name)}</td><td>${x.floor ?? '—'}</td><td>${x.capacity ?? "<span class='bad'>kiritilmagan</span>"}</td><td>${x.lessons}</td><td>${(x.busyMin / 60).toFixed(1)}</td><td>${bar(x.timePct)}</td><td>${bar(x.seatPct)}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="5">Jami</th><th>${bar(j.total.timePct)}</th><th>${bar(j.total.seatPct)}</th></tr></tfoot></table>`;
  };
  const free = async () => {
    const q = k => el.querySelector(`[data-fr="${k}"]`).value; const r = await call('GET', `/api/rooms/free?day=${q('day')}&start=${q('start')}&end=${q('end')}&seats=${q('seats')}`); const out = el.querySelector('[data-frout]');
    if (!r.ok) { out.innerHTML = `<p class="bad">${esc(r.j.error)}</p>`; return; }
    const j = r.j;
    out.innerHTML = `<h4 class="jx-h4">Bo'sh va sig'adi — ${j.free.length}</h4>${j.free.map(x => `<span class="jx-room ok">${esc(x.name)} <small>${x.unknownCapacity ? "sig'im noma'lum" : x.capacity + " o'rin"}</small></span>`).join('') || '<p class="muted">Topilmadi</p>'}
      <h4 class="jx-h4">Bo'sh, lekin kichik — ${j.small.length}</h4>${j.small.map(x => `<span class="jx-room">${esc(x.name)} <small>${x.capacity} o'rin</small></span>`).join('') || '<p class="muted">—</p>'}
      <h4 class="jx-h4">Band — ${j.busy.length}</h4><ul class="jx-clist">${j.busy.map(x => `<li><b>${esc(x.name)}</b>: ${x.lessons.map(esc).join('; ')}</li>`).join('')}</ul>`;
  };
  el.querySelector('[data-efgo]').onclick = eff; el.querySelector('[data-frgo]').onclick = free; eff();
}
async function exportXlsx() {
  const qs = new URLSearchParams({ format: 'xlsx', ...params() }); for (const [k, v] of [...qs]) if (v === '') qs.delete(k);
  try {
    const r = await fetch('/api/schedule/export?' + qs, { credentials: 'same-origin' });
    if (!r.ok) { const j = await r.json().catch(() => ({})); return toast(j.error || 'Eksportda xato', 'err'); }
    const blob = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (r.headers.get('content-disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'dars-jadvali.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Excel: ${r.headers.get('x-rows')} ta dars`);
  } catch (e) { toast(e.message, 'err'); }
}
async function printDlg() {
  const a = await dlg({ title: 'Chop etish', body: '<p style="margin:0">Joriy ko\'rinish (filtrlar bilan) albom holatda chop etiladi.</p>', buttons: [{ t: 'Bekor qilish', v: '' }, { t: 'A4', v: 'A4', cls: 'primary' }, { t: 'A3', v: 'A3', cls: 'primary' }] });
  if (!a.v) return;
  const grid = rootEl.querySelector('.jx-v, .jx-h, .jx-pt'); if (!grid) return toast("Chop etiladigan jadval yo'q", 'err');
  const pageW = a.v === 'A4' ? 1050 : 1500; const w = grid.scrollWidth; const z = Math.min(1, pageW / w);
  const title = st.view === 'day' ? `${DF[wd(st.date)]}, ${st.date}` : st.view === 'odd' ? 'Toq kunlar (Du, Chor, Ju)' : st.view === 'even' ? 'Juft kunlar (Se, Pay, Sha)' : 'Haftalik: ' + (rootEl.querySelector('[data-wid] option:checked')?.textContent || '');
  const box = document.createElement('div'); box.id = 'jx-print';
  box.innerHTML = `<h2>TOPEX TECHNIKUM — Dars jadvali</h2><p>${esc(title)} · ${esc(rootEl.querySelector('.jx-subt')?.textContent || '')}</p><div style="zoom:${z}">${grid.outerHTML}</div>`;
  const style = document.createElement('style'); style.textContent = `@page{size:${a.v} landscape;margin:8mm}`;
  document.head.appendChild(style); document.body.appendChild(box); document.body.classList.add('jx-printing');
  const done = () => { box.remove(); style.remove(); document.body.classList.remove('jx-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); setTimeout(() => window.print(), 50);
}

// ---------------------------------------------------------------- sozlamalar (faqat administrator)
function settingsPanel() {
  const m = modal({ title: 'Jadval sozlamalari', size: 'lg', footer: false, body: `<div class="seg" style="margin-bottom:12px">${[['rooms', 'Xonalar'], ['periods', 'Para vaqtlari'], ['subjects', 'Fanlar'], ['teachers', "O'qituvchilar"], ['groups', 'Guruhlar'], ['general', 'Umumiy']].map(([v, t], i) => `<button data-st="${v}" class="${i ? '' : 'active'}">${t}</button>`).join('')}</div><div data-stbody></div>` });
  const el = m.el; let tab = 'rooms';
  const save = async (url, method, body) => { const r = await call(method, url, body); if (!r.ok) { toast(r.j.error || 'Xatolik', 'err'); return false; } await reload(); draw(); toast('Saqlandi'); return true; };
  const render = () => {
    const B = el.querySelector('[data-stbody]'); const row = (cells) => `<tr>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
    const crmNote = { rooms: 'Xonalar CRM → Sozlamalar → Xonalar dan olinadi. Nom va sig\'imni o\'sha yerda o\'zgartiring.', teachers: 'O\'qituvchilar CRM → O\'qituvchilar bo\'limidan olinadi.', groups: 'Guruhlar CRM → Guruhlar bo\'limidan olinadi, o\'quvchilar soni guruhdagi o\'quvchilardan hisoblanadi.' }[tab];
    if (D.source === 'crm' && crmNote) {
      const rows = tab === 'rooms' ? D.rooms.filter(r => r.is_active).map(r => [r.name, r.floor ?? '—', r.capacity ?? "<span class='bad'>kiritilmagan</span>"]) : tab === 'teachers' ? D.teachers.filter(x => x.is_active).map(x => [x.full_name, x.phone || '—']) : D.groups.map(g => [g.code, g.student_count ?? '—']);
      const head = tab === 'rooms' ? ['Xona', 'Qavat', "Sig'im"] : tab === 'teachers' ? ['F.I.O.', 'Telefon'] : ['Guruh', "O'quvchilar"];
      B.innerHTML = `<p class="muted">${crmNote}</p><table class="tbl"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${typeof c === 'string' && c.startsWith('<span') ? c : esc(c)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="3" class="muted">Bo\'sh</td></tr>'}</tbody></table>`;
      return;
    }
    if (tab === 'rooms') B.innerHTML = `<table class="tbl jx-set"><thead><tr><th>Nomi</th><th>Qavat</th><th>Sig'im</th><th>Faol</th><th></th></tr></thead><tbody>${D.rooms.map(r => row([`<input data-k="name" value="${esc(r.name)}">`, `<input data-k="floor" type="number" value="${r.floor ?? ''}" style="width:70px">`, `<input data-k="capacity" type="number" min="1" value="${r.capacity ?? ''}" placeholder="noma'lum" style="width:90px">`, `<input data-k="is_active" type="checkbox" ${r.is_active ? 'checked' : ''}>`, `<button class="btn sm primary" data-save="rooms/${r.id}">Saqlash</button>`]).replace('<tr>', `<tr data-row>`)).join('')}<tr data-row>${['<input data-k="name" placeholder="Yangi xona">', '<input data-k="floor" type="number" style="width:70px">', '<input data-k="capacity" type="number" min="1" style="width:90px">', '<input data-k="is_active" type="checkbox" checked>', '<button class="btn sm" data-add="rooms">Qo\'shish</button>'].map(c => `<td>${c}</td>`).join('')}</tr></tbody></table>`;
    if (tab === 'subjects') B.innerHTML = `<table class="tbl jx-set"><thead><tr><th>Fan</th><th>Rang</th><th></th></tr></thead><tbody>${D.subjects.map(s => `<tr data-row><td><input data-k="name" value="${esc(s.name)}"></td><td><input data-k="color" type="color" value="${s.color || '#5272be'}"></td><td><button class="btn sm primary" data-save="subjects/${s.id}">Saqlash</button></td></tr>`).join('')}<tr data-row><td><input data-k="name" placeholder="Yangi fan"></td><td><input data-k="color" type="color" value="#5272be"></td><td><button class="btn sm" data-add="subjects">Qo'shish</button></td></tr></tbody></table>`;
    if (tab === 'teachers') B.innerHTML = `<p class="muted">O'qituvchi CRM'dagi hisobiga F.I.O. bo'yicha avtomatik bog'lanadi. Mos kelmasa — «CRM hisobi» ustunida ID kiriting.</p><table class="tbl jx-set"><thead><tr><th>F.I.O.</th><th>Telefon</th><th>Faol</th><th>CRM hisobi (ID)</th><th></th></tr></thead><tbody>${D.teachers.map(t => `<tr data-row><td><input data-k="full_name" value="${esc(t.full_name)}"></td><td><input data-k="phone" value="${esc(t.phone || '')}" style="width:140px"></td><td><input data-k="is_active" type="checkbox" ${t.is_active ? 'checked' : ''}></td><td><input data-k="crm_teacher_id" type="number" value="${t.crm_teacher_id ?? ''}" style="width:90px"></td><td><button class="btn sm primary" data-save="teachers/${t.id}">Saqlash</button></td></tr>`).join('')}<tr data-row><td><input data-k="full_name" placeholder="Yangi o'qituvchi"></td><td><input data-k="phone" style="width:140px"></td><td><input data-k="is_active" type="checkbox" checked></td><td><input data-k="crm_teacher_id" type="number" style="width:90px"></td><td><button class="btn sm" data-add="teachers">Qo'shish</button></td></tr></tbody></table>`;
    if (tab === 'groups') B.innerHTML = `<table class="tbl jx-set"><thead><tr><th>Guruh</th><th>Kurs</th><th>Smena</th><th>O'quvchilar</th><th></th></tr></thead><tbody>${D.groups.map(g => `<tr data-row><td><input data-k="code" value="${esc(g.code)}" style="width:90px"></td><td><input data-k="course" type="number" value="${g.course ?? ''}" style="width:70px"></td><td><select data-k="shift"><option value="">—</option><option value="1" ${g.shift === 1 ? 'selected' : ''}>1</option><option value="2" ${g.shift === 2 ? 'selected' : ''}>2</option></select></td><td><input data-k="student_count" type="number" value="${g.student_count ?? ''}" style="width:80px"></td><td><button class="btn sm primary" data-save="groups/${g.id}">Saqlash</button></td></tr>`).join('')}<tr data-row><td><input data-k="code" placeholder="Yangi" style="width:90px"></td><td><input data-k="course" type="number" style="width:70px"></td><td><select data-k="shift"><option value="">—</option><option value="1">1</option><option value="2">2</option></select></td><td><input data-k="student_count" type="number" style="width:80px"></td><td><button class="btn sm" data-add="groups">Qo'shish</button></td></tr></tbody></table>`;
    if (tab === 'periods') B.innerHTML = `<p class="muted">Para vaqtlari Z-06 tekshiruvida va jadval chetidagi belgilarda ishlatiladi.</p><table class="tbl jx-set" data-periods><thead><tr><th>Smena</th><th>Para</th><th>Boshlanish</th><th>Tugash</th><th></th></tr></thead><tbody>${D.periods.map(p => `<tr data-p><td><select data-k="shift"><option value="1" ${p.shift === 1 ? 'selected' : ''}>1</option><option value="2" ${p.shift === 2 ? 'selected' : ''}>2</option></select></td><td><input data-k="number" type="number" value="${p.number}" style="width:60px"></td><td><input data-k="start_time" type="time" value="${p.start_time}"></td><td><input data-k="end_time" type="time" value="${p.end_time}"></td><td><button class="btn sm" data-prm>✕</button></td></tr>`).join('')}</tbody></table><button class="btn" data-padd>+ Para</button> <button class="btn primary" data-psave>Saqlash</button>`;
    if (tab === 'general') B.innerHTML = `<div class="grid3"><label>O'quv yili boshlanishi<input type="date" data-g="term_start" value="${D.settings.term_start || ''}"><small class="muted">«O'tilgan darslar soni» shu sanadan sanaladi</small></label><label>Semestr tugashi<input type="date" data-g="term_end" value="${D.settings.term_end || ''}"><small class="muted">«Semestr» ko'rinishi shu oraliqni ko'rsatadi</small></label><label>Ish kuni boshlanishi<input type="time" data-g="work_start" value="${D.settings.work_start}"></label><label>Ish kuni tugashi<input type="time" data-g="work_end" value="${D.settings.work_end}"></label></div><button class="btn primary" data-gsave>Saqlash</button>
      <div class="jx-danger"><h4>Jadvalni to'liq tozalash</h4><p class="muted">Barcha darslar, bir martalik almashtirishlar hamda LC-UP'dan kelgan xona, zal, o'qituvchi va guruhlar o'chiriladi. Shundan keyin xona, o'qituvchi, guruh va fanlar <b>CRM'dan</b> olinadi (Sozlamalar → Xonalar va h.k.). O'zgarishlar tarixi saqlanadi. Kunlik zaxira nusxadan qaytarish mumkin.</p>
      ${D.source === 'crm' ? '<p class="ok-note">Jadval CRM rejimida: xona, o\'qituvchi, guruh va fanlar CRM\'dan olinmoqda.</p>' : ''}<button class="btn danger" data-reset>Jadvalni to'liq tozalash</button></div>`;
    const vals = tr => Object.fromEntries([...tr.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.type === 'checkbox' ? i.checked : i.value]));
    B.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => { if (await save('/api/schedule/' + b.dataset.save, 'PUT', vals(b.closest('[data-row]')))) render(); });
    B.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => { if (await save('/api/schedule/' + b.dataset.add, 'POST', vals(b.closest('[data-row]')))) render(); });
    B.querySelectorAll('[data-prm]').forEach(b => b.onclick = () => b.closest('tr').remove());
    B.querySelector('[data-padd]')?.addEventListener('click', () => { const tb = B.querySelector('[data-periods] tbody'); const n = tb.querySelectorAll('tr').length + 1; tb.insertAdjacentHTML('beforeend', `<tr data-p><td><select data-k="shift"><option value="1">1</option><option value="2" selected>2</option></select></td><td><input data-k="number" type="number" value="${n}" style="width:60px"></td><td><input data-k="start_time" type="time"></td><td><input data-k="end_time" type="time"></td><td><button class="btn sm" data-prm>✕</button></td></tr>`); tb.lastElementChild.querySelector('[data-prm]').onclick = e => e.target.closest('tr').remove(); });
    B.querySelector('[data-psave]')?.addEventListener('click', async () => { const periods = [...B.querySelectorAll('[data-p]')].map(vals); if (await save('/api/schedule/periods', 'PUT', { periods })) render(); });
    B.querySelector('[data-reset]')?.addEventListener('click', async () => {
      const a = await dlg({ title: "Jadvalni to'liq tozalash", body: `<p style="margin:0 0 8px">${D.lessons.length} ta dars va LC-UP xonalari o'chiriladi. Bu amalni Ctrl+Z bilan qaytarib bo'lmaydi.</p><p style="margin:0 0 6px">Tasdiqlash uchun <b>TOZALASH</b> deb yozing:</p><input data-required placeholder="TOZALASH">`, buttons: [{ t: 'Bekor qilish', v: '' }, { t: 'Tozalash', v: 'ok', cls: 'danger' }] });
      if (a.v !== 'ok') return;
      if (String(a.val || '').trim().toUpperCase() !== 'TOZALASH') return toast("TOZALASH so'zi noto'g'ri yozildi", 'err');
      const r = await call('POST', '/api/schedule/reset', { confirm: 'TOZALASH' });
      if (!r.ok) return toast(r.j.error || 'Xatolik', 'err');
      undoStack.length = 0; redoStack.length = 0;
      m.close(); await reload(); draw(); toast(`Jadval tozalandi: ${r.j.before.lessons} dars o'chirildi, CRM'dan ${r.j.after.rooms} ta xona olindi`);
    });
    B.querySelector('[data-gsave]')?.addEventListener('click', async () => { const body = Object.fromEntries([...B.querySelectorAll('[data-g]')].map(i => [i.dataset.g, i.value])); if (await save('/api/schedule/settings', 'PUT', body)) render(); });
  };
  el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { tab = b.dataset.st; el.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('active', x === b)); render(); });
  render();
}

// ---------------------------------------------------------------- sahifa
let keyBound = false, poll = null;
function onKey(e) {
  if (!alive() || !D?.perms.edit) return;
  if (document.querySelector('.overlay') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'я')) { e.preventDefault(); history(!e.shiftKey); }
  else if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'н')) { e.preventDefault(); history(false); }
}
export async function timetable(root) {
  rootEl = root; st._scrolled = false;
  root.innerHTML = '<div class="card muted" style="padding:30px;text-align:center">Jadval yuklanmoqda…</div>';
  try { await reload(); } catch (e) { root.innerHTML = `<div class="card bad" style="padding:20px">${esc(e.message)}</div>`; return; }
  if (!st.date) st.date = D.today;
  draw();
  if (!keyBound) { keyBound = true; document.addEventListener('keydown', onKey); }
  clearInterval(poll); // boshqa foydalanuvchilar o'zgarishlari — har 60 soniyada (tahrir paytida emas)
  poll = setInterval(async () => { if (!alive()) return clearInterval(poll); if (dragging || busy || document.querySelector('.overlay') || document.hidden || root.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) return; try { await reload(); draw(); } catch {} }, 60000);
}
