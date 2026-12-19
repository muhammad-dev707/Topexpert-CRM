// Dars jadvali — O'quv bo'limi. 4 ta semestr, haftalik ko'rinish (aniq sanalar bilan).
// timetable yozuvlari:
//  asosiy dars:  { sem, groupId, day, slot, courseId, sub, teacherId, roomId, from?, to? } — semestr davomida har hafta
//  bir kunlik:   { date:'YYYY-MM-DD', baseId?, cancel?, ...maydonlar } — faqat shu sanada (asosiy darsni almashtiradi)
import { S, api, load, esc, ico, by, nameOf, modal, formHTML, readForm, confirmBox, save, toast, groupSubjects, todayISO, addDays, balanceSubgroups } from './core.js';

const WDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const SLOTS = [['08:30', '09:50'], ['10:00', '11:20'], ['11:30', '12:50'], ['13:30', '14:50'], ['15:00', '16:20'], ['16:30', '17:50']];
const COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#e0e7ff', '#ccfbf1', '#ffedd5', '#f3e8ff', '#e2e8f0', '#fee2e2'];
const colorOf = cid => COLORS[(Number(cid) || 0) % COLORS.length];
const TT = () => S.data.timetable || [];
const SET = () => (S.data.settings || [])[0] || {};
const DEF_SEMS = [{ from: '2026-09-02', to: '2027-01-15' }, { from: '2027-01-26', to: '2027-06-30' }, { from: '2027-09-02', to: '2028-01-15' }, { from: '2028-01-26', to: '2028-06-30' }];
const sems = () => (SET().semesters && SET().semesters.length === 4 ? SET().semesters : DEF_SEMS);
const fd = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '—';
const fdm = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const mondayOf = iso => { const d = new Date(iso + 'T00:00:00'); return addDays(iso, -((d.getDay() + 6) % 7)); };
const semOfRec = r => Number(r.sem) || 1;
const slotLabel = s => `${s}-para (${SLOTS[s - 1][0]}–${SLOTS[s - 1][1]})`;
const strip = ({ id, _archived, _archivedAt, _createdAt, createdAt, ...rest }) => rest;

// Berilgan sanadagi haqiqiy darslar: asosiy darslar + shu kunga qilingan o'zgarishlar
function lessonsOn(date, day, sem) {
  const all = TT();
  const ov = all.filter(r => r.date === date);
  const hidden = new Set(ov.map(o => o.baseId).filter(Boolean));
  const base = all.filter(r => !r.date && !r.cancel && semOfRec(r) === sem && r.day === day && (!r.from || r.from <= date) && (!r.to || date <= r.to) && !hidden.has(r.id));
  return [...base, ...ov.filter(o => !o.cancel)];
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

export function schedule(root) {
  const t = todayISO();
  const st = { mode: 'group', id: '', sem: Math.max(1, sems().findIndex(s => t <= s.to) + 1), week: '' };
  const fixWeek = () => { const s = sems()[st.sem - 1]; if (!st.week || st.week < mondayOf(s.from) || st.week > s.to) st.week = mondayOf(t >= s.from && t <= s.to ? t : s.from); };
  const draw = () => {
    const D = S.data; fixWeek();
    const sem = sems()[st.sem - 1];
    const list = st.mode === 'group' ? D.groups.map(g => ({ id: g.id, name: g.name })) : st.mode === 'teacher' ? D.teachers.map(x => ({ id: x.id, name: x.fullname })) : D.rooms.map(r => ({ id: r.id, name: r.name }));
    if (!st.id || !list.some(x => String(x.id) === String(st.id))) st.id = list[0] ? String(list[0].id) : '';
    const key = st.mode === 'group' ? 'groupId' : st.mode === 'teacher' ? 'teacherId' : 'roomId';
    const dates = WDAYS.map((_, i) => addDays(st.week, i));
    const inSem = d => d >= sem.from && d <= sem.to;
    const cell = (di, s) => {
      const date = dates[di];
      if (!inSem(date)) return `<td class="tt-off" title="Semestrdan tashqari"></td>`;
      const rs = lessonsOn(date, WDAYS[di], st.sem).filter(x => String(x[key]) === st.id && Number(x.slot) === s);
      const body = rs.map(r => `<div class="tt-l ${r.date ? 'tt-one' : ''}" data-ed="${r.id}" data-date="${date}" style="background:${colorOf(r.courseId)}"><b>${esc(nameOf('courses', r.courseId))}${r.sub ? ` <span class="badge pri">${r.sub}</span>` : ''}${r.date ? ' <span class="badge warn">shu kun</span>' : ''}</b>
        <small>${st.mode !== 'group' ? esc(nameOf('groups', r.groupId)) + ' · ' : ''}${st.mode !== 'teacher' ? (by('teachers', r.teacherId) ? esc(nameOf('teachers', r.teacherId, 'fullname')) : '<span style="color:var(--bad)">O\'qituvchi yo\'q</span>') : ''}${st.mode !== 'room' ? ' · ' + esc(nameOf('rooms', r.roomId)) : ''}</small></div>`).join('');
      const canAdd = st.mode === 'group' && (rs.length === 0 || (rs.length === 1 && rs[0].sub));
      return `<td>${body}${canAdd ? `<button class="tt-add" data-add="${di}|${s}" title="Dars qo'shish (butun semestrga)">+</button>` : ''}</td>`;
    };
    const semCount = TT().filter(x => !x.date && semOfRec(x) === st.sem && String(x[key]) === st.id && !x.to).length;
    const prevOk = st.week > mondayOf(sem.from), nextOk = addDays(st.week, 7) <= sem.to;
    root.innerHTML = `<div class="page-head"><h2>Dars jadvali</h2><div class="sp"></div>
        ${st.mode === 'group' ? `<button class="btn" data-copy>${ico('refresh')} Boshqa semestrga o'tkazish</button><button class="btn" data-auto>Avtomatik to'ldirish</button><button class="btn" data-clear style="color:var(--bad)">${ico('trash')} Tozalash</button>` : ''}
        <button class="btn" data-sems>${ico('cal')} Semestr sanalari</button><button class="btn" data-print>${ico('print')} Chop etish</button></div>
      <div class="card">
        <div class="seg" style="margin-bottom:12px">${sems().map((s, i) => `<button class="btn sm ${st.sem === i + 1 ? 'primary' : ''}" data-sem="${i + 1}">${i + 1}-semestr <small style="opacity:.75">${fd(s.from)} – ${fd(s.to)}</small></button>`).join('')}</div>
        <div class="filters">
        <div class="seg">${[['group', 'Guruh'], ['teacher', "O'qituvchi"], ['room', 'Xona']].map(([v, l]) => `<button class="btn sm ${st.mode === v ? 'primary' : ''}" data-mode="${v}">${l}</button>`).join('')}</div>
        <select data-id>${list.map(x => `<option value="${x.id}" ${String(x.id) === st.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <span style="display:inline-flex;align-items:center;gap:6px"><button class="btn sm" data-wk="-7" ${prevOk ? '' : 'disabled'}>‹</button><b style="font-size:13px">${fd(dates[0])} – ${fd(dates[5])}</b><button class="btn sm" data-wk="7" ${nextOk ? '' : 'disabled'}>›</button><button class="btn sm" data-wk="0">Bu hafta</button></span>
        <span class="badge pri">Haftasiga ${semCount} ta dars</span></div>
        <div style="overflow-x:auto"><table class="tt"><thead><tr><th style="width:110px">Para</th>${WDAYS.map((d, i) => `<th class="${dates[i] === t ? 'tt-today' : ''}">${d}<br><small class="muted">${fdm(dates[i])}</small></th>`).join('')}</tr></thead>
        <tbody>${SLOTS.map(([a, b], i) => `<tr><th><b>${i + 1}-para</b><br><small class="muted">${a}–${b}</small></th>${WDAYS.map((_, di) => cell(di, i + 1)).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted" style="font-size:12px;margin:10px 0 0">«+» — dars butun ${st.sem}-semestrga, har hafta shu kun va paraga qo'yiladi. Darsni bosib o'zgartirsangiz, «faqat shu kunga» yoki «semestr oxirigacha» deb so'raladi. <span class="badge warn">shu kun</span> — faqat bitta sanada o'zgargan dars.</p></div>`;
    root.querySelectorAll('[data-sem]').forEach(b => b.onclick = () => { st.sem = Number(b.dataset.sem); st.week = ''; draw(); });
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { st.mode = b.dataset.mode; st.id = ''; draw(); });
    root.querySelector('[data-id]').onchange = e => { st.id = e.target.value; draw(); };
    root.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { const n = Number(b.dataset.wk); st.week = n ? addDays(st.week, n) : ''; draw(); });
    root.querySelector('[data-print]').onclick = () => window.print();
    root.querySelector('[data-sems]').onclick = () => semModal(draw);
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const [di, slot] = b.dataset.add.split('|').map(Number); addLesson({ sem: st.sem, groupId: Number(st.id), day: WDAYS[di], slot }, draw); });
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editLesson(by('timetable', b.dataset.ed), b.dataset.date, st.sem, draw));
    root.querySelector('[data-auto]')?.addEventListener('click', () => autoFillModal(Number(st.id), st.sem, draw));
    root.querySelector('[data-copy]')?.addEventListener('click', () => copyModal(Number(st.id), st.sem, draw));
    root.querySelector('[data-clear]')?.addEventListener('click', () => confirmBox(`${nameOf('groups', st.id)}: ${st.sem}-semestr jadvali butunlay tozalanadi`, async () => {
      const ids = TT().filter(x => x.groupId === Number(st.id) && semOfRec(x) === st.sem).map(x => x.id);
      for (const id of ids) await api(`/api/timetable/${id}?hard=1`, 'DELETE'); await load(); toast('Tozalandi'); draw(); }, 'Tozalash'));
  };
  draw();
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
