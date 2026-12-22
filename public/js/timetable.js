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
const st = { view: 'day', date: '', dir: 'v', zoom: 30, q: '', f: { teacher: '', room: '', subject: '', floor: '', shift: '', withLessons: false, onlyConflicts: false }, wk: { kind: 'group', id: '' } };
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
  const p = { mode: st.view, q: st.q.trim(), teacher: st.f.teacher, room: st.f.room, subject: st.f.subject, floor: st.f.floor, shift: st.f.shift, onlyConflicts: st.f.onlyConflicts ? '1' : '' };
  if (st.view === 'day') p.date = st.date;
  if (st.view === 'week' && st.wk.id) p[st.wk.kind] = st.wk.id;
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
  return D.lessons.filter(l => pass(l, p)).flatMap(l => l.days.map(d => ({ ...l, day: d })));
}
// F-07 (LC-UP hisobi bilan bir xil): darslar, o'quvchilar, band xonalar, o'rtacha bandlik = dars daqiqalari ÷ (faol xonalar × ish vaqti)
function stats(items) {
  const live = items.filter(l => !l.cancelled); const active = D.rooms.filter(r => r.is_active).length || 1;
  const days = live.some(l => l.shownDays) ? 3 : new Set(live.map(l => l.day ?? 0)).size || 1; const work = Math.max(1, toMin(D.settings.work_end) - toMin(D.settings.work_start));
  const mins = live.reduce((s, l) => s + (toMin(l.end) - toMin(l.start)) * (l.shownDays ? l.shownDays.length : 1), 0);
  return { lessons: live.length, students: live.reduce((s, l) => s + (Number(l.studentCount) || 0), 0), busyRooms: new Set(live.map(l => l.roomId)).size, rooms: active, occupancy: Math.round(mins / (active * work * days) * 100) };
}
const isConflict = it => it.day ? !!M.err.get(it.day)?.has(it.id) : (it.shownDays || it.days).some(d => M.err.get(d)?.has(it.id));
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
const conflictBox = j => dlg({ title: 'Saqlanmadi — ziddiyat', size: '', body: `<p style="margin:0 0 8px">${esc(j.error)}</p>${(j.conflicts || []).length > 1 ? `<ul class="jx-clist">${j.conflicts.map(c => `<li><b class="jx-code">${c.code}</b> ${esc(c.message)}</li>`).join('')}</ul>` : ''}`, buttons: [{ t: 'Tushunarli', v: 'ok', cls: 'primary' }] });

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

// ---------------------------------------------------------------- chizish
function draw() {
  if (!alive()) return;
  const P = D.perms; const p = params(); const items = viewItems(p); const s = stats(items);
  const today = D.today; if (!st.date) st.date = today;
  const wk = monday(st.date);
  const sel = (key, list, all) => `<select data-f="${key}"><option value="">${all}</option>${list.map(([v, t]) => `<option value="${v}" ${String(st.f[key]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const floors = [...new Set(D.rooms.map(r => r.floor ?? '-'))].sort();
  const roomsSorted = [...D.rooms].sort((a, b) => (a.floor ?? 99) - (b.floor ?? 99) || a.name.localeCompare(b.name, 'uz', { numeric: true }));
  const errCount = D.conflicts.filter(c => c.level === 'error').length;
  const wkList = st.wk.kind === 'group' ? D.groups.map(g => [g.id, g.code + '-guruh']) : st.wk.kind === 'teacher' ? D.teachers.map(t => [t.id, t.full_name]) : roomsSorted.map(r => [r.id, r.name]);
  if (st.view === 'week' && (!st.wk.id || !wkList.some(([v]) => String(v) === String(st.wk.id)))) st.wk.id = wkList[0] ? String(wkList[0][0]) : '';
  rootEl.innerHTML = `<div class="page-head jx-head-bar"><h2>Dars jadvali</h2>
      <div class="seg">${[['day', 'Kunlik'], ['odd', 'Toq kunlar'], ['even', 'Juft kunlar'], ['week', 'Haftalik']].map(([v, t]) => `<button data-view="${v}" class="${st.view === v ? 'active' : ''}">${t}</button>`).join('')}</div>
      <div class="sp"></div>
      ${P.edit ? `<button class="btn" data-undo title="Bekor qilish (Ctrl+Z)" ${undoStack.length ? '' : 'disabled'}>↶</button><button class="btn" data-redo title="Qayta bajarish (Ctrl+Shift+Z)" ${redoStack.length ? '' : 'disabled'}>↷</button>` : ''}
      <button class="btn ${errCount ? 'jx-bad' : ''}" data-panel="conflicts">Ziddiyatlar <b>${errCount}</b></button>
      ${P.view === 'all' ? '<button class="btn" data-panel="reports">Hisobotlar</button>' : ''}
      ${P.history ? '<button class="btn" data-panel="history">Tarix</button>' : ''}
      ${P.settings ? '<button class="btn" data-panel="settings">Sozlamalar</button>' : ''}
      ${P.export ? '<button class="btn" data-export>Excel</button>' : ''}<button class="btn" data-print>Chop etish</button>
    </div>
    <div class="card jx-tools">
      ${st.view === 'day' ? `<div class="jx-days"><button class="btn sm" data-wk="-7" title="Oldingi hafta">‹</button>${[1, 2, 3, 4, 5, 6, 7].map(d => { const dt = addD(wk, d - 1); return `<button class="jx-day ${dt === st.date ? 'active' : ''} ${dt === today ? 'today' : ''}" data-date="${dt}"><b>${DS[d]}</b><small>${ddmm(dt)}</small></button>`; }).join('')}<button class="btn sm" data-wk="7" title="Keyingi hafta">›</button><button class="btn sm" data-date="${today}">Bugun</button><input type="date" data-pick value="${st.date}"></div>` : ''}
      ${st.view === 'week' ? `<div class="jx-days"><div class="seg">${[['group', 'Guruh'], ['teacher', "O'qituvchi"], ['room', 'Xona']].map(([v, t]) => `<button data-wkind="${v}" class="${st.wk.kind === v ? 'active' : ''}">${t}</button>`).join('')}</div><select data-wid>${wkList.map(([v, t]) => `<option value="${v}" ${String(v) === String(st.wk.id) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>` : ''}
      <div class="jx-filters">
        <input type="search" data-q placeholder="Guruh, fan yoki o'qituvchi…" value="${esc(st.q)}">
        ${P.view === 'all' ? sel('teacher', D.teachers.map(t => [t.id, t.full_name]), "Barcha o'qituvchilar") : ''}
        ${sel('room', roomsSorted.map(r => [r.id, r.name]), 'Barcha xonalar')}
        ${sel('subject', D.subjects.map(x => [x.id, x.name]), 'Barcha fanlar')}
        ${sel('floor', floors.map(f => [f, f === '-' ? 'Qavatsiz (zallar)' : f + '-qavat']), 'Barcha qavatlar')}
        ${sel('shift', [[1, '1-smena'], [2, '2-smena']], 'Barcha smenalar')}
        <label class="jx-chk"><input type="checkbox" data-fc="withLessons" ${st.f.withLessons ? 'checked' : ''}> Faqat darsi bor xonalar</label>
        <label class="jx-chk"><input type="checkbox" data-fc="onlyConflicts" ${st.f.onlyConflicts ? 'checked' : ''}> Faqat ziddiyatlar</label>
        <button class="btn sm" data-clear>Tozalash</button>
        <span class="sp"></span>
        <div class="seg sm">${[['v', 'Vertikal'], ['h', 'Gorizontal']].map(([v, t]) => `<button data-dir="${v}" class="${st.dir === v ? 'active' : ''}">${t}</button>`).join('')}</div>
        <div class="seg sm">${[[15, '15 daq'], [30, '30 daq'], [60, '1 soat']].map(([v, t]) => `<button data-zoom="${v}" class="${st.zoom === v ? 'active' : ''}">${t}</button>`).join('')}</div>
      </div>
    </div>
    ${P.view === 'own' ? `<p class="muted" style="margin:8px 2px">Faqat sizning darslaringiz ko'rsatilmoqda.${D.own && !D.own.length ? " Jadvalda sizning ismingiz topilmadi — administrator o'qituvchini bog'lashi kerak." : ''}</p>` : ''}
    <div class="jx-grid-wrap">${gridHTML(items)}</div>
    <div class="jx-foot"><span><b>${s.lessons}</b> dars</span><span><b>${s.students}</b> o'quvchi</span><span><b>${s.busyRooms}</b>/${s.rooms} xona band</span><span>O'rtacha bandlik <b>${s.occupancy}%</b></span>${st.view === 'day' ? `<span class="muted">${DF[wd(st.date)]}, ${ddmm(st.date)}</span>` : ''}${P.edit ? '<span class="muted">Tahrirlash — darsni 2 marta bosing · surish va chetidan tortish mumkin · bo\'sh joyni 2 marta bosib dars qo\'shing</span>' : ''}</div>`;
  bind(items);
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
    <div class="jx-c1"><b>${esc(gCode(it))}</b>${it.subgroup ? `<span class="jx-sub">${it.subgroup}</span>` : ''}${cap ? `<span class="jx-cap" title="Sig'imdan oshgan: ${it.studentCount}/${cap}">⚠ ${it.studentCount}/${cap}</span>` : ''}${it.status === 'tekshirilsin' ? '<span class="jx-tag">tekshirilsin</span>' : ''}${it.override ? `<span class="jx-tag ov">${it.cancelled ? 'bekor' : '1 kunlik'}</span>` : ''}${days ? `<span class="jx-dt">${days}</span>` : ''}</div>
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
  const q = R.querySelector('[data-q]'); let qt; q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { st.q = q.value; draw(); const n = rootEl.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  R.querySelector('[data-clear]').onclick = () => { st.q = ''; st.f = { teacher: '', room: '', subject: '', floor: '', shift: '', withLessons: false, onlyConflicts: false }; draw(); };
  R.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { st.dir = b.dataset.dir; draw(); });
  R.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => { st.zoom = +b.dataset.zoom; draw(); });
  R.querySelector('[data-undo]')?.addEventListener('click', () => history(true));
  R.querySelector('[data-redo]')?.addEventListener('click', () => history(false));
  R.querySelectorAll('[data-panel]').forEach(b => b.onclick = () => ({ conflicts: conflictsPanel, reports: reportsPanel, history: historyPanel, settings: settingsPanel })[b.dataset.panel]());
  R.querySelector('[data-export]')?.addEventListener('click', exportXlsx);
  R.querySelector('[data-print]').onclick = printDlg;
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
  const sc = rootEl?.querySelector('[data-scroll]'); if (!sc) return;
  const top = sc.getBoundingClientRect().top; const foot = rootEl.querySelector('.jx-foot')?.offsetHeight || 40;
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
  const P = D.perms; const ro = !P.edit;
  const base = l ? { ...l } : { subjectId: '', teacherId: '', roomId: '', subgroup: '', studentCount: '', start: '08:30', end: '09:50', days: [], groupIds: [], ...pre };
  const dur = toMin(base.end) - toMin(base.start);
  const opt = (list, v, empty) => `${empty != null ? `<option value="">${empty}</option>` : ''}${list.map(([id, t]) => `<option value="${id}" ${String(id) === String(v ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}`;
  const ovs = l ? D.overrides.filter(o => o.lesson_id === l.id).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const ovDate = (() => { if (!l) return ''; if (st.view === 'day' && l.days.includes(wd(st.date))) return st.date; let d = D.today; for (let i = 0; i < 14; i++, d = addD(d, 1)) if (l.days.includes(wd(d))) return d; return D.today; })();
  const body = `<div class="jx-form ${ro ? 'ro' : ''}">
    <div class="grid2">
      <div><div class="jx-lbl">Guruh(lar) <small class="muted">— qo'shma dars uchun bir nechtasini belgilang</small></div><div class="jx-gchips" data-groups>${D.groups.map(g => `<label class="jx-gchip"><input type="checkbox" value="${g.id}" ${base.groupIds.includes(g.id) ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>${esc(g.code)}${g.student_count != null ? ` <small>${g.student_count}</small>` : ''}</span></label>`).join('')}</div></div>
      <div><label>Fan<select name="subjectId" ${ro ? 'disabled' : ''}>${opt(D.subjects.map(s => [s.id, s.name]), base.subjectId, '— tanlang —')}</select></label>
        <label>Kichik guruh<select name="subgroup" ${ro ? 'disabled' : ''}>${opt([['A', 'A'], ['B', 'B']], base.subgroup, "— bo'linmagan —")}</select></label>
        <label>O'quvchilar soni<input name="studentCount" type="number" min="0" value="${base.studentCount ?? ''}" ${ro ? 'disabled' : ''}></label></div>
    </div>
    <label>O'qituvchi<select name="teacherId" ${ro ? 'disabled' : ''}></select></label>
    <label>Xona<select name="roomId" ${ro ? 'disabled' : ''}></select></label>
    <div class="grid3"><label>Boshlanish<input name="start" type="time" step="300" value="${base.start}" ${ro ? 'disabled' : ''}></label><label>Davomiylik (daq)<input name="dur" type="number" min="15" max="300" step="5" value="${dur}" ${ro ? 'disabled' : ''}></label><label>Tugash<input name="end" type="time" step="300" value="${base.end}" ${ro ? 'disabled' : ''}></label></div>
    <div class="jx-dayschk">${[1, 2, 3, 4, 5, 6, 7].map(d => `<label><input type="checkbox" name="d${d}" ${base.days.includes(d) ? 'checked' : ''} ${ro ? 'disabled' : ''}> ${DS[d]}</label>`).join('')}</div>
    ${l ? `<p class="muted" style="margin:6px 0 0">Holat: <b>${l.status}</b>${l.passed != null ? ` · o'tilgan darslar: <b>${l.passed}</b>` : ''}${l.lcupId ? ` · LC-UP #${l.lcupId}` : ''}${l.reason ? ` · sabab: ${esc(l.reason)}` : ''}</p>` : ''}
    <div class="jx-check" data-check></div>
    ${l ? `<details class="jx-sec" ${inst?.override ? 'open' : ''}><summary>Bir martalik almashtirish (aniq sana)</summary>
      ${ovs.length ? `<ul class="jx-ovs">${ovs.map(o => `<li>${ddmm(o.date)} (${DS[wd(o.date)]}) — ${o.is_cancelled ? '<b>bekor qilingan</b>' : [o.teacher_id ? tShort(o.teacher_id) : '', o.room_id ? rName(o.room_id) : '', o.start_time ? `${o.start_time}–${o.end_time}` : ''].filter(Boolean).join(', ')} · <i>${esc(o.reason || '')}</i> ${P.edit ? `<button class="btn sm" data-ovdel="${o.id}">O'chirish</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">Almashtirish yo\'q</p>'}
      ${P.edit ? `<div class="grid3"><label>Sana<input type="date" data-o="date" value="${ovDate}"></label><label>O'qituvchi<select data-o="teacherId">${opt(D.teachers.map(t => [t.id, t.full_name]), '', "— o'zgarmaydi —")}</select></label><label>Xona<select data-o="roomId">${opt(D.rooms.filter(r => r.is_active).map(r => [r.id, r.name]), '', '— o\'zgarmaydi —')}</select></label></div>
      <div class="grid3"><label>Boshlanish<input type="time" step="300" data-o="start" value="${l.start}"></label><label>Tugash<input type="time" step="300" data-o="end" value="${l.end}"></label><label class="jx-chk" style="margin-top:22px"><input type="checkbox" data-o="isCancelled"> Dars bekor</label></div>
      <label>Sabab<input data-o="reason" placeholder="Masalan: o'qituvchi kasal"></label><button class="btn" data-ovsave>Almashtirishni saqlash</button>` : ''}</details>` : ''}
    ${l && P.history ? `<details class="jx-sec" data-hist><summary>O'zgarishlar tarixi</summary><div data-histbody class="muted">Yuklanmoqda…</div></details>` : ''}
  </div>`;
  const m = modal({ title: l ? esc(lessonLabel(l)) : 'Yangi dars', size: 'lg', body, footer: !ro, okText: 'Saqlash', extra: l && P.edit ? '<button class="btn danger" data-del style="margin-right:auto">O\'chirish (arxiv)</button>' : '',
    onOk: async (ov, close) => {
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
    } });
  const ov = m.el;
  const read = el => {
    const g = n => el.querySelector(`[name="${n}"]`);
    const days = [1, 2, 3, 4, 5, 6, 7].filter(d => g('d' + d).checked);
    const v = { groupIds: [...el.querySelectorAll('[data-groups] input:checked')].map(o => +o.value), subjectId: +g('subjectId').value || null, subgroup: g('subgroup').value, studentCount: g('studentCount').value === '' ? null : +g('studentCount').value, teacherId: +g('teacherId').value || null, roomId: +g('roomId').value || null, start: g('start').value, end: g('end').value, days };
    return v;
  };
  // band xona va o'qituvchilarni belgilash (F-14) + serverda jonli tekshiruv
  const refresh = () => {
    const v = read(ov); const others = D.lessons.filter(x => !l || x.id !== l.id);
    const busyBy = key => { const s = new Map(); for (const o of others) if (o[key] && o.days.some(d => v.days.includes(d)) && overlap(o, v)) s.set(o[key], o); return s; };
    const br = busyBy('roomId'), bt = busyBy('teacherId');
    const rs = ov.querySelector('[name=roomId]'), ts = ov.querySelector('[name=teacherId]');
    const rv = rs.value || base.roomId, tv = ts.value || base.teacherId;
    rs.innerHTML = `<option value="">— tanlang —</option>` + [...D.rooms].filter(r => r.is_active || r.id === base.roomId).sort((a, b) => a.name.localeCompare(b.name, 'uz', { numeric: true })).map(r => { const b = br.get(r.id); return `<option value="${r.id}" ${String(r.id) === String(rv) ? 'selected' : ''} ${b ? 'class="busy"' : ''}>${esc(r.name)} (${r.capacity ?? "sig'im ?"})${b ? ` — band: ${esc(gCode(b))} ${b.start}–${b.end}` : ''}</option>`; }).join('');
    ts.innerHTML = `<option value="">— biriktirilmagan —</option>` + D.teachers.filter(t => t.is_active || t.id === base.teacherId).map(t => { const b = bt.get(t.id); return `<option value="${t.id}" ${String(t.id) === String(tv) ? 'selected' : ''}>${esc(t.full_name)}${b ? ` — band: ${esc(gCode(b))} ${b.start}–${b.end}` : ''}</option>`; }).join('');
    clearTimeout(ov._ct); ov._ct = setTimeout(async () => {
      const r = await call('POST', '/api/lessons/check', { id: l?.id, lesson: read(ov) }); const box = ov.querySelector('[data-check]'); if (!box || !r.ok) return;
      const j = r.j; box.innerHTML = [...j.invalid.map(x => `<div class="bad">${esc(x)}</div>`), ...j.conflicts.map(c => `<div class="bad"><b>${c.code}</b> ${esc(c.message)}</div>`), ...j.known.map(c => `<div class="warn"><b>${c.code}</b> ${esc(c.message)} <small>(importdan qolgan, tekshirilsin)</small></div>`), ...j.warnings.map(w => `<div class="warn"><b>${w.code}</b> ${esc(w.message)}${w.link && D.perms.settings ? ' <a href="#" data-gosettings>Sozlamalar</a>' : ''}</div>`)].join('') || (ro ? '' : '<div class="ok">Ziddiyat yo\'q</div>');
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
function conflictsPanel() {
  const TYPES = { 'Z-01': "O'qituvchi bir vaqtda ikki darsda", 'Z-02': 'Xona band', 'Z-03': 'Guruh bir vaqtda ikki darsda', 'Z-04': "Sig'imdan oshgan", 'Z-05': "O'qituvchi biriktirilmagan", 'Z-07': "Xona sig'imi kiritilmagan" };
  const byDay = {}; for (const c of D.conflicts) (byDay[c.day] = byDay[c.day] || []).push(c);
  const err = D.conflicts.filter(c => c.level === 'error');
  const body = `<p class="muted" style="margin:0 0 10px">Kesishgan juftlar: o'qituvchi <b>${err.filter(c => c.code === 'Z-01').length}</b>, xona <b>${err.filter(c => c.code === 'Z-02').length}</b>, guruh <b>${err.filter(c => c.code === 'Z-03').length}</b>. Bitta juft bir necha turda sanalishi mumkin. Bosilganda karta ochiladi.</p>
    ${Object.keys(byDay).sort().map(d => { const list = byDay[d]; const codes = [...new Set(list.map(c => c.code))].sort(); return `<h4 class="jx-h4">${DF[d]} <small class="muted">${list.filter(c => c.level === 'error').length} ta ziddiyat</small></h4>${codes.map(code => { const xs = list.filter(c => c.code === code); const isErr = xs[0].level === 'error'; return `<details class="jx-cgroup ${isErr ? 'err' : 'warn'}" ${isErr ? 'open' : ''}><summary><b class="jx-code">${code}</b> ${TYPES[code] || ''} — ${xs.length}</summary><ul class="jx-clist">${xs.map(c => `<li><a href="#" data-open="${c.lessons[0]}" data-oday="${c.day}">${esc(c.message)}</a></li>`).join('')}</ul></details>`; }).join('')}`; }).join('') || '<p>Ziddiyat yo\'q</p>'}`;
  const m = modal({ title: 'Ziddiyatlar', size: 'lg', body, footer: false });
  m.el.querySelectorAll('[data-open]').forEach(a => a.onclick = e => { e.preventDefault(); m.close(); const d = +a.dataset.oday; st.view = 'day'; st.date = addD(monday(st.date || D.today), d - 1); draw(); const l = M.les.get(+a.dataset.open); if (l) lessonModal(l, null, { ...l, day: d }); });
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
  const grid = rootEl.querySelector('.jx-v, .jx-h'); if (!grid) return toast("Chop etiladigan jadval yo'q", 'err');
  const pageW = a.v === 'A4' ? 1050 : 1500; const w = grid.scrollWidth; const z = Math.min(1, pageW / w);
  const title = st.view === 'day' ? `${DF[wd(st.date)]}, ${st.date}` : st.view === 'odd' ? 'Toq kunlar (Du, Chor, Ju)' : st.view === 'even' ? 'Juft kunlar (Se, Pay, Sha)' : 'Haftalik: ' + (rootEl.querySelector('[data-wid] option:checked')?.textContent || '');
  const box = document.createElement('div'); box.id = 'jx-print';
  box.innerHTML = `<h2>TOPEX TECHNIKUM — Dars jadvali</h2><p>${esc(title)} · ${esc(rootEl.querySelector('.jx-foot').textContent.replace(/Kartani.*$/, ''))}</p><div style="zoom:${z}">${grid.outerHTML}</div>`;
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
    if (tab === 'general') B.innerHTML = `<div class="grid3"><label>O'quv yili boshlanishi<input type="date" data-g="term_start" value="${D.settings.term_start || ''}"><small class="muted">«O'tilgan darslar soni» shu sanadan sanaladi</small></label><label>Ish kuni boshlanishi<input type="time" data-g="work_start" value="${D.settings.work_start}"></label><label>Ish kuni tugashi<input type="time" data-g="work_end" value="${D.settings.work_end}"></label></div><button class="btn primary" data-gsave>Saqlash</button>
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
