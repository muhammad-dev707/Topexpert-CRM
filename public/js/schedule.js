// Dars jadvali — O'quv bo'limi. 4 ta semestr, haftalik ko'rinish (aniq sanalar bilan).
// timetable yozuvlari:
//  asosiy dars:  { sem, groupId, day, slot, courseId, sub, teacherId, roomId, from?, to? } — semestr davomida har hafta
//  bir kunlik:   { date:'YYYY-MM-DD', baseId?, cancel?, ...maydonlar } — faqat shu sanada (asosiy darsni almashtiradi)
import { S, api, load, esc, ico, by, nameOf, modal, formHTML, readForm, confirmBox, save, toast, groupSubjects, todayISO, addDays, balanceSubgroups, semesters, holidayOn, archive } from './core.js';

const WDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const SLOTS = [['08:30', '09:50'], ['10:00', '11:20'], ['11:30', '12:50'], ['13:30', '14:50'], ['15:00', '16:20'], ['16:30', '17:50'], ['18:00', '19:20'], ['19:30', '20:50'], ['21:00', '22:20']];
const COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#e0e7ff', '#ccfbf1', '#ffedd5', '#f3e8ff', '#e2e8f0', '#fee2e2'];
const DARK = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#a855f7', '#64748b', '#ef4444'];
const colorOf = cid => COLORS[(Number(cid) || 0) % COLORS.length];
const darkOf = cid => DARK[(Number(cid) || 0) % DARK.length];
const TT = () => S.data.timetable || [];
const SET = () => (S.data.settings || [])[0] || {};

const sems = semesters;
const fd = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '—';
const fdm = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const mondayOf = iso => { const d = new Date(iso + 'T00:00:00'); return addDays(iso, -((d.getDay() + 6) % 7)); };
const semOfRec = r => Number(r.sem) || 1;
const slotLabel = s => `${s}-para (${SLOTS[s - 1][0]}–${SLOTS[s - 1][1]})`;
const strip = ({ id, _archived, _archivedAt, _createdAt, createdAt, ...rest }) => rest;

// Berilgan sanadagi haqiqiy darslar: asosiy darslar + shu kunga qilingan o'zgarishlar
function lessonsOn(date, day, sem) {
  if (holidayOn(date)) return [];
  const all = TT();
  const ov = all.filter(r => r.date === date);
  const hidden = new Set(ov.map(o => o.baseId).filter(Boolean));
  const base = all.filter(r => !r.date && !r.cancel && semOfRec(r) === sem && r.day === day && (!r.from || r.from <= date) && (!r.to || date <= r.to) && !hidden.has(r.id));
  return [...base, ...ov.filter(o => !o.cancel)].filter(r => !holidayOn(date, r.groupId)); // guruhning o'z dam olishi
}
const overlap = (a1, a2, b1, b2) => (a1 || '0000') <= (b2 || '9999') && (b1 || '0000') <= (a2 || '9999');
const hit = (rec, x) => x.groupId !== rec.groupId && Number(x.slot) === Number(rec.slot) && (
  (rec.teacherId && (x.teacherId === rec.teacherId || x.teacherIdB === rec.teacherId)) ||
  (rec.teacherIdB && (x.teacherId === rec.teacherIdB || x.teacherIdB === rec.teacherIdB)) ||
  (rec.roomId && x.roomId === rec.roomId)
);
const clashOnDate = (rec, date, ignore = []) => lessonsOn(date, rec.day, rec.sem).find(x => !ignore.includes(x.id) && hit(rec, x));
const clashBase = (rec, from, to, ignore = []) => TT().find(x => !x.date && !ignore.includes(x.id) && semOfRec(x) === rec.sem && x.day === rec.day && overlap(x.from, x.to, from, to) && hit(rec, x));
const clashMsg = (c, d) => `${c.teacherId === d.teacherId ? "O'qituvchi" : 'Xona'} band: ${nameOf('groups', c.groupId)} — ${nameOf('courses', c.courseId)} (${nameOf('rooms', c.roomId)})`;

// Semestr haftalari (dushanbalar) va oylari
const weeksOf = sem => { const out = []; for (let w = mondayOf(sem.from); w <= sem.to; w = addDays(w, 7)) out.push(w); return out; };
const monthsOf = sem => { const out = []; let [y, m] = sem.from.slice(0, 7).split('-').map(Number); const end = sem.to.slice(0, 7); for (;;) { const k = `${y}-${String(m).padStart(2, '0')}`; out.push(k); if (k >= end || out.length > 24) break; m++; if (m > 12) { m = 1; y++; } } return out; };
const MONTH_FULL = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const monthName = ym => `${MONTH_FULL[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
// Oylik kalendar: har kunda shu kungi darslar (para tartibida)
function monthCal(ym, sem, semNo, key, id, mode) {
  const first = ym + '-01'; const t = todayISO();
  const start = mondayOf(first);
  const weeks = [];
  for (let w = start; w.slice(0, 7) <= ym; w = addDays(w, 7)) weeks.push(w);
  const dayCell = date => {
    if (date.slice(0, 7) !== ym) return '<td class="cal-out"></td>';
    const inSem = date >= sem.from && date <= sem.to;
    const day = WDAYS[(new Date(date + 'T00:00:00').getDay() + 6) % 7];
    const rs = inSem ? lessonsOn(date, day, semNo).filter(x => String(x[key]) === id).sort((a, b) => a.slot - b.slot || String(a.sub || '').localeCompare(String(b.sub || ''))) : [];
    const hol = holidayOn(date);
    if (hol) return `<td class="cal-hol ${date === t ? 'cal-today' : ''}"><div class="cal-d">${Number(date.slice(8))}</div><div class="hol-tag">Dam olish</div><small class="muted">${esc(hol.name)}</small></td>`;
    return `<td class="${inSem ? '' : 'cal-off'} ${date === t ? 'cal-today' : ''}"><div class="cal-d">${Number(date.slice(8))}</div>${rs.map(r => `<div class="cal-l ${r.date ? 'tt-one' : ''}" data-cal-ed="${r.id}" data-date="${date}" style="background:${colorOf(r.courseId)}" title="${esc(slotLabel(r.slot))} · ${esc(nameOf('courses', r.courseId))}${mode !== 'teacher' ? ' · ' + esc(nameOf('teachers', r.teacherId, 'fullname')) : ''}${mode !== 'room' ? ' · ' + esc(nameOf('rooms', r.roomId)) : ''}${mode !== 'group' ? ' · ' + esc(nameOf('groups', r.groupId)) : ''}"><b>${r.slot}.</b> ${esc(nameOf('courses', r.courseId))}${r.sub ? ` (${r.sub})` : ''}${mode !== 'group' ? ` <small>${esc(nameOf('groups', r.groupId))}</small>` : ''}</div>`).join('')}</td>`;
  };
  return `<h4 style="margin:14px 0 8px">${monthName(ym)}</h4><div style="overflow-x:auto"><table class="tt cal"><thead><tr>${WDAYS.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>${weeks.map(w => `<tr>${WDAYS.map((_, i) => dayCell(addDays(w, i))).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function schedule(root) {
  const t = todayISO();
  const st = { mode: 'group', id: 'all', day: Math.min(5, (new Date(t + 'T00:00:00').getDay() + 6) % 7), q: '', ft: '', fr: '', sem: Math.max(1, sems().findIndex(s => t <= s.to) + 1), week: '', view: 'week', month: '', date: '', ovv: 'line', zoom: 30, dir: 'h' };
  const fixWeek = () => { const s = sems()[st.sem - 1]; if (!st.week || st.week < mondayOf(s.from) || st.week > s.to) st.week = mondayOf(t >= s.from && t <= s.to ? t : s.from); };
  const fixMonth = () => { const ms = monthsOf(sems()[st.sem - 1]); if (!ms.includes(st.month)) st.month = ms.includes(t.slice(0, 7)) ? t.slice(0, 7) : ms[0]; };
  const draw = () => {
    const D = S.data; fixWeek(); fixMonth();
    const sem = sems()[st.sem - 1];
    const list = st.mode === 'group' ? [{ id: 'all', name: 'Barcha guruhlar' }, ...D.groups.map(g => ({ id: g.id, name: g.name }))] : st.mode === 'teacher' ? D.teachers.map(x => ({ id: x.id, name: x.fullname })) : [{ id: 'all', name: 'Barcha xonalar' }, ...D.rooms.map(r => ({ id: r.id, name: r.name }))];
    if (!st.id || !list.some(x => String(x.id) === String(st.id))) st.id = list[0] ? String(list[0].id) : '';
    const isAll = st.id === 'all';
    const key = st.mode === 'group' ? 'groupId' : st.mode === 'teacher' ? 'teacherId' : 'roomId';
    const dates = WDAYS.map((_, i) => addDays(st.week, i));
    const inSem = d => d >= sem.from && d <= sem.to;
    const cell = (di, s) => {
      const date = dates[di];
      if (!inSem(date)) return `<td class="tt-off" title="Semestrdan tashqari"></td>`;
      const hol = holidayOn(date, key === 'groupId' && !isAll ? st.id : null); if (hol) return `<td class="tt-hol" title="${esc(hol.name)}">${s === 1 ? `<div class="hol-tag">Dam olish</div><small class="muted">${esc(hol.name)}</small>` : ''}</td>`;
      const rs = lessonsOn(date, WDAYS[di], st.sem).filter(x => String(x[key]) === st.id && Number(x.slot) === s);
      const body = rs.map(r => `<div class="tt-l ${r.date ? 'tt-one' : ''}" draggable="true" data-ed="${r.id}" data-date="${date}" style="background:${colorOf(r.courseId)}"><b>${esc(nameOf('courses', r.courseId))}${r.sub ? ` <span class="badge pri">${r.sub}</span>` : ''}${r.date ? ' <span class="badge warn">shu kun</span>' : ''}</b>
        <small>${st.mode !== 'group' ? esc(nameOf('groups', r.groupId)) + ' · ' : ''}${st.mode !== 'teacher' ? (by('teachers', r.teacherId) ? esc(nameOf('teachers', r.teacherId, 'fullname')) : '<span style="color:var(--bad)">O\'qituvchi yo\'q</span>') : ''}${st.mode !== 'room' ? ' · ' + esc(nameOf('rooms', r.roomId)) : ''}</small></div>`).join('');
      const canAdd = st.mode === 'group' && (rs.length === 0 || (rs.length === 1 && rs[0].sub));
      return `<td data-drop-day="${di}" data-drop-slot="${s}">${body}${canAdd ? `<button class="tt-add" data-add="${di}|${s}" title="Dars qo'shish (butun semestrga)">+</button>` : ''}</td>`;
    };
    const semCount = TT().filter(x => !x.date && semOfRec(x) === st.sem && String(x[key]) === st.id && !x.to).length;
    root.innerHTML = `<div class="page-head"><h2>Dars jadvali</h2><div class="sp"></div>
        <button class="btn primary" data-entry>${ico('plus')} Dars qo'shish</button>
        ${st.mode === 'group' && isAll ? `<button class="btn" data-auto>Avtomatik to'ldirish</button>` : ''}
        ${st.mode === 'group' && !isAll ? `<button class="btn" data-copy>${ico('refresh')} Boshqa semestrga o'tkazish</button><button class="btn" data-auto>Avtomatik to'ldirish</button><button class="btn" data-clear style="color:var(--bad)">${ico('trash')} Tozalash</button>` : ''}
        <button class="btn" data-hols>${ico('cal')} Dam olish kunlari</button><button class="btn" data-sems>${ico('cal')} Semestr sanalari</button><button class="btn" data-print>${ico('print')} Chop etish</button></div>
      <div class="card">
        <div class="seg" style="margin-bottom:12px">${sems().map((s, i) => `<button class="btn sm ${st.sem === i + 1 ? 'primary' : ''}" data-sem="${i + 1}">${i + 1}-semestr <small style="opacity:.75">${fd(s.from)} – ${fd(s.to)}</small></button>`).join('')}</div>
        <div class="filters">
        <div class="seg">${[['group', 'Guruh'], ['teacher', "O'qituvchi"], ['room', 'Xona']].map(([v, l]) => `<button class="btn sm ${st.mode === v ? 'primary' : ''}" data-mode="${v}">${l}</button>`).join('')}</div>
        ${st.mode === 'group' && isAll ? '' : `<select data-id>${list.filter(x => !(st.mode === 'group' && x.id === 'all')).map(x => `<option value="${x.id}" ${String(x.id) === st.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`}
        ${isAll ? `<label style="display:flex;align-items:center;gap:6px">Sana: <input type="date" data-week value="${dates[st.day]}" min="${sems()[0].from}" max="${sems()[sems().length - 1].to}"></label><button class="btn sm" data-today>Bugun</button><span class="muted">${weeksOf(sem).indexOf(st.week) + 1}-hafta</span><span style="flex:1"></span><div class="seg tl-seg"><button class="btn sm ${st.ovv === 'line' ? 'primary' : ''}" data-ovv="line">${ico('list')} Xonalar · vaqt bo'yicha</button><button class="btn sm ${st.ovv === 'grid' ? 'primary' : ''}" data-ovv="grid">${ico('cal')} Paralar jadvali</button></div></div>${st.ovv === 'line' ? timelineHTML(st, dates, inSem(dates[st.day])) : overviewHTML(st, dates, inSem(dates[st.day]))}` : `
        <div class="seg">${[['week', 'Hafta'], ['month', 'Oy'], ['sem', "To'liq semestr"]].map(([v, l]) => `<button class="btn sm ${st.view === v ? 'primary' : ''}" data-view="${v}">${l}</button>`).join('')}</div>
        ${st.view === 'week' ? `<label style="display:flex;align-items:center;gap:6px">Sana: <input type="date" data-week value="${st.date && mondayOf(st.date) === st.week ? st.date : st.week}" min="${sems()[0].from}" max="${sems()[sems().length - 1].to}"></label><button class="btn sm" data-today>Bugun</button><span class="muted">${weeksOf(sem).indexOf(st.week) + 1}-hafta: ${fd(st.week)} – ${fd(addDays(st.week, 5))}</span>` : ''}
        ${st.view === 'month' ? `<select data-month>${monthsOf(sem).map(m => `<option value="${m}" ${m === st.month ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select>` : ''}
        <span class="badge pri">Haftasiga ${semCount} ta dars</span></div>
        ${st.view === 'week' ? `<div style="overflow-x:auto"><table class="tt"><thead><tr><th style="width:110px">Para</th>${WDAYS.map((d, i) => `<th class="${dates[i] === t || dates[i] === st.date ? 'tt-today' : ''}">${d}<br><small class="muted">${fdm(dates[i])}</small>${holidayOn(dates[i]) ? '<br><span class="hol-tag">Dam olish</span>' : ''}</th>`).join('')}</tr></thead>
        <tbody>${SLOTS.map(([a, b], i) => `<tr><th><b>${i + 1}-para</b><br><small class="muted">${a}–${b}</small></th>${WDAYS.map((_, di) => cell(di, i + 1)).join('')}</tr>`).join('')}</tbody></table></div>` : st.view === 'month' ? monthCal(st.month, sem, st.sem, key, st.id, st.mode) : monthsOf(sem).map(m => monthCal(m, sem, st.sem, key, st.id, st.mode)).join('')}`}
        <p class="muted" style="font-size:12px;margin:10px 0 0">«+» — dars butun ${st.sem}-semestrga, har hafta shu kun va paraga qo'yiladi. Darsni bosib o'zgartirsangiz, «faqat shu kunga» yoki «semestr oxirigacha» deb so'raladi. <span class="badge warn">shu kun</span> — faqat bitta sanada o'zgargan dars.</p></div>`;
    root.querySelectorAll('[data-sem]').forEach(b => b.onclick = () => { st.sem = Number(b.dataset.sem); st.week = ''; st.date = ''; draw(); });
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { st.mode = b.dataset.mode; st.id = ''; draw(); });
    if (root.querySelector('[data-id]')) root.querySelector('[data-id]').onchange = e => { st.id = e.target.value; draw(); };
    root.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { st.view = b.dataset.view; draw(); });
    const goDate = d => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return;
      const i = sems().findIndex(s => d >= mondayOf(s.from) && d <= s.to);
      if (i < 0) return toast("Bu sana hech bir semestrga to'g'ri kelmaydi — «Semestr sanalari»ni tekshiring", 'err');
      st.sem = i + 1; st.date = d; st.week = mondayOf(d); st.day = Math.min(5, (new Date(d + 'T00:00:00').getDay() + 6) % 7); draw();
    };
    root.querySelector('[data-week]')?.addEventListener('change', e => goDate(e.target.value));
    root.querySelector('[data-today]')?.addEventListener('click', () => goDate(t));
    root.querySelector('[data-month]')?.addEventListener('change', e => { st.month = e.target.value; draw(); });
    root.querySelectorAll('[data-cal-ed]').forEach(b => b.onclick = () => editLesson(by('timetable', b.dataset.calEd), b.dataset.date, st.sem, draw));
    root.querySelector('[data-entry]').onclick = () => entryModal({ sem: st.sem, groupId: st.mode === 'group' && st.id !== 'all' ? Number(st.id) : null, roomId: st.mode === 'room' && st.id !== 'all' ? Number(st.id) : null, teacherId: st.mode === 'teacher' ? Number(st.id) : null, day: WDAYS[st.day] }, draw);
    root.querySelector('[data-print]').onclick = () => window.print();
    root.querySelector('[data-sems]').onclick = () => semModal(draw);
    root.querySelector('[data-hols]').onclick = () => holidayModal(draw);
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const [di, slot] = b.dataset.add.split('|').map(Number); addLesson({ sem: st.sem, groupId: Number(st.id), day: WDAYS[di], slot }, draw); });
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editLesson(by('timetable', b.dataset.ed), b.dataset.date, st.sem, draw));
    // sichqoncha bilan ko'chirish: haftalikda — kun/para, umumiy ko'rinishda — para (xona rejimida xona ham)
    bindDrag(root, (td, d) => {
      const slot = Number(td.dataset.dropSlot);
      if (!isAll) { const di = Number(td.dataset.dropDay); return inSem(dates[di]) ? { date: dates[di], day: WDAYS[di], slot } : null; }
      const date = dates[st.day]; if (!inSem(date)) return null;
      const col = td.dataset.dropCol; const first = by('timetable', d.ids[0]);
      if (st.mode === 'group') { if (first && col !== String(first.groupId)) { toast("Darsni faqat o'z guruhi ustunida ko'chirish mumkin", 'err'); return null; } return { date, day: WDAYS[st.day], slot }; }
      return { date, day: WDAYS[st.day], slot, ...(col ? { roomId: Number(col) } : {}) };
    }, st.sem, draw);
    root.querySelector('[data-auto]')?.addEventListener('click', () => isAll ? confirmBox(`${st.sem}-semestr: barcha guruhlar jadvali fan soatlari bo'yicha avtomatik to'ldiriladi`, () => autoFill(null, st.sem, draw), "To'ldirish") : autoFillModal(Number(st.id), st.sem, draw));
    root.querySelectorAll('[data-ovv]').forEach(b => b.onclick = () => { st.ovv = b.dataset.ovv; draw(); });
    root.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => { st.zoom = Number(b.dataset.zoom); draw(); });
    root.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { st.dir = b.dataset.dir; draw(); });
    clearInterval(window.__tlNow);
    if (root.querySelector('[data-tl-now]')) window.__tlNow = setInterval(() => { const el = document.querySelector('[data-tl-now]'); if (!el) return clearInterval(window.__tlNow); const m = nowMin(); el.style[el.dataset.v ? 'top' : 'left'] = (m - Number(el.dataset.t0)) * Number(el.dataset.ppm) + 'px'; el.querySelector('span').textContent = new Date().toTimeString().slice(0, 5); }, 30000);
    if (isAll) {
      root.querySelectorAll('[data-oday]').forEach(b => b.onclick = () => { st.day = Number(b.dataset.oday); st.date = dates[st.day]; draw(); });
      root.querySelector('[data-ft]').onchange = e => { st.ft = e.target.value; draw(); };
      // xona tanlansa — barcha ustunlar qoladi, sahifa o'sha xonaga o'tadi va u belgilanadi
      root.querySelector('[data-fr]').onchange = e => { st.fr = e.target.value; st.goRoom = !!st.fr; draw(); };
      root.querySelectorAll('[data-ochip]').forEach(b => b.onclick = () => { st.q = st.q === b.dataset.ochip ? '' : b.dataset.ochip; draw(); });
      const qi = root.querySelector('[data-q]');
      qi.oninput = () => { st.q = qi.value; ovSearch(root, st.q, true); };
      // Enter: bitta guruh topilsa — o'sha guruhning haftalik jadvaliga o'tadi
      qi.onkeydown = e => {
        if (e.key !== 'Enter') return;
        const q = qi.value.trim().toLowerCase(); if (!q) return;
        const gs = D.groups.filter(g => String(g.name).toLowerCase().includes(q));
        const g = gs.find(x => String(x.name).toLowerCase() === q) || (gs.length === 1 ? gs[0] : null);
        if (g) { st.mode = 'group'; st.id = String(g.id); st.view = 'week'; st.q = ''; draw(); }
      };
      ovSearch(root, st.q, !!st.q);
      if (st.goRoom) { st.goRoom = false; (root.querySelector(`th.ov-sel[data-col="${st.fr}"]`) || root.querySelector('.ov-room') || root.querySelector('th.ov-freecol'))?.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'center' }); }
      if (st.q) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
    }
    root.querySelector('[data-copy]')?.addEventListener('click', () => copyModal(Number(st.id), st.sem, draw));
    root.querySelector('[data-clear]')?.addEventListener('click', () => confirmBox(`${nameOf('groups', st.id)}: ${st.sem}-semestr jadvali butunlay tozalanadi`, async () => {
      const ids = TT().filter(x => x.groupId === Number(st.id) && semOfRec(x) === st.sem).map(x => x.id);
      for (const id of ids) await api(`/api/timetable/${id}?hard=1`, 'DELETE'); await load(); toast('Tozalandi'); draw(); }, 'Tozalash'));
  };
  draw();
}

// "Barcha guruhlar / xonalar" — kunlik ko'rinish: ustunlar guruhlar (Guruh rejimi) yoki xonalar (Xona rejimi), qatorlar paralar
function overviewHTML(st, dates, inSemDay) {
  const D = S.data; const t = todayISO(); const date = dates[st.day];
  const byGroup = st.mode === 'group';
  const hol = holidayOn(date);
  if (hol) return `<div class="card empty" style="margin-top:10px"><span class="hol-tag">Dam olish</span> ${fd(date)} — <b>${esc(hol.name)}</b>. Bu kunda dars yo'q.</div>`;
  let ls = inSemDay ? lessonsOn(date, WDAYS[st.day], st.sem) : [];
  const dayAll = ls;
  if (st.ft) ls = ls.filter(x => String(x.teacherId) === st.ft || String(x.teacherIdB) === st.ft);
  const roomKey = x => by('rooms', x.roomId) ? String(x.roomId) : '';
  // ustunlar: barcha guruhlar (darsi bo'lmasa ham) yoki barcha xonalar
  const cols = byGroup ? D.groups.map(g => ({ id: String(g.id), name: g.name })) : D.rooms.map(r => ({ id: String(r.id), name: r.name }));
  if (!byGroup && ls.some(x => !roomKey(x))) cols.push({ id: '', name: 'Xonasiz' });
  const colOf = x => byGroup ? String(x.groupId) : roomKey(x);
  // xona rejimida: bir xil fan/o'qituvchi/xona/para — bitta kartochkaga (bir nechta guruh)
  const cards = {};
  for (const x of ls) {
    const k = byGroup ? String(x.id) : [x.slot, roomKey(x), x.courseId, x.teacherId, x.sub || ''].join('|');
    (cards[k] = cards[k] || { slot: Number(x.slot), col: colOf(x), items: [] }).items.push(x);
  }
  const stud = gid => (D.enrollments || []).filter(e => e.groupId === gid).length;
  const curSlot = date === t ? SLOTS.findIndex(([a, b]) => { const n = new Date().toTimeString().slice(0, 5); return n >= a && n <= b; }) + 1 : 0;
  const card = c => {
    const x = c.items[0]; const gids = [...new Set(c.items.map(i => i.groupId))];
    const gnames = gids.map(g => nameOf('groups', g));
    const course = nameOf('courses', x.courseId); const teacher = by('teachers', x.teacherId) ? nameOf('teachers', x.teacherId, 'fullname') : '';
    const room = nameOf('rooms', x.roomId);
    const n = gids.reduce((s, g) => s + stud(g), 0);
    const s = [...gnames, course, teacher, room].join(' ').toLowerCase();
    const roomHit = st.fr && roomKey(x) === st.fr;
    return `<div class="ov-card ${c.items.some(i => i.date) ? 'tt-one' : ''} ${roomHit ? 'ov-hit ov-room' : ''}" draggable="true" data-ids="${c.items.map(i => i.id).join(',')}" data-ed="${x.id}" data-date="${date}" data-s="${esc(s)}" style="--c:${darkOf(x.courseId)};background:${colorOf(x.courseId)}" title="${esc(gnames.join(', '))} · ${esc(course)} · ${esc(room)}">
      <b class="ov-t">${byGroup ? esc(course) : `${esc(gnames.join(', '))} | ${esc(course)}`}${x.sub ? ` (${x.sub})` : ''}</b>
      <span class="ov-c">${byGroup ? `${ico('home')} ${esc(room)}` : esc(course)}</span>
      ${teacher ? `<small>${ico('user')} ${esc(teacher)}</small>` : '<small style="color:var(--bad)">O\'qituvchi yo\'q</small>'}
      <small>${SLOTS[c.slot - 1][0]}–${SLOTS[c.slot - 1][1]} · ${n} o'quvchi</small></div>`;
  };
  const courseCnt = {}; dayAll.forEach(x => { courseCnt[x.courseId] = (courseCnt[x.courseId] || 0) + 1; });
  const usedRooms = new Set(dayAll.map(x => String(x.roomId)).filter(id => by('rooms', id)));
  const gset = new Set(dayAll.map(x => x.groupId));
  const busy = new Set(dayAll.map(x => x.slot + '|' + x.roomId)).size;
  const sel = c => !byGroup && st.fr && c.id === st.fr ? 'ov-sel' : '';
  // «Bo'sh xonalar»: har bir parada band bo'lmagan xonalar (o'qituvchi filtridan qat'i nazar)
  const freeMode = st.fr === 'free';
  const busyAt = slot => new Set(dayAll.filter(x => Number(x.slot) === slot).map(x => String(x.roomId)));
  const freeRooms = slot => { const b = busyAt(slot); return D.rooms.filter(r => !b.has(String(r.id))); };
  const freeCell = slot => { const fr = freeRooms(slot); return `<td class="ov-freecell"><div class="ov-freen">${fr.length} / ${D.rooms.length} bo'sh</div>${fr.map(r => `<span class="ov-fchip">${esc(r.name)}</span>`).join('') || '<span class="muted">Hammasi band</span>'}</td>`; };
  const emptyCell = (c, slot) => freeMode && !byGroup && c.id && !busyAt(slot).has(c.id) ? '<span class="ov-free">Bo\'sh</span>' : '';
  return `<div class="ov-days">${WDAYS.map((d, i) => `<button class="${i === st.day ? 'on' : ''}" data-oday="${i}">${d}<small>${fdm(dates[i])}</small></button>`).join('')}</div>
    <div class="filters" style="margin-top:10px">
      <input type="search" data-q value="${esc(st.q)}" placeholder="Guruh, fan yoki o'qituvchi qidirish..." style="min-width:260px">
      <select data-ft><option value="">Barcha o'qituvchilar</option>${D.teachers.map(x => `<option value="${x.id}" ${String(x.id) === st.ft ? 'selected' : ''}>${esc(x.fullname)}</option>`).join('')}</select>
      <select data-fr><option value="">Barcha xonalar</option><option value="free" ${freeMode ? 'selected' : ''}>Bo'sh xonalar</option>${D.rooms.map(r => `<option value="${r.id}" ${String(r.id) === st.fr ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
      <span class="muted" data-qinfo></span></div>
    ${Object.keys(courseCnt).length ? `<div class="ov-legend"><span class="muted">Kurslar:</span>${Object.entries(courseCnt).map(([cid, n]) => { const nm = nameOf('courses', cid); return `<button class="ov-chip" data-ochip="${esc(nm)}"><i style="background:${darkOf(cid)}"></i>${esc(nm)} <small>${n}</small></button>`; }).join('')}</div>` : ''}
    ${!inSemDay ? '<p class="muted">Bu kun semestrdan tashqarida.</p>' : ''}
    <div class="ov-wrap"><table class="ov"><thead><tr><th class="ov-time">Vaqt</th>${freeMode ? '<th class="ov-freecol">Bo\'sh xonalar</th>' : ''}${cols.map(c => `<th class="${sel(c)}" data-col="${c.id}" data-s="${esc(String(c.name).toLowerCase())}">${esc(c.name)}</th>`).join('')}</tr></thead>
    <tbody>${SLOTS.map(([a, b], i) => `<tr class="${curSlot === i + 1 ? 'ov-now' : ''}"><th class="ov-time"><b>${i + 1}-para</b><small>${a}–${b}</small></th>${freeMode ? freeCell(i + 1) : ''}${cols.map(c => { const inner = Object.values(cards).filter(k => k.slot === i + 1 && k.col === c.id).map(card).join(''); return `<td class="${sel(c)}" data-drop-slot="${i + 1}" data-drop-col="${c.id}">${inner || emptyCell(c, i + 1)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="ov-foot"><b>${gset.size}</b> / ${D.groups.length} guruhda dars bor · <b>${[...gset].reduce((s, g) => s + stud(g), 0)}</b> o'quvchi · <b>${usedRooms.size}</b> / ${D.rooms.length} xona band · o'rtacha bandlik <b>${D.rooms.length ? Math.round(busy / (D.rooms.length * SLOTS.length) * 100) : 0}%</b></div>`;
}
// Vaqt chizig'i: qatorlar — xonalar, gorizontal o'q — vaqt (para soatlari bo'yicha), kartochka — dars
const toMin = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function timelineHTML(st, dates, inSemDay) {
  const D = S.data; const t = todayISO(); const date = dates[st.day];
  const hol = holidayOn(date);
  const days = `<div class="ov-days">${WDAYS.map((d, i) => `<button class="${i === st.day ? 'on' : ''}" data-oday="${i}">${d}<small>${fdm(dates[i])}</small></button>`).join('')}</div>`;
  if (hol) return days + `<div class="card empty" style="margin-top:10px"><span class="hol-tag">Dam olish</span> ${fd(date)} — <b>${esc(hol.name)}</b>. Bu kunda dars yo'q.</div>`;
  const dayAll = inSemDay ? lessonsOn(date, WDAYS[st.day], st.sem) : [];
  let ls = dayAll;
  if (st.ft) ls = ls.filter(x => String(x.teacherId) === st.ft || String(x.teacherIdB) === st.ft);
  const roomKey = x => by('rooms', x.roomId) ? String(x.roomId) : '';
  // bir xil para / xona / fan / o'qituvchi — bitta kartochka (bir nechta guruh birga)
  const cards = {};
  for (const x of ls) { const k = [x.slot, roomKey(x), x.courseId, x.teacherId, x.sub || ''].join('|'); (cards[k] = cards[k] || { slot: Number(x.slot), room: roomKey(x), items: [] }).items.push(x); }
  let rows = D.rooms.map(r => ({ id: String(r.id), name: r.name }));
  if (Object.values(cards).some(c => !c.room)) rows.push({ id: '', name: 'Xonasiz' });
  if (st.fr && st.fr !== 'free') rows = rows.filter(r => r.id === st.fr);
  const busyRoom = new Set(dayAll.map(roomKey).filter(Boolean));
  if (st.fr === 'free') rows = rows.filter(r => r.id && !busyRoom.has(r.id) || r.id && SLOTS.some((_, i) => !dayAll.some(x => Number(x.slot) === i + 1 && roomKey(x) === r.id)));
  // vaqt oralig'i: 08:00 dan, eng kech darsgacha (kamida 18:00)
  const used = Object.values(cards).map(c => SLOTS[c.slot - 1]).filter(Boolean);
  const t0 = Math.min(8 * 60, ...used.map(([a]) => Math.floor(toMin(a) / 60) * 60));
  const t1 = Math.max(18 * 60, ...used.map(([, b]) => Math.ceil(toMin(b) / 60) * 60));
  const V = st.dir === 'v';
  const step = st.zoom || 30, colW = V ? (step === 15 ? 26 : step === 60 ? 64 : 40) : (step === 15 ? 46 : step === 60 ? 96 : 64), ppm = colW / step, W = (t1 - t0) * ppm;
  // paralar (vaqt o'qi ustida / yonida): 1-para 08:30–09:50 ...
  const paras = SLOTS.map(([a, b], i) => ({ n: i + 1, a, b, s: toMin(a), e: toMin(b) })).filter(p => p.s >= t0 && p.e <= t1);
  const ticks = []; for (let m = t0; m <= t1; m += step) ticks.push(m);
  const stud = gid => (D.enrollments || []).filter(e => e.groupId === gid).length;
  const card = c => {
    const x = c.items[0]; const gids = [...new Set(c.items.map(i => i.groupId))];
    const gnames = gids.map(g => nameOf('groups', g)); const course = nameOf('courses', x.courseId);
    const teacher = by('teachers', x.teacherId) ? nameOf('teachers', x.teacherId, 'fullname') : '';
    const [a, b] = SLOTS[c.slot - 1] || ['08:30', '09:50'];
    const left = (toMin(a) - t0) * ppm, width = (toMin(b) - toMin(a)) * ppm - 6;
    const n = gids.reduce((s2, g) => s2 + stud(g), 0);
    const ss = [...gnames, course, teacher, nameOf('rooms', x.roomId)].join(' ').toLowerCase();
    const pos = V ? `top:${left + 2}px;height:${width + 2}px;left:calc(${c.lane} * (100% / ${c.nl}) + 4px);width:calc(100% / ${c.nl} - 8px);` : `left:${left}px;width:${width}px;top:calc(${c.lane} * var(--tl-lane) + 6px);`;
    return `<div class="ov-card tl-card ${V ? 'tl-v' : ''} ${c.items.some(i => i.date) ? 'tt-one' : ''}" data-ed="${x.id}" data-date="${date}" data-s="${esc(ss)}" style="${pos}--c:${darkOf(x.courseId)};background:${colorOf(x.courseId)}" title="${esc(gnames.join(', '))} · ${esc(course)} · ${a}–${b}">
      <b class="tl-t">${esc(gnames.join(', '))} | ${esc(course)}${x.sub ? ' ' + x.sub : ''}</b>
      <span class="tl-c">${esc(course)}</span>
      ${teacher ? `<small class="tl-tch">${ico('user')} ${esc(teacher)}</small>` : '<small style="color:var(--bad)">O\'qituvchi yo\'q</small>'}
      <div class="tl-ft"><small>${a}–${b}</small><small>${ico('users')} ${n}</small></div></div>`;
  };
  const rowHTML = r => {
    const cs = Object.values(cards).filter(c => c.room === r.id).sort((p, q) => p.slot - q.slot);
    // bir xonada bir vaqtda ikki dars bo'lsa — ustma-ust emas, alohida qatorchaga (to'qnashuv)
    const lanes = []; for (const c of cs) { let l = 0; while ((lanes[l] || []).includes(c.slot)) l++; (lanes[l] = lanes[l] || []).push(c.slot); c.lane = l; }
    const nl = Math.max(1, lanes.length); cs.forEach(c => (c.nl = nl));
    return `<div class="tl-row ${nl > 1 ? 'tl-clash' : ''}" style="--tl-n:${nl}"><div class="tl-room" title="${esc(r.name)}">${esc(r.name)}${nl > 1 ? '<small>to\'qnashuv</small>' : ''}</div><div class="tl-track" style="width:${W}px">${cs.map(card).join('')}</div></div>`;
  };
  const courseCnt = {}; dayAll.forEach(x => { courseCnt[x.courseId] = (courseCnt[x.courseId] || 0) + 1; });
  const gset = new Set(dayAll.map(x => x.groupId));
  const busy = new Set(dayAll.map(x => x.slot + '|' + x.roomId)).size;
  const nm = nowMin(), showNow = date === t && nm >= t0 && nm <= t1;
  const colHTML = r => {
    const cs = Object.values(cards).filter(c => c.room === r.id).sort((p, q) => p.slot - q.slot);
    const lanes = []; for (const c of cs) { let l = 0; while ((lanes[l] || []).includes(c.slot)) l++; (lanes[l] = lanes[l] || []).push(c.slot); c.lane = l; }
    const nl = Math.max(1, lanes.length); cs.forEach(c => (c.nl = nl));
    return { head: `<div class="tlv-h ${nl > 1 ? 'tl-clash' : ''}" style="--tl-n:${nl}" title="${esc(r.name)}">${esc(r.name)}${nl > 1 ? '<small>to\'qnashuv</small>' : ''}</div>`, body: `<div class="tlv-col ${nl > 1 ? 'tl-clash' : ''}" style="--tl-n:${nl}">${cs.map(card).join('')}</div>` };
  };
  const vertical = () => { const cols = rows.map(colHTML); return `<div class="tl-wrap"><div class="tlv" style="--tl-h:${W}px">
      <div class="tlv-head"><div class="tlv-corner">Para / vaqt</div>${cols.map(c => c.head).join('')}</div>
      <div class="tlv-body"><div class="tlv-time" style="height:${W}px">${paras.map(p => `<div class="tlv-para" style="top:${(p.s - t0) * ppm}px;height:${(p.e - p.s) * ppm}px"><b>${p.n}-para</b><small>${p.a}</small><small>${p.b}</small></div>`).join('')}${ticks.map(m => `<span class="${m % 60 ? '' : 'h'}" style="top:${(m - t0) * ppm}px">${hm(m)}</span>`).join('')}</div>
        <div class="tlv-cols" style="height:${W}px">${ticks.map(m => `<i class="${m % 60 ? '' : 'h'}" style="top:${(m - t0) * ppm}px"></i>`).join('')}${paras.map(p => `<i class="p" style="top:${(p.s - t0) * ppm}px"></i>`).join('')}
          ${showNow ? `<div class="tl-now tlv-now" data-tl-now data-v="1" data-t0="${t0}" data-ppm="${ppm}" style="top:${(nm - t0) * ppm}px"><span>${hm(nm)}</span></div>` : ''}${cols.map(c => c.body).join('') || '<div class="empty">Xona topilmadi</div>'}</div></div>
    </div></div>`; };
  return days + `
    <div class="filters" style="margin-top:10px">
      <input type="search" data-q value="${esc(st.q)}" placeholder="Guruh, fan yoki o'qituvchi..." style="min-width:240px">
      <select data-ft><option value="">Barcha o'qituvchilar</option>${D.teachers.map(x => `<option value="${x.id}" ${String(x.id) === st.ft ? 'selected' : ''}>${esc(x.fullname)}</option>`).join('')}</select>
      <select data-fr><option value="">Barcha xonalar</option><option value="free" ${st.fr === 'free' ? 'selected' : ''}>Bo'sh joyi bor xonalar</option>${D.rooms.map(r => `<option value="${r.id}" ${String(r.id) === st.fr ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
      <span class="muted" data-qinfo></span><span style="flex:1"></span>
      <div class="seg tl-zoom">${[['h', 'Gorizontal'], ['v', 'Vertikal']].map(([d, l]) => `<button class="btn sm ${(st.dir || 'h') === d ? 'primary' : ''}" data-dir="${d}">${l}</button>`).join('')}</div>
      <div class="seg tl-zoom">${[[15, '15 daq'], [30, '30 daq'], [60, '1 soat']].map(([z, l]) => `<button class="btn sm ${step === z ? 'primary' : ''}" data-zoom="${z}">${l}</button>`).join('')}</div></div>
    ${Object.keys(courseCnt).length ? `<div class="ov-legend"><span class="muted">Kurslar:</span>${Object.entries(courseCnt).map(([cid, n]) => { const cn = nameOf('courses', cid); return `<button class="ov-chip" data-ochip="${esc(cn)}"><i style="background:${darkOf(cid)}"></i>${esc(cn)} <small>${n}</small></button>`; }).join('')}</div>` : ''}
    ${!inSemDay ? '<p class="muted">Bu kun semestrdan tashqarida.</p>' : ''}
    ${V ? vertical() : `<div class="tl-wrap"><div class="tl" style="--tl-w:${W}px">
      <div class="tl-head"><div class="tl-room tl-corner">Xona / vaqt</div><div><div class="tl-paras" style="width:${W}px">${paras.map(p => `<div style="left:${(p.s - t0) * ppm}px;width:${(p.e - p.s) * ppm}px" title="${p.a}–${p.b}"><b>${p.n}-para</b> <small>${p.a}–${p.b}</small></div>`).join('')}</div><div class="tl-axis" style="width:${W}px">${ticks.map(m => `<span class="${m % 60 ? '' : 'h'}" style="left:${(m - t0) * ppm}px">${hm(m)}</span>`).join('')}</div></div></div>
      <div class="tl-body"><div class="tl-grid" style="width:${W}px">${ticks.map(m => `<i class="${m % 60 ? '' : 'h'}" style="left:${(m - t0) * ppm}px"></i>`).join('')}</div>
        ${showNow ? `<div class="tl-now" data-tl-now data-t0="${t0}" data-ppm="${ppm}" style="left:${(nm - t0) * ppm}px"><span>${hm(nm)}</span></div>` : ''}
        ${rows.map(rowHTML).join('') || '<div class="empty">Xona topilmadi</div>'}</div>
    </div></div>`}
    <div class="ov-foot"><b>${gset.size}</b> guruh · <b>${[...gset].reduce((s2, g) => s2 + stud(g), 0)}</b> o'quvchi · <b>${busyRoom.size}</b> / ${D.rooms.length} xona band · o'rtacha bandlik <b>${D.rooms.length ? Math.round(busy / (D.rooms.length * SLOTS.length) * 100) : 0}%</b><span style="float:right">Darsni bosing — o'zgartirish yoki ko'chirish</span></div>`;
}
// Qidiruv: mos ustun (guruh/xona) va kartochkalar ajratiladi, birinchisiga scroll qilinadi
function ovSearch(root, q, scroll) {
  q = (q || '').trim().toLowerCase();
  const table = root.querySelector('.ov');
  const ths = table ? [...table.querySelectorAll('thead th[data-col]')] : [];
  const colHits = ths.filter(th => q && th.dataset.s.includes(q));
  const idx = new Set(colHits.map(th => th.cellIndex));
  table?.querySelectorAll('tr').forEach(tr => [...tr.children].forEach((c, i) => { if (i) c.classList.toggle('ov-qcol', idx.has(i)); }));
  const cards = [...root.querySelectorAll('.ov-card')];
  const hits = cards.filter(c => q && c.dataset.s.includes(q));
  cards.forEach(c => { if (c.classList.contains('ov-room')) return; c.classList.toggle('ov-hit', hits.includes(c)); c.classList.toggle('ov-dim', !!q && !hits.includes(c)); });
  const info = root.querySelector('[data-qinfo]');
  if (info) info.textContent = q ? (colHits.length || hits.length ? `${colHits.length ? colHits.length + ' ta ustun, ' : ''}${hits.length} ta dars topildi · Enter — guruh haftalik jadvali` : 'Topilmadi') : '';
  const target = colHits[0] || hits[0];
  if (scroll && target) target.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'center' });
}

// Drag & drop: kartochka (data-ed / data-ids) → katak (td[data-drop-slot]); resolve(td, drag) → { date, day, slot, roomId? }
function bindDrag(root, resolve, sem, after) {
  let drag = null;
  const clear = () => root.querySelectorAll('.drop-over').forEach(x => x.classList.remove('drop-over'));
  root.querySelectorAll('[draggable="true"][data-ed]').forEach(el => {
    el.addEventListener('dragstart', e => {
      drag = { ids: (el.dataset.ids || el.dataset.ed).split(',').map(Number), date: el.dataset.date };
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', el.dataset.ed);
      setTimeout(() => el.classList.add('dragging'));
    });
    el.addEventListener('dragend', () => { el.classList.remove('dragging'); clear(); drag = null; });
  });
  root.querySelectorAll('td[data-drop-slot]').forEach(td => {
    td.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (!td.classList.contains('drop-over')) { clear(); td.classList.add('drop-over'); } });
    td.addEventListener('dragleave', e => { if (!td.contains(e.relatedTarget)) td.classList.remove('drop-over'); });
    td.addEventListener('drop', e => {
      e.preventDefault(); clear(); if (!drag) return;
      const d = drag; drag = null;
      const items = d.ids.map(id => by('timetable', id)).filter(Boolean);
      const to = items.length && resolve(td, d);
      if (to) moveLesson(items, d.date, to, sem, after);
    });
  });
}

// Ko'chirishni tasdiqlash: "Rostdan ham ko'chirmoqchimisiz?" — faqat shu kunga / semestr oxirigacha
function moveLesson(items, fromDate, to, sem, after) {
  const r0 = items[0];
  const roomChange = to.roomId != null && Number(to.roomId) !== Number(r0.roomId);
  if (Number(r0.slot) === to.slot && r0.day === to.day && fromDate === to.date && !roomChange) return;
  const patch = { day: to.day, slot: to.slot, ...(roomChange ? { roomId: to.roomId } : {}) };
  const ignore = items.flatMap(x => [x.id, x.baseId].filter(Boolean));
  const allOne = items.every(x => x.date);
  const gnames = [...new Set(items.map(x => nameOf('groups', x.groupId)))].join(', ');
  const where = (day, date, slot, roomId) => `${day}, ${fd(date)} · ${slot}-para (${SLOTS[slot - 1][0]}–${SLOTS[slot - 1][1]}) · ${esc(nameOf('rooms', roomId))}`;
  const groupBusyOn = x => lessonsOn(to.date, to.day, sem).find(y => !ignore.includes(y.id) && y.groupId === x.groupId && Number(y.slot) === to.slot && (!x.sub || !y.sub || y.sub === x.sub));
  const btn = (k, txt, cls = '') => `<button class="btn ${cls}" data-act="${k}">${txt}</button>`;
  modal({ title: "Darsni ko'chirish", footer: false,
    body: `<p style="margin-top:0;font-size:15px"><b>Rostdan ham darsni ko'chirmoqchimisiz?</b></p>
      <div class="mv-box"><div><b>${esc(gnames)}</b> — ${esc(nameOf('courses', r0.courseId))}${r0.sub ? ` (${r0.sub})` : ''}</div>
        <div class="mv-from">${where(r0.day, fromDate, Number(r0.slot), r0.roomId)}</div>
        <div class="mv-arrow">↓</div>
        <div class="mv-to">${where(to.day, to.date, to.slot, roomChange ? to.roomId : r0.roomId)}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">${allOne
        ? btn('one', "Ha, ko'chirish", 'primary')
        : btn('one', `Ha, faqat ${fd(to.date)} kuni`, 'primary') + btn('rest', `Ha, ${fd(fromDate)} dan semestr oxirigacha`, 'ok')}${btn('no', "Yo'q, bekor qilish")}</div>`,
    onMount: (ov, close) => {
      ov.querySelector('[data-act="no"]').onclick = () => close();
      const act = (k, fn) => ov.querySelector(`[data-act="${k}"]`)?.addEventListener('click', async () => {
        try { await fn(); } catch (e) { return toast(e.message, 'err'); }
        await load(); close(); after();
      });
      act('one', async () => {
        // avval hammasini tekshiramiz, keyin yozamiz
        for (const x of items) {
          const d = { ...x, ...patch, sem };
          if (groupBusyOn(x)) throw new Error(`${nameOf('groups', x.groupId)}: bu vaqtda boshqa dars bor`);
          const c = clashOnDate(d, to.date, ignore); if (c) throw new Error(clashMsg(c, d));
        }
        for (const x of items) {
          if (x.date) await api(`/api/timetable/${x.id}`, 'PUT', { ...x, ...patch, date: to.date });
          else if (to.date === fromDate) await api('/api/timetable', 'POST', { ...strip(x), ...patch, sem, date: to.date, baseId: x.id, from: null, to: null });
          else {
            await api('/api/timetable', 'POST', { sem, groupId: x.groupId, day: x.day, slot: x.slot, courseId: x.courseId, teacherId: x.teacherId, roomId: x.roomId, sub: x.sub, date: fromDate, baseId: x.id, cancel: true });
            await api('/api/timetable', 'POST', { ...strip(x), ...patch, sem, date: to.date, from: null, to: null });
          }
        }
        toast(`Dars faqat ${fd(to.date)} kuni ko'chirildi`, 'ok');
      });
      act('rest', async () => {
        const semStart = sems()[sem - 1].from;
        for (const x of items) {
          const d = { ...x, ...patch };
          if (sameCellBusy({ ...d, from: fromDate }, ignore)) throw new Error(`${nameOf('groups', x.groupId)}: bu vaqtda boshqa dars bor`);
          const c = clashBase(d, fromDate, x.to, ignore); if (c) throw new Error(clashMsg(c, d));
        }
        for (const x of items) {
          const d = { ...x, ...patch };
          if (fromDate <= (x.from || semStart)) await api(`/api/timetable/${x.id}`, 'PUT', d);
          else { await api(`/api/timetable/${x.id}`, 'PUT', { ...x, to: addDays(fromDate, -1) }); await api('/api/timetable', 'POST', { ...strip(d), from: fromDate, to: x.to || null }); }
        }
        toast(`Dars ${fd(fromDate)} dan semestr oxirigacha ko'chirildi`, 'ok');
      });
    } });
}

function lessonFields(groupId, withSlot) {
  const subs = groupSubjects(groupId);
  const courseOpts = (subs.length ? subs.map(x => x.courseId) : S.data.courses.map(c => c.id)).map(id => ({ value: id, label: nameOf('courses', id) }));
  return { subs, courseOpts, F: [
    { key: 'courseId', label: 'Fan', type: 'select', options: courseOpts, numeric: true, required: true },
    { key: 'sub', label: 'Kichik guruh (A/B fanlar uchun)', type: 'select', options: [{ value: 'A', label: 'A guruh' }, { value: 'B', label: 'B guruh' }], placeholder: 'Butun sinf' },
    { key: 'teacherId', label: "O'qituvchi", type: 'select', ref: 'teachers', refLabel: 'fullname', required: true },
    { key: 'roomId', label: 'Xona', type: 'select', ref: 'rooms', required: true },
    ...(withSlot ? [{ key: 'slot', label: 'Para', type: 'select', numeric: true, options: SLOTS.map((_, i) => ({ value: i + 1, label: slotLabel(i + 1) })), required: true }] : []),
  ] };
}
// fan tanlansa — o'qituvchi guruhdagi fan biriktiruvidan qo'yiladi
function syncTeacher(ov, subs) {
  const sync = () => { const cs = subs.find(x => String(x.courseId) === ov.querySelector('#f_courseId').value); if (!cs) return; const sb = ov.querySelector('#f_sub').value; const tid = cs.split && sb === 'B' ? cs.teacherIdB : cs.teacherId; if (tid) ov.querySelector('#f_teacherId').value = tid; };
  ov.querySelector('#f_courseId').addEventListener('change', sync); ov.querySelector('#f_sub').addEventListener('change', sync); return sync;
}
function sameCellBusy(rec, ignore = []) {
  const same = TT().filter(x => !x.date && !ignore.includes(x.id) && x.groupId === rec.groupId && semOfRec(x) === rec.sem && x.day === rec.day && Number(x.slot) === Number(rec.slot) && overlap(x.from, x.to, rec.from, rec.to));
  return same.length && (!rec.sub || same.some(x => !x.sub || x.sub === rec.sub));
}

// Yangi dars — butun semestrga
function addLesson(rec, after) {
  const g = by('groups', rec.groupId); const { subs, courseOpts, F } = lessonFields(rec.groupId, false);
  const fields = [...F,
    { key: 'allWeek', label: 'Barcha dars kunlariga qo\'llash (Dushanba–Shanba)', type: 'checkbox', full: true, default: true },
    { key: 'allGroups', label: 'Barcha guruhlarga qo\'llash', type: 'checkbox', full: true, default: true }];
  modal({ title: `${esc(g?.name || '')} — ${rec.day}, ${slotLabel(rec.slot)}`, okText: "Semestrga qo'shish",
    body: `<p class="muted" style="margin-top:0">Tanlangan dars <b>${rec.sem}-semestr</b> davomida avtomatik takrorlanadi.</p>` + formHTML(fields, { roomId: g?.roomId, courseId: courseOpts[0]?.value, allWeek: true, allGroups: true }),
    onMount: ov => syncTeacher(ov, subs)(),
    onOk: async ov => {
      const form = readForm(ov, fields);
      const allWeek = form.allWeek;
      const allGroups = form.allGroups;
      delete form.allWeek;
      delete form.allGroups;
      const days = allWeek ? WDAYS : [rec.day];
      const groups = allGroups ? S.data.groups.map(group => group.id) : [rec.groupId];
      const records = [];

      for (const groupId of groups) {
        for (const day of days) records.push({ ...rec, ...form, groupId, day });
      }

      let added = 0;
      let skipped = 0;
      for (const d of records) {
        if (sameCellBusy(d)) { skipped++; continue; }
        const c = clashBase(d, null, null); if (c) { skipped++; continue; }
        await save('timetable', d);
        added++;
      }
      toast(`${added} ta dars qo\'shildi${skipped ? `, ${skipped} tasi band yoki toqnashgan uchun qo\'shilmadi` : ''}`, added ? 'ok' : 'err'); after();
    } });
}

// Dars kiritish: guruh, semestr, kunlar, para, fan, o'qituvchi, xona tanlanadi; band yoki to'qnashgan kataklar o'tkazib yuboriladi
function entryModal(pre, after) {
  const D = S.data; if (!D.groups.length) return toast("Avval guruh qo'shing", 'err');
  const opt = (arr, val, lab, sel) => arr.map(x => `<option value="${x[val]}" ${String(x[val]) === String(sel ?? '') ? 'selected' : ''}>${esc(lab(x))}</option>`).join('');
  const gid0 = pre.groupId || D.groups[0].id;
  const body = `<div class="form-grid">
    <div class="fld"><label>Guruh *</label><select data-e="groupId">${opt(D.groups, 'id', g => g.name, gid0)}</select></div>
    <div class="fld"><label>Semestr *</label><select data-e="sem">${sems().map((s, i) => `<option value="${i + 1}" ${pre.sem === i + 1 ? 'selected' : ''}>${i + 1}-semestr (${fd(s.from)} – ${fd(s.to)})</option>`).join('')}</select></div>
    <div class="fld full"><label>Kunlar *</label><div style="display:flex;flex-wrap:wrap;gap:6px 14px">${WDAYS.map(d => `<label style="display:flex;align-items:center;gap:5px;font-weight:400"><input type="checkbox" data-day="${d}" ${d === pre.day ? 'checked' : ''}> ${d}</label>`).join('')}</div></div>
    <div class="fld"><label>Para *</label><select data-e="slot">${SLOTS.map((_, i) => `<option value="${i + 1}">${slotLabel(i + 1)}</option>`).join('')}</select></div>
    <div class="fld"><label>Fan *</label><select data-e="courseId"></select></div>
    <div class="fld"><label>Kichik guruh</label><select data-e="sub"><option value="">Butun sinf</option><option value="A">A guruh</option><option value="B">B guruh</option></select></div>
    <div class="fld"><label>O'qituvchi *</label><select data-e="teacherId"><option value="">— tanlang —</option>${opt(D.teachers, 'id', x => x.fullname, pre.teacherId)}</select></div>
    <div class="fld"><label>Xona *</label><select data-e="roomId"><option value="">— tanlang —</option>${opt(D.rooms, 'id', r => r.name, pre.roomId)}</select></div>
    </div><p class="muted" style="font-size:12px;margin:8px 0 0">Dars tanlangan semestr davomida har hafta shu kun va parada takrorlanadi. Guruh, o'qituvchi yoki xona band bo'lgan kunlar qo'shilmaydi.</p>`;
  modal({ title: "Dars qo'shish", okText: "Qo'shish", body, onMount: ov => {
    const $ = k => ov.querySelector(`[data-e="${k}"]`);
    const fillCourses = () => {
      const g = by('groups', Number($('groupId').value)); const subs = groupSubjects(g.id);
      const ids = subs.length ? subs.map(x => x.courseId) : D.courses.map(c => c.id);
      $('courseId').innerHTML = ids.map(id => `<option value="${id}">${esc(nameOf('courses', id))}</option>`).join('');
      if (!pre.roomId && g.roomId) $('roomId').value = g.roomId;
      syncT();
    };
    const syncT = () => { const cs = groupSubjects(Number($('groupId').value)).find(x => String(x.courseId) === $('courseId').value); if (!cs) return; const tid = cs.split && $('sub').value === 'B' ? cs.teacherIdB : cs.teacherId; if (tid) $('teacherId').value = tid; };
    $('groupId').onchange = fillCourses; $('courseId').onchange = syncT; $('sub').onchange = syncT; fillCourses();
  }, onOk: async ov => {
    const $ = k => ov.querySelector(`[data-e="${k}"]`).value;
    const days = [...ov.querySelectorAll('[data-day]:checked')].map(c => c.dataset.day);
    if (!days.length) throw new Error('Kamida bitta kunni belgilang');
    if (!$('courseId') || !$('teacherId') || !$('roomId')) throw new Error("Fan, o'qituvchi va xonani tanlang");
    const base = { sem: Number($('sem')), groupId: Number($('groupId')), slot: Number($('slot')), courseId: Number($('courseId')), sub: $('sub') || '', teacherId: Number($('teacherId')), roomId: Number($('roomId')) };
    let added = 0; const skipped = [];
    for (const day of days) {
      const d = { ...base, day };
      if (sameCellBusy(d)) { skipped.push(`${day}: guruhda bu parada dars bor`); continue; }
      const c = clashBase(d, null, null); if (c) { skipped.push(`${day}: ${clashMsg(c, d)}`); continue; }
      await save('timetable', d); added++;
    }
    if (!added) throw new Error("Qo'shilmadi — " + skipped.join('; '));
    toast(`${added} ta dars qo'shildi${skipped.length ? ". Qo'shilmadi: " + skipped.join('; ') : ''}`, 'ok'); after();
  } });
}

// Darsni o'zgartirish: so'raydi — faqat shu kunga yoki semestr oxirigacha
function editLesson(r, date, sem, after) {
  const g = by('groups', r.groupId); const { subs, F } = lessonFields(r.groupId, true);
  const one = !!r.date;
  const semStart = sems()[sem - 1].from;
  const btn = (k, txt, cls = '') => `<button class="btn ${cls}" data-act="${k}">${txt}</button>`;
  modal({ title: `${esc(g?.name || '')} — ${r.day}, ${fd(date)}`, footer: false,
    body: (one ? `<p><span class="badge warn">Bu dars faqat ${fd(date)} uchun o'zgartirilgan</span></p>` : '') + formHTML(F, r) +
      `<div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line)">
        <b style="font-size:13.5px">${one ? 'Amal' : "O'zgarishni qayerga qo'llaymiz?"}</b>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${one
          ? btn('saveOne', `Saqlash (${fd(date)})`, 'primary') + btn('undoOne', 'Asl darsga qaytarish') + btn('cancelOne', "Shu kuni dars yo'q", 'danger')
          : btn('one', `Faqat shu kunga (${fd(date)})`, 'primary') + btn('rest', `Semestr oxirigacha (${fd(date)} dan)`, 'ok') +
            `</div><b style="font-size:13.5px;display:block;margin-top:14px">Barcha haftalar va guruhlar</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">` + btn('copyAll', 'Barcha kun va guruhlarga qo\'llash', 'primary') +
            `</div><b style="font-size:13.5px;display:block;margin-top:14px">O'chirish</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">` + btn('delOne', `Faqat ${fd(date)} kuni bekor qilish`) + btn('delRest', "Semestr oxirigacha o'chirish", 'danger')}
        </div></div>`,
    onMount: (ov, close) => {
      syncTeacher(ov, subs);
      const act = (k, fn) => ov.querySelector(`[data-act="${k}"]`)?.addEventListener('click', async () => { try { await fn(); await load(); close(); after(); } catch (e) { toast(e.message, 'err'); } });
      const form = () => readForm(ov, F);
      // faqat shu kun: asosiy dars o'zgarmaydi, shu sanaga alohida yozuv
      act('one', async () => {
        const d = { ...strip(r), ...form(), sem, date, baseId: r.id, from: null, to: null };
        const c = clashOnDate(d, date, [r.id]); if (c) throw new Error(clashMsg(c, d));
        await api('/api/timetable', 'POST', d); toast(`Faqat ${fd(date)} kuni o'zgartirildi`, 'ok');
      });
      // semestr oxirigacha: eski dars shu kundan oldin tugaydi, yangisi shu kundan boshlanadi
      act('rest', async () => {
        const d = { ...r, ...form() };
        if (sameCellBusy({ ...d, from: date }, [r.id])) throw new Error('Bu vaqtda guruhda boshqa dars bor');
        const c = clashBase(d, date, r.to, [r.id]); if (c) throw new Error(clashMsg(c, d));
        if (date <= (r.from || semStart)) await api(`/api/timetable/${r.id}`, 'PUT', d);
        else { await api(`/api/timetable/${r.id}`, 'PUT', { ...r, to: addDays(date, -1) }); await api('/api/timetable', 'POST', { ...strip(d), from: date, to: r.to || null }); }
        toast(`${fd(date)} dan semestr oxirigacha o'zgartirildi`, 'ok');
      });
      act('delOne', async () => { await api('/api/timetable', 'POST', { sem, groupId: r.groupId, day: r.day, slot: r.slot, courseId: r.courseId, date, baseId: r.id, cancel: true }); toast(`${fd(date)} kuni dars bekor qilindi`); });
      act('delRest', async () => {
        if (date <= (r.from || semStart)) await api(`/api/timetable/${r.id}?hard=1`, 'DELETE');
        else await api(`/api/timetable/${r.id}`, 'PUT', { ...r, to: addDays(date, -1) });
        toast(`${fd(date)} dan dars olib tashlandi`);
      });
      act('saveOne', async () => { const d = { ...r, ...form() }; const c = clashOnDate(d, date, [r.id, r.baseId]); if (c) throw new Error(clashMsg(c, d)); await api(`/api/timetable/${r.id}`, 'PUT', d); toast('Saqlandi', 'ok'); });
      act('copyAll', async () => {
        const d = { ...r, ...form() };
        const semRange = sems()[sem - 1];
        let added = 0;
        let skipped = 0;
        for (const group of S.data.groups) {
          for (const day of WDAYS) {
            const copy = { ...d, groupId: group.id, day, from: semRange.from, to: semRange.to, date: null, baseId: null };
            delete copy.date;
            delete copy.baseId;
            if (sameCellBusy(copy, [r.id])) { skipped++; continue; }
            const c = clashBase(copy, semRange.from, semRange.to, [r.id]);
            if (c) { skipped++; continue; }
            await save('timetable', copy);
            added++;
          }
        }
        toast(`${added} ta dars qo\'shildi${skipped ? `, ${skipped} tasi band yoki mavjud` : ''}`, added ? 'ok' : 'err');
      });
      act('undoOne', async () => { await api(`/api/timetable/${r.id}?hard=1`, 'DELETE'); toast('Asl dars qaytarildi'); });
      act('cancelOne', async () => { await api('/api/timetable', 'POST', { sem, groupId: r.groupId, day: r.day, slot: r.slot, courseId: r.courseId, teacherId: r.teacherId, roomId: r.roomId, sub: r.sub, date, baseId: r.id, cancel: true }); toast(`${fd(date)} kuni dars bekor qilindi`); });
    } });
}

// Semestr jadvalini boshqa semestrga nusxalash
function copyModal(gid, sem, after) {
  const F = [{ key: 'to', label: "Qaysi semestrga o'tkazamiz", type: 'select', numeric: true, required: true, options: [1, 2, 3, 4].filter(n => n !== sem).map(n => ({ value: n, label: `${n}-semestr (${fd(sems()[n - 1].from)} – ${fd(sems()[n - 1].to)})` })) },
    { key: 'scope', label: 'Qaysi guruhlar', type: 'select', required: true, options: [{ value: 'one', label: `Faqat ${nameOf('groups', gid)}` }, { value: 'all', label: 'Barcha guruhlar' }] }];
  modal({ title: `${sem}-semestr jadvalini o'tkazish`, okText: "O'tkazish", body: `<p class="muted" style="margin-top:0">Haftalik darslar (semestr oxiridagi holati) yangi semestrga nusxalanadi. Bir kunlik o'zgarishlar o'tmaydi. Yangi semestrda shu vaqtda dars bo'lsa, o'tkazib yuboriladi.</p>` + formHTML(F, { to: sem < 4 ? sem + 1 : 1, scope: 'one' }),
    onOk: async ov => {
      const d = readForm(ov, F);
      const end = sems()[sem - 1].to;
      const src = TT().filter(x => !x.date && semOfRec(x) === sem && (d.scope === 'all' || x.groupId === gid) && (!x.to || x.to >= end));
      let n = 0, skip = 0; const made = [];
      for (const x of src) {
        const { from, to, ...rest } = strip(x); const rec = { ...rest, sem: d.to };
        const busy = [...TT(), ...made].some(y => !y.date && y.groupId === rec.groupId && semOfRec(y) === rec.sem && y.day === rec.day && Number(y.slot) === Number(rec.slot) && (!rec.sub || !y.sub || y.sub === rec.sub));
        if (busy) { skip++; continue; }
        await api('/api/timetable', 'POST', rec); made.push(rec); n++;
      }
      await load(); toast(`${n} ta dars ${d.to}-semestrga o'tkazildi${skip ? `, ${skip} tasi o'sha vaqt band bo'lgani uchun o'tmadi` : ''}`, n ? 'ok' : 'err'); after();
    } });
}

// Dam olish kunlari: ro'yxat + qo'shish (holidays). Shu kunlari darslar jadvalda va davomatda chiqmaydi
export function holidayModal(after, { groupId = null, date = '' } = {}) {
  const F = [{ key: 'name', label: 'Nomi', required: true, placeholder: "Masalan: Qishki ta'til" }, { key: 'date', label: 'Boshlanish sanasi', type: 'date', required: true }, { key: 'to', label: "Tugash sanasi (bir kun bo'lsa bo'sh)", type: 'date' }, { key: 'scope', label: 'Kimlar uchun', type: 'select', required: true, options: [{ value: 'all', label: 'Barcha guruhlar' }, ...(S.data.groups || []).map(g => ({ value: String(g.id), label: `Faqat ${g.name}` }))] }];
  const list = () => { const hs = (S.data.holidays || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return hs.length ? hs.map(h => `<div class="br-row"><b>${esc(h.name)}${h.groupId ? ` <small class="badge pri">${esc(nameOf('groups', h.groupId))}</small>` : ''}</b><span class="muted">${h.to && h.to !== h.date ? `${fd(h.date)} — ${fd(h.to)}` : fd(h.date)}</span><button type="button" class="btn sm" data-hdel="${h.id}" title="O'chirish">${ico('trash')}</button></div>`).join('') : '<div class="muted">Hali dam olish kuni kiritilmagan</div>'; };
  const wireDel = ov => ov.querySelectorAll('[data-hdel]').forEach(b => b.onclick = () => confirmBox("Dam olish kuni o'chiriladi", async () => { await archive('holidays', b.dataset.hdel); ov.querySelector('[data-hlist]').innerHTML = list(); wireDel(ov); after?.(); }));
  const m = modal({ title: 'Dam olish kunlari', okText: "Qo'shish",
    body: `<div class="br-list" data-hlist>${list()}</div><h4 style="margin:16px 0 8px">Yangi dam olish</h4>` + formHTML(F, { date, scope: groupId ? String(groupId) : 'all' }),
    onMount: ov => wireDel(ov),
    onOk: async ov => {
      const d = readForm(ov, F); d.name = String(d.name).trim();
      if (d.to && d.to < d.date) throw new Error("Tugash sanasi boshlanishidan oldin bo'lmasin");
      await save('holidays', { name: d.name, date: d.date, to: d.to && d.to !== d.date ? d.to : null, groupId: d.scope && d.scope !== 'all' ? Number(d.scope) : null, affectBalance: false });
      toast(`«${d.name}» qo'shildi`, 'ok');
      ov.querySelector('[data-hlist]').innerHTML = list(); wireDel(ov); ov.querySelectorAll('input').forEach(i => (i.value = '')); after?.();
      return false; // oyna ochiq qoladi — yana qo'shish mumkin
    } });
  return m;
}

function semModal(after) {
  const F = sems().flatMap((_, i) => [{ key: `f${i}`, label: `${i + 1}-semestr boshlanishi`, type: 'date', required: true }, { key: `t${i}`, label: `${i + 1}-semestr tugashi`, type: 'date', required: true }]);
  const init = {}; sems().forEach((s, i) => { init[`f${i}`] = s.from; init[`t${i}`] = s.to; });
  modal({ title: 'Semestr sanalari', body: formHTML(F, init), onOk: async ov => {
    const d = readForm(ov, F); const arr = [0, 1, 2, 3].map(i => ({ from: d[`f${i}`], to: d[`t${i}`] }));
    arr.forEach((s, i) => { if (s.to <= s.from) throw new Error(`${i + 1}-semestr: tugash sanasi boshlanishdan keyin bo'lsin`); if (i && s.from <= arr[i - 1].to) throw new Error(`${i + 1}-semestr oldingisi tugagandan keyin boshlansin`); });
    await save('settings', { ...SET(), semesters: arr }); toast('Saqlandi', 'ok'); after();
  } });
}

// Fan soatlari bo'yicha bo'sh kataklarga tarqatadi (bitta guruh yoki barcha guruhlar)
function autoFillModal(gid, sem, after) {
  const F = [{ key: 'scope', label: 'Qaysi guruhlarga to\'ldiramiz?', type: 'select', required: true, options: [
    { value: 'one', label: `Faqat ${nameOf('groups', gid)}` },
    { value: 'all', label: 'Barcha guruhlar' }
  ] }];
  modal({ title: 'Avtomatik dars jadvali', okText: 'To\'ldirish', body: '<p class="muted" style="margin-top:0">Talaba A/B guruhlari, o\'qituvchi va xona bandligi hisobga olinadi. Mavjud darslar saqlanadi. Guruhga fan biriktirilmagan bo\'lsa, barcha kurslar bo\'yicha to\'ldiriladi.</p>' + formHTML(F, { scope: 'one' }), onOk: async ov => {
    const d = readForm(ov, F);
    await autoFill(d.scope === 'all' ? null : gid, sem, after);
  } });
}

async function autoFill(gid, sem, after) {
  const groups = gid ? [by('groups', gid)].filter(Boolean) : S.data.groups.filter(g => groupSubjects(g.id).length);
  if (!groups.length) return toast('Avtomatik to\'ldirish uchun guruh yoki fan topilmadi', 'err');
  const pending = [];
  const base = () => [...TT().filter(x => !x.date && semOfRec(x) === sem), ...pending];

  const sameGroupBusy = (rec, at) => at.some(y => {
    if (y.groupId !== rec.groupId || y.day !== rec.day || Number(y.slot) !== Number(rec.slot)) return false;
    if (!rec.sub) return true;
    if (!y.sub) return true;
    return y.sub === rec.sub;
  });

  let added = 0, skipped = 0;
  for (const g of groups) {
    if (!g) continue;
    let subs = groupSubjects(g.id);
    if (!subs.length) {
      const dir = by('directions', g.directionId);
      if (dir?.plan?.length) subs = dir.plan.map(p => ({ courseId: p.courseId, teacherId: p.teacherId || g.teacherId || null, teacherIdB: p.teacherIdB || null, hours: p.hours || 2, split: !!p.split }));
      else subs = (S.data.courses || []).map(c => ({ courseId: c.id, teacherId: g.teacherId || null, teacherIdB: null, hours: 2, split: false }));
    }

    for (const x of subs) {
      const have = base().filter(y => y.groupId === g.id && y.courseId === x.courseId && (x.split ? y.sub !== 'B' : !y.sub)).length;
      const queueCount = Math.max(0, (Number(x.hours) || 2) - have);

      for (let lesson = 0; lesson < queueCount; lesson++) {
        let placed = false;
        for (let slot = 1; slot <= SLOTS.length && !placed; slot++) for (const day of WDAYS) {
          const at = base().filter(y => y.day === day && Number(y.slot) === slot);
          if (at.some(y => y.groupId === g.id && y.courseId === x.courseId)) continue;

          const usedTeacherIds = new Set(at.map(y => y.teacherId).filter(Boolean));
          const usedRoomIds = new Set(at.map(y => y.roomId).filter(Boolean));
          const teacherA = x.teacherId || g.teacherId || S.data.teachers.find(t => !usedTeacherIds.has(t.id))?.id || S.data.teachers[0]?.id || null;
          const roomA = g.roomId || S.data.rooms.find(r => !usedRoomIds.has(r.id))?.id || S.data.rooms[0]?.id || null;
          const rec = { sem, groupId: g.id, day, slot, courseId: x.courseId, teacherId: teacherA, roomId: roomA, sub: '' };

          if (x.split) {
            const teacherB = x.teacherIdB || teacherA;
            if (!teacherA || !teacherB || !roomA) continue;
            const usedRooms = new Set(at.map(y => y.roomId).filter(Boolean));
            usedRooms.add(roomA);
            const roomB = S.data.rooms.find(r => r.id !== roomA && !usedRooms.has(r.id));
            if (!roomB) continue;

            const lessonsA = { ...rec, sub: 'A' };
            const lessonsB = { ...rec, sub: 'B', teacherId: teacherB, roomId: roomB.id };
            if (sameGroupBusy(lessonsA, at) || sameGroupBusy(lessonsB, at)) continue;
            if (at.some(y => y.teacherId === teacherA || y.teacherId === teacherB || y.roomId === roomA || y.roomId === roomB.id)) continue;

            pending.push(lessonsA, lessonsB);
          } else {
            if (!rec.teacherId || !rec.roomId) continue;
            if (sameGroupBusy(rec, at)) continue;
            if (at.some(y => y.teacherId === rec.teacherId || y.roomId === rec.roomId)) continue;
            pending.push(rec);
          }

          placed = true;
          added++;
          break;
        }
        if (!placed) skipped++;
      }
    }
  }

  for (const g of groups) {
    if (groupSubjects(g.id).some(x => x.split)) await balanceSubgroups(g.id);
  }
  for (const r of pending) await api('/api/timetable', 'POST', r);
  await load();
  toast(`${added} ta dars qo'shildi${skipped ? `, ${skipped} tasiga bo'sh vaqt topilmadi` : ''}`, added ? 'ok' : 'err');
  after();
}
