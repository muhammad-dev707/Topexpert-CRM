import { groupPrice, studyMonths, S, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, resetPage, editModal, modal, formHTML, readForm, confirmBox, save, archive, toast, exportCSV, groupStudents, groupSubjects, teacherGroupIds, subOf, scoreOf, thresholdOf, levelOf, balanceSubgroups, api, load, lessonDates, todayISO, MONTHS, DAYS, sum, subjectWeekly, currentSem, attState, canUnlockAtt, activeUnlocks, tashNow, tashMs, hms, ATT_FROM, ATT_TO, monthDebts , holidayOn } from './core.js';
import { addToGroupModal, removeFromGroup, discountModal, discountCols, bindDiscountDel, payModal, statusBadge, balHTML } from './actions.js';
import { smsModal } from './lids.js';
import { holidayModal } from './schedule.js';
import { salaryCats, catName } from './payroll.js';

const tgUrl = v => /^https?:/.test(v) ? v : 'https://t.me/' + String(v).replace(/^@|^t\.me\//, '');
export const groupFields = () => [
  { key: 'name', label: 'Guruh (sinf) nomi', required: true, placeholder: 'Masalan: 101-guruh' },
  { key: 'directionId', label: "Yo'nalish", type: 'select', ref: 'directions', required: true },
  { key: 'telegram', label: 'Telegram guruhi', placeholder: 'https://t.me/... yoki @guruh' },
  { key: 'startDate', label: "O'quv yili boshlanishi", type: 'date' }, { key: 'endDate', label: "O'quv yili tugashi", type: 'date' },
  { key: 'days', label: 'Dars kunlari', type: 'days' },
  { key: 'note', label: 'Izoh', type: 'textarea' },
];
// Guruh fanlariga guruhning o'quv yili sanalari qo'yiladi (fan qo'shilganda va sanalar o'zgarganda)
export async function syncSubjectPeriod(g) {
  for (const x of groupSubjects(g.id)) if (x.startDate !== (g.startDate || null) || x.endDate !== (g.endDate || null)) await save('classSubjects', { ...x, startDate: g.startDate || null, endDate: g.endDate || null });
}
const groupExtra = `<div style="margin-top:8px;display:flex;gap:8px"><button class="btn sm" type="button" data-pre="odd">Toq kunlar</button><button class="btn sm" type="button" data-pre="even">Juft kunlar</button><button class="btn sm" type="button" data-pre="all">Du–Sha</button></div>`;
export function groupModal(rec = {}, after) {
  const afterSave = async saved => {
    if (!rec.id) { // yangi guruh: yo'nalish rejasidagi fanlar avtomatik biriktiriladi
      const dir = by('directions', saved.directionId); let n = 0;
      for (const p of (dir?.plan || [])) { await save('classSubjects', { groupId: saved.id, courseId: p.courseId, salaryCategory: p.salaryCategory || by('courses', p.courseId)?.salaryCategory || null, teacherId: p.teacherId || null, hours: p.hours || 2, split: !!p.split, teacherIdB: p.split ? (p.teacherIdB || null) : null, startDate: saved.startDate || null, endDate: saved.endDate || null }); n++; }
      if (n) toast(`${n} ta fan guruhga biriktirildi`, 'ok');
    } else await syncSubjectPeriod(saved);
    await after?.(saved);
  };
  const m = editModal({ col: 'groups', title: rec.id ? 'Guruhni tahrirlash' : "Yangi guruh (sinf) ochish", fields: groupFields(), rec, size: 'lg', after: afterSave, extraBody: groupExtra });
  const ov = m.el;
  // Yo'nalish tanlansa — o'quv yili boshlanishi/tugashi yo'nalishdan avtomatik qo'yiladi
  const dirSel = ov.querySelector('[name=directionId]'), sd = ov.querySelector('[name=startDate]'), ed = ov.querySelector('[name=endDate]');
  const fillDates = force => { const dir = by('directions', dirSel.value); if (!dir) return; if (force || !sd.value) sd.value = dir.startDate || ''; if (force || !ed.value) ed.value = dir.endDate || ''; };
  dirSel.addEventListener('change', () => fillDates(true)); fillDates(false);
  const set = days => ov.querySelectorAll('[data-multi="days"] input').forEach(i => (i.checked = days.includes(i.value)));
  ov.querySelector('[data-pre="odd"]').onclick = () => set(['Dushanba', 'Chorshanba', 'Juma']);
  ov.querySelector('[data-pre="even"]').onclick = () => set(['Seshanba', 'Payshanba', 'Shanba']);
  ov.querySelector('[data-pre="all"]').onclick = () => set(['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']);
}

// Davomat taymeri: o'qituvchiga — bugungi davomat qancha vaqt ochiq; xodimga — holat + «Ochib berish» va faol ruxsatlar
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const dmy = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const untilTxt = ms => { const t = new Date(ms + 5 * 3600e3).toISOString(); return `${t.slice(8, 10)}.${t.slice(5, 7)} ${t.slice(11, 16)}`; };
function attTimerBar(g) {
  const n = tashNow(), win = `${hhmm(ATT_FROM)}–${hhmm(ATT_TO)}`;
  const timer = (until, txt) => `${txt} <b class="att-timer" data-att-timer data-until="${until}">${hms(until - Date.now())}</b>`;
  let main;
  if (S.user?.isTeacher) {
    const st = attState(n.date, g.id);
    main = st.ok ? `<div class="att-bar ok">⏱ ${st.unlock ? `Davomat ochib berilgan (${dmy(st.unlock.from)}–${dmy(st.unlock.to)}) —` : 'Bugungi davomat ochiq —'} ${timer(st.until, '')} qoldi</div>`
      : n.min < ATT_FROM ? `<div class="att-bar wait">🔒 Davomat ${hhmm(ATT_FROM)} da ochiladi — ${timer(tashMs(n.date, ATT_FROM), '')} qoldi</div>`
      : `<div class="att-bar off">🔒 Bugungi davomat yopildi (ish vaqti ${win}). Ochib berish uchun O'quv bo'limiga murojaat qiling</div>`;
  } else {
    const open = n.min >= ATT_FROM && n.min < ATT_TO;
    main = `<div class="att-bar ${open ? 'ok' : 'off'}">${open ? '⏱' : '🔒'} O'qituvchilar uchun davomat ${win}: ${open ? timer(tashMs(n.date, ATT_TO), 'ochiq —') + ' qoldi' : n.min < ATT_FROM ? timer(tashMs(n.date, ATT_FROM), 'yopiq, ochilishiga') + ' qoldi' : 'bugun yopildi'}${canUnlockAtt() ? '<span style="flex:1"></span><button type="button" class="btn sm primary" data-unlock-att>🔓 Davomatni ochib berish</button>' : ''}</div>`;
  }
  const mine = activeUnlocks().filter(x => (!x.groupId || Number(x.groupId) === g.id) && (!S.user?.isTeacher || !x.teacherId || Number(x.teacherId) === S.user.id));
  const list = mine.length ? `<div class="att-unl">${mine.map(x => `<div class="att-unl-row"><span class="badge info">${{ day: 'Kunlik', week: 'Haftalik', month: 'Oylik' }[x.kind] || ''}</span> <b>${dmy(x.from)}${x.to !== x.from ? '–' + dmy(x.to) : ''}</b> · ${x.teacherId ? esc(nameOf('teachers', Number(x.teacherId), 'fullname')) : "barcha o'qituvchilar"} · ${x.groupId ? 'shu guruh' : 'barcha guruhlar'} · ${untilTxt(Date.parse(x.until))} gacha (${timer(Date.parse(x.until), '')})${canUnlockAtt() ? ` <button type="button" class="btn sm" data-unl-close="${x.id}">Yopish</button>` : ''}</div>`).join('')}</div>` : '';
  return main + list;
}
// Davomatni ochib berish (faqat O'quv bo'limi / CEO): kunlik, haftalik yoki oylik sanalar uchun, tanlangan muddatgacha
function attUnlockModal(g, after) {
  const n = tashNow();
  const body = `<div class="form-grid"><div class="fld"><label>Davr *</label><select name="kind"><option value="day">Kunlik</option><option value="week">Haftalik</option><option value="month">Oylik</option></select></div>`
    + `<div class="fld"><label>Sana *</label><input type="date" name="date" value="${n.date}" max="${n.date}"></div>`
    + `<div class="fld"><label>O'qituvchi</label><select name="teacherId"><option value="">Barcha o'qituvchilar</option>${S.data.teachers.slice().sort((a, b) => String(a.fullname).localeCompare(String(b.fullname))).map(t => `<option value="${t.id}">${esc(t.fullname)}</option>`).join('')}</select></div>`
    + `<div class="fld"><label>Guruh</label><select name="scope"><option value="this">Faqat ${esc(g.name)}</option><option value="all">Barcha guruhlar</option></select></div>`
    + `<div class="fld"><label>Qancha vaqt ochiq tursin *</label><select name="dur"><option value="eod">Bugun oxirigacha (23:59)</option><option value="1h">1 soat</option><option value="3h">3 soat</option><option value="24h">24 soat</option><option value="3d">3 kun</option><option value="7d">7 kun</option></select></div></div>`
    + `<p class="muted" data-range style="margin:8px 0 0"></p>`;
  const range = ov => { const k = ov.querySelector('[name=kind]').value, d = ov.querySelector('[name=date]').value || n.date; if (k === 'day') return [d, d]; if (k === 'month') { const [y, m] = d.split('-').map(Number); return [`${d.slice(0, 7)}-01`, `${d.slice(0, 7)}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`]; } const dt = new Date(d + 'T00:00:00Z'), mon = new Date(dt.getTime() - ((dt.getUTCDay() + 6) % 7) * 864e5); return [mon.toISOString().slice(0, 10), new Date(mon.getTime() + 6 * 864e5).toISOString().slice(0, 10)]; };
  modal({ title: 'Davomatni ochib berish', okText: 'Ochib berish', body,
    onMount: ov => { const upd = () => { const [a, b] = range(ov); ov.querySelector('[data-range]').textContent = `O'qituvchilar ${a === b ? a.split('-').reverse().join('.') : a.split('-').reverse().join('.') + ' — ' + b.split('-').reverse().join('.')} kunlari davomatini istalgan vaqtda (08:30–18:00 dan tashqari ham) belgilay oladi.`; }; ov.querySelectorAll('select,input').forEach(i => i.addEventListener('change', upd)); upd(); },
    onOk: async ov => {
      const v = k => ov.querySelector(`[name=${k}]`).value; const [from, to] = range(ov);
      const dur = v('dur'), now = Date.now();
      const until = dur === 'eod' ? tashMs(n.date, 24 * 60 - 1) : now + { '1h': 1, '3h': 3, '24h': 24, '3d': 72, '7d': 168 }[dur] * 3600e3;
      await save('attUnlocks', { kind: v('kind'), from, to, teacherId: Number(v('teacherId')) || null, groupId: v('scope') === 'this' ? g.id : null, until: new Date(until).toISOString(), createdBy: S.user?.id || null, createdByName: S.user?.fullname || '' });
      toast('Davomat ochib berildi', 'ok'); await after?.();
    } });
}

// Davomat tanlov paneli (katak yoki sana ustida): ✓ keldi, S sababli, ✕ kelmadi, ⟲ tozalash
const ATT_LBL = { Keldi: 'Keldi', Sababli: 'Sababli', Kelmadi: 'Kelmadi' };
function attPop(anchor, curV, onPick, all = false, hol = false) {
  document.querySelector('.att-pop')?.remove();
  const opts = [['Keldi', '✓', 'y'], ['Sababli', 'S', 's'], ['Kelmadi', '✕', 'n'], ['', '⟲', 'c']];
  const p = document.createElement('div'); p.className = 'att-pop';
  p.innerHTML = (all ? '<small>Hammasi:</small>' : '') + opts.map(([v, t, k]) => `<button type="button" class="ap-${k}${v && v === curV ? ' on' : ''}" data-v="${v}" title="${all ? 'Hammasi — ' : ''}${v ? ATT_LBL[v] : 'Tozalash'}">${t}</button>`).join('') + (hol ? '<button type="button" class="ap-h" data-v="__hol" title="Shu kunni dam olish qilish">Dam olish</button>' : '');
  document.body.appendChild(p);
  const r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  p.style.top = (r.top - h - 6 < 8 ? r.bottom + 6 : r.top - h - 6) + 'px';
  const close = () => { p.remove(); document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', esc_, true); window.removeEventListener('scroll', close, true); };
  const out = e => { if (!p.contains(e.target)) close(); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  setTimeout(() => { document.addEventListener('mousedown', out, true); document.addEventListener('keydown', esc_, true); window.addEventListener('scroll', close, true); });
  p.onclick = async e => { const b = e.target.closest('button'); if (!b) return; p.querySelectorAll('button').forEach(x => (x.disabled = true)); try { await onPick(b.dataset.v); } catch (err) { toast(err.message, 'err'); } close(); };
}

// Guruhga fan biriktirish
export function subjectModal({ groupId, rec = {}, after }) {
  const fields = [
    { key: 'courseId', label: 'Fan', type: 'select', ref: 'courses', required: true },
    { key: 'salaryCategory', label: "Fan turi (o'qituvchi ish haqi tarifi uchun)", type: 'select', options: salaryCats(), required: true, placeholder: 'Fan turini tanlang' },
    { key: 'split', label: "O'quvchilar BILIMIGA qarab A va B guruhga bo'linadi (masalan: Matematika, Ingliz tili)", type: 'checkbox', full: true },
    { key: 'threshold', label: "A guruh uchun chegara ball (0-100)", type: 'number', default: 60 },
    { key: 'teacherId', label: "Fan o'qituvchisi", type: 'select', ref: 'teachers', refLabel: 'fullname', required: true },
    { key: 'teacherIdB', label: "B guruh o'qituvchisi", type: 'select', ref: 'teachers', refLabel: 'fullname' },
  ];
  // Eski yozuvda tur bo'lmasa — fanning avvalgi turi; fan tanlanganda tur bo'sh bo'lsa shu fanning avvalgi turi taklif qilinadi
  const courseCat = cid => by('courses', cid)?.salaryCategory || '';
  modal({ title: rec.id ? 'Fanni tahrirlash' : 'Guruhga fan biriktirish', size: 'sm', body: formHTML(fields, { ...rec, salaryCategory: rec.salaryCategory || courseCat(rec.courseId) }),
    onMount: ov => {
      const csel = ov.querySelector('[name=courseId]'), ct = ov.querySelector('[name=salaryCategory]');
      csel.addEventListener('change', () => { if (!ct.value) ct.value = courseCat(Number(csel.value)); });
      const cb = ov.querySelector('[name=split]'), tb = ov.querySelector('[name=teacherIdB]').closest('.fld'), th = ov.querySelector('[name=threshold]').closest('.fld'), ta = ov.querySelector('[name=teacherId]').closest('.fld').querySelector('label');
      const sync = () => { tb.style.display = th.style.display = cb.checked ? '' : 'none'; ta.textContent = cb.checked ? "A guruh o'qituvchisi *" : "Fan o'qituvchisi *"; };
      cb.onchange = sync; sync();
    },
    onOk: async ov => {
      const d = readForm(ov, fields);
      if (groupSubjects(groupId).some(x => x.courseId === d.courseId && x.id !== rec.id)) throw new Error('Bu fan guruhga allaqachon biriktirilgan');
      if (d.split && !d.teacherIdB) throw new Error("B guruh o'qituvchisini tanlang");
      if (!d.split) d.teacherIdB = null;
      const gr = by('groups', groupId);
      await save('classSubjects', { ...rec, ...d, groupId, threshold: d.split ? (Number(d.threshold) || 60) : null, startDate: gr?.startDate || null, endDate: gr?.endDate || null });
      if (d.split) await balanceSubgroups(groupId); // bali bor o'quvchilar darajasiga qarab A/B ga joylanadi
      toast('Saqlandi', 'ok'); await after?.();
    } });
}

export function groups(root) {
  const st = { q: '', direction: '', teacher: '', room: '', day: '' };
  const draw = () => {
    let rows = S.data.groups.slice();
    if (st.q) rows = rows.filter(g => g.name.toLowerCase().includes(st.q.toLowerCase()));
    if (st.direction) rows = rows.filter(g => String(g.directionId) === st.direction);
    if (st.teacher) rows = rows.filter(g => teacherGroupIds(Number(st.teacher)).has(g.id));
    if (st.day) rows = rows.filter(g => (g.days || []).includes(st.day));
    const cols = [
      { label: 'T/r', render: (r, i) => i },
      { label: 'Guruh (sinf)', sort: r => r.name, render: r => { const n = groupStudents(r.id).length; return `<a href="#/groups/${r.id}" style="color:var(--primary)">${esc(r.name)}</a> <span class="badge ok" title="O'quvchilar soni">${n}</span>`; }, csv: r => r.name },
      { label: "Yo'nalish", sort: r => nameOf('directions', r.directionId), render: r => esc(nameOf('directions', r.directionId)), csv: r => nameOf('directions', r.directionId) },
      { label: 'Fanlar', render: r => { const cs = groupSubjects(r.id); return cs.length ? `<span title="${esc(cs.map(x => nameOf('courses', x.courseId)).join(', '))}"><span class="badge pri">${cs.length} ta fan</span></span>` : '<span class="muted">biriktirilmagan</span>'; }, csv: r => groupSubjects(r.id).map(x => nameOf('courses', x.courseId)).join(', ') },
      { label: 'Telegram guruhi', render: r => r.telegram ? `<a href="${esc(tgUrl(r.telegram))}" target="_blank">${esc(r.telegram)}</a>` : '<span class="muted">—</span>', csv: r => r.telegram || '' },
      { label: 'Dars kunlari', render: r => (r.days || []).map(d => `<span class="tagc">${d.slice(0, 2)}</span>`).join(''), csv: r => (r.days || []).join(', ') },
      { label: '', render: r => `<button class="btn sm" data-ed="${r.id}">${ico('edit')}</button> <button class="btn sm" data-del="${r.id}">${ico('trash')}</button>`, csv: () => '' },
    ];
    const sel = (k, label, opts) => `<select data-f="${k}"><option value="">${label}</option>${opts.map(o => `<option value="${esc(o.value)}" ${String(st[k]) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    root.innerHTML = `<div class="page-head"><h2>Guruhlar (sinflar) ro'yxati</h2><div class="sp"></div><button class="btn" data-exp>${ico('download')} Excelga eksport qilish</button><button class="btn primary" data-add>${ico('plus')} Yangi guruh ochish</button></div>
      <div class="card"><div class="filters"><input data-f="q" placeholder="Guruh nomi" value="${esc(st.q)}">${sel('direction', "Yo'nalish bo'yicha", S.data.directions.map(c => ({ value: c.id, label: c.name })))}${sel('teacher', "O'qituvchi bo'yicha", S.data.teachers.map(c => ({ value: c.id, label: c.fullname })))}${sel('day', "Kun bo'yicha", DAYS.map(d => ({ value: d, label: d })))}<button class="btn" data-clr>Tozalash</button></div>
      ${table({ id: 'groups', cols, rows, perPage: 25 })}</div>`;
    tableEvents(root, draw);
    root.querySelectorAll('[data-f]').forEach(i => { i[i.tagName === 'SELECT' ? 'onchange' : 'oninput'] = e => { st[i.dataset.f] = e.target.value; resetPage('groups'); const p = e.target.selectionStart; draw(); if (i.tagName !== 'SELECT') { const n = root.querySelector(`[data-f="${i.dataset.f}"]`); n.focus(); n.setSelectionRange(p, p); } }; });
    root.querySelector('[data-clr]').onclick = () => { Object.assign(st, { q: '', direction: '', teacher: '', room: '', day: '' }); draw(); };
    root.querySelector('[data-exp]').onclick = () => exportCSV('guruhlar', cols.filter(c => c.label), rows);
    root.querySelector('[data-add]').onclick = () => groupModal({}, draw);
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => groupModal(by('groups', b.dataset.ed), draw));
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => confirmBox('Guruh arxivga o\'tkaziladi', async () => { await archive('groups', b.dataset.del); draw(); }));
  };
  draw();
}

export function groupDetail(root, { id }) {
  const g0 = by('groups', id);
  let tab = 'subj'; let gsub = ''; let debtOnly = false;
  const subjOpts = gid => groupSubjects(gid).flatMap(x => (x.split ? ['A', 'B'] : ['']).map(L => ({ v: L ? `${x.courseId}:${L}` : String(x.courseId), x, L }))); const now = new Date(); let year = now.getFullYear(), month = now.getMonth();
  const draw = () => {
    const g = by('groups', id); if (!g) return (root.innerHTML = '<div class="card empty">Guruh topilmadi</div>');
    const sts = groupStudents(g.id).sort((a, b) => a.student.fullname.localeCompare(b.student.fullname));
    const dates = lessonDates(g, year, month);
    const attDates = lessonDates(g, year, month, true), holOf = d => holidayOn(d, g.id), canHol = !S.user?.isTeacher;
    const opts = subjOpts(g.id);
    if ((tab === 'att' || tab === 'grade') && !opts.some(o => o.v === String(gsub))) gsub = opts[0]?.v || '';
    const cur = opts.find(o => o.v === String(gsub));
    const subjId = cur ? cur.x.courseId : null;
    // DAVOMAT FAN ICHIDA: har yozuv fanga (subjectId) bog'langan
    const edS = {}; const edOk = d => (edS[d] = edS[d] || attState(d, g.id)).ok; // davomat vaqti qulfi (o'qituvchilar uchun)
    const att = (sid, d) => S.data.attendance.find(a => a.groupId === g.id && a.studentId === sid && a.date === d && a.subjectId === subjId);
    // Davomat yozish: v = 'Keldi' | 'Sababli' | 'Kelmadi' | '' (tozalash)
    const setAtt = async (sid, d, v) => { const a = att(sid, d); if (v !== 'Keldi') { const og = (S.data.grades || []).find(x => x.groupId === g.id && x.studentId === sid && x.subjectId === subjId && x.date === d); if (og) await archive('grades', og.id); } if (!v) { if (a) await archive('attendance', a.id); return; } if (a?.status === v) return; await save('attendance', { ...(a || { groupId: g.id, studentId: sid, date: d, subjectId: subjId, sub: (cur?.L) || null }), status: v }); };
    const tabs = [['subj', 'Fanlar'], ['att', 'Davomat (fan)'], ['grade', 'Baholash (fan)'], ['tasks', 'Mashqlar'], ['debt', 'Qarzdorlik'], ['disc', 'Chegirma'], ['rate', 'Reyting'], ['exam', 'Imtihonlar'], ['hist', 'Tarix'], ['note', 'Izoh']];
    let panel = '';
    const monthBar = `<div style="display:flex;gap:8px;margin-bottom:14px;align-items:center"><select id="yr">${[year - 1, year, year + 1].map(y => `<option ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select><div class="seg">${MONTHS.map((m, i) => `<button class="${i === month ? 'active' : ''}" data-mo="${i}" style="padding:5px 12px">${m}</button>`).join('')}</div></div>`;
    const gL0 = cur?.L || ''; const asts = gL0 ? sts.filter(e => subOf(e, subjId) === gL0) : sts;
    const subjHead = cur ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;padding:10px;border:1px solid var(--line);border-radius:10px"><select id="gsub">${opts.map(o => `<option value="${o.v}" ${o.v === String(gsub) ? 'selected' : ''}>${esc(nameOf('courses', o.x.courseId))}${o.L ? ' — ' + o.L + ' guruh' : ''}</option>`).join('')}</select><b>${esc(nameOf('courses', subjId))}${gL0 ? ` <span class="badge pri">${gL0} guruh</span>` : ''}</b><span class="muted">O'qituvchi: ${esc(nameOf('teachers', gL0 === 'B' ? cur.x.teacherIdB : cur.x.teacherId, 'fullname'))} · ${asts.length} ta o'quvchi</span></div>` : '<div class="empty">Avval «Fanlar» tabida guruhga fan biriktiring</div>';
    if (tab === 'att') panel = !cur ? subjHead : subjHead + attTimerBar(g) + (canHol ? `<div style="display:flex;justify-content:flex-end;margin-bottom:6px"><button class="btn sm" data-hols>${ico('calDays')} Dam olish kunlari</button></div>` : '') + monthBar + (attDates.length ? `<div style="overflow-x:auto"><table class="att"><thead><tr><th style="text-align:left">TALABALAR</th>${attDates.map(d => holOf(d) ? `<th class="att-hol-h" title="${esc(holOf(d).name)}">${canHol ? `<button type="button" class="att-day" data-hday="${d}" title="Dam olishni bekor qilish">` : ''}${d.slice(8)} ${MONTHS[Number(d.slice(5, 7)) - 1].toLowerCase()}<div class="hol-tag">Dam olish</div>${canHol ? '</button>' : ''}</th>` : `<th>${!edOk(d) ? '' : `<button type="button" class="att-day" data-day="${d}" title="Shu kun barcha o'quvchilarni belgilash">`}${d.slice(8)} ${MONTHS[Number(d.slice(5, 7)) - 1].toLowerCase()}${!edOk(d) ? '' : '</button>'}</th>`).join('')}</tr></thead><tbody>${asts.map((e, i) => `<tr><td class="nm">${i + 1} ${esc(e.student.fullname)}</td>${attDates.map(d => { if (holOf(d)) return `<td class="c"><div class="cell hol" title="Dam olish: ${esc(holOf(d).name)}">—</div></td>`; const a = att(e.studentId, d); const cls = a ? (a.status === 'Keldi' ? 'y' : a.status === 'Kelmadi' ? 'n' : 's') : ''; const fut = !edOk(d); return `<td class="c"><div class="cell ${cls} ${fut ? 'dis' : ''}" data-cell data-sid="${e.studentId}" data-d="${d}">${cls === 'y' ? '✓' : cls === 'n' ? '✕' : cls === 's' ? 'S' : ''}</div></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="muted" style="font-size:12px">Katakni bosing — ✓ keldi, S sababli, ✕ kelmadi yoki tozalash. Sanani bosing — shu kun barcha o'quvchilarni birdaniga belgilash yoki kunni dam olish qilish.</p>` : '<div class="empty">Bu oyda dars kunlari yo\'q</div>');
    const gsts = asts;
    const gget = (sid, d) => (S.data.grades || []).find(x => x.groupId === g.id && x.studentId === sid && x.subjectId === subjId && x.date === d);
    // baho katagi faqat davomatda «Keldi» bo'lgan o'quvchiga chiqadi; kelmagan / sababli / davomat qilinmaganlarga — belgi
    const gradeCell = (sid, d) => {
      const a = att(sid, d), gv = gget(sid, d)?.grade || '';
      if (a?.status === 'Keldi' && d <= todayISO()) return `<td class="c"><input data-gr data-sid="${sid}" data-d="${d}" value="${gv}" style="width:42px;text-align:center;padding:4px"></td>`;
      const tip = !a ? 'Davomat qilinmagan — avval davomat qiling' : a.status === 'Kelmadi' ? 'Kelmagan — baho qo\'yilmaydi' : a.status === 'Keldi' ? 'Kelajakdagi kun' : 'Sababli — baho qo\'yilmaydi';
      return `<td class="c"><span class="gr-lock" title="${tip}${gv ? ` (avvalgi baho: ${gv})` : ''}">${ico('lock')}</span></td>`;
    };
    if (tab === 'grade') panel = !cur ? subjHead : subjHead + monthBar + `<div style="overflow-x:auto"><table class="att"><thead><tr><th style="text-align:left">TALABALAR</th>${dates.map(d => `<th>${d.slice(8)}</th>`).join('')}<th>O'rtacha</th></tr></thead><tbody>${gsts.map((e, i) => { const gs = dates.map(d => gget(e.studentId, d)?.grade).filter(Boolean); const avg = gs.length ? (sum(gs) / gs.length).toFixed(1) : '—'; return `<tr><td class="nm">${i + 1} ${esc(e.student.fullname)}</td>${dates.map(d => gradeCell(e.studentId, d)).join('')}<td class="c"><b>${avg}</b></td></tr>`; }).join('')}</tbody></table></div><p class="muted" style="font-size:12px">Baho faqat davomatda «Keldi» deb belgilangan o'quvchiga qo'yiladi. Kulf belgisi — kelmagan, sababli yoki davomat qilinmagan kun (sichqonchani ustiga olib boring).</p>`;
    if (tab === 'subj') {
      const cs = groupSubjects(g.id);
      const tl = (id, lab) => id ? `<a href="#/teachers/${id}" style="color:var(--info)">${lab ? lab + ': ' : ''}${esc(nameOf('teachers', id, 'fullname'))}</a>` : '<span class="muted">—</span>';
      const splitBlocks = cs.filter(x => x.split).map(x => {
        const thr = thresholdOf(x);
        const row = (e, L) => { const sc = scoreOf(e, x.courseId); const btns = (L === '' ? ['A', 'B'] : [L === 'A' ? 'B' : 'A']).map(T => `<button class="btn sm" style="padding:0 6px" data-mv="${e.id}|${x.courseId}|${T}" title="${T} guruhga o'tkazish">→ ${T}</button>`).join(' '); return `<div style="display:flex;justify-content:space-between;gap:6px;padding:3px 0;font-size:12.5px"><span>${esc(e.student.fullname)} <span class="badge ${sc === null ? '' : sc >= thr ? 'ok' : 'warn'}" title="Daraja bali">${sc === null ? 'ball yo\'q' : sc}</span></span><span>${btns}</span></div>`; };
        const col = (L, title, tid) => { const list = sts.filter(e => subOf(e, x.courseId) === L).sort((p, q) => (scoreOf(q, x.courseId) ?? -1) - (scoreOf(p, x.courseId) ?? -1)); return `<div><div style="font-weight:600;margin-bottom:4px">${title} <span class="badge ok">${list.length}</span> ${tid ? `<small class="muted">${esc(nameOf('teachers', tid, 'fullname'))}</small>` : ''}</div>${list.map(e => row(e, L)).join('') || '<div class="muted">bo\'sh</div>'}</div>`; };
        return `<div class="card" style="margin-top:12px;padding:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><b>${esc(nameOf('courses', x.courseId))} — bilim darajasi bo'yicha A/B <small class="muted">(A: ${thr} ball va yuqori)</small></b><span style="display:flex;gap:6px"><button class="btn sm primary" data-scores="${x.courseId}">Daraja ballarini kiritish</button><button class="btn sm" data-autosplit="${x.courseId}">Ball bo'yicha qayta bo'lish</button></span></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px">${col('A', 'A guruh (kuchli)', x.teacherId)}${col('B', "B guruh (boshlang'ich)", x.teacherIdB)}${col('', 'Taqsimlanmagan')}</div></div>`;
      }).join('');
      panel = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div class="muted">Fanlar: <b>${cs.length}</b> ta · dars jadvalida haftasiga jami <b>${sum(cs, x => subjectWeekly(x).n)}</b> para (${currentSem()}-semestr) · guruhdagi <b>${sts.length}</b> ta o'quvchi barcha fanlarga avtomatik kiritiladi</div><button class="btn primary" id="addsub">${ico('plus')} Fan biriktirish</button></div>` + table({ id: 'gsubj', cols: [{ label: 'T/r', render: (r, i) => i }, { label: 'Fan', sort: r => nameOf('courses', r.courseId), render: r => `<b>${esc(nameOf('courses', r.courseId))}</b>` }, { label: 'Fan turi', render: r => { const c = r.salaryCategory || by('courses', r.courseId)?.salaryCategory; return c ? `<span class="badge pri">${esc(catName(c) || c)}</span>` : '<span class="badge warn">belgilanmagan</span>'; } }, { label: 'Format', render: r => r.split ? '<span class="badge pri">A / B</span>' : "Butun sinf" }, { label: "O'qituvchi", render: r => r.split ? `${tl(r.teacherId, 'A')}<br>${tl(r.teacherIdB, 'B')}` : tl(r.teacherId) }, { label: 'Haftasiga dars', num: true, render: r => { const w = subjectWeekly(r); return !w.n && !w.b ? '<span class="muted" title="Dars jadvaliga kiritilgach chiqadi">jadvalda yo\'q</span>' : r.split ? `A: ${w.a} · B: ${w.b} para` : `${w.n} para`; } }, { label: "O'quv davri", render: r => r.startDate || g.startDate ? `${fdate(r.startDate || g.startDate)} — ${fdate(r.endDate || g.endDate)}` : '<span class="muted">—</span>' }, { label: 'Fan ichi', render: r => (r.split ? ['A', 'B'] : ['']).map(L => `<button class="btn sm primary" data-in="${L ? r.courseId + ':' + L : r.courseId}">Kirish${L ? ' ' + L : ''}</button>`).join(' ') }, { label: '', render: r => `<button class="btn sm" data-sed="${r.id}">${ico('edit')}</button> <button class="btn sm" data-sdel="${r.id}">${ico('trash')}</button>` }], rows: cs, empty: "Bu guruhga hali fan biriktirilmagan. «Fan biriktirish» tugmasini bosing." }) + splitBlocks;
    }
    // QARZDORLIK: oyma-oy. Talaba to'lovi (balans + yechilgan oylar) eng eski oydan boshlab taqsimlanadi;
    // har oy katagida shu oyning to'lanmagan qismi; «Jami qarz» = oylar yig'indisi (talaba sahifasidagi «To'lov jadvali» bilan bir xil hisob)
    const debtData = () => {
      const months = studyMonths(g).filter(m => m <= todayISO().slice(0, 7));
      return { months, rows: sts.map(e => ({ e, ...monthDebts({ ...e, group: g }, e.student, months) })) };
    };
    if (tab === 'debt') {
      const { months, rows } = debtData(); const shown = debtOnly ? rows.filter(r => r.debt > 0) : rows;
      const total = sum(rows, r => r.debt), cnt = rows.filter(r => r.debt > 0).length;
      const mname = m => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(2, 4)}`;
      const cell = c => !c ? '<td class="dn muted">—</td>' : !c.fee ? '<td class="dn muted" title="To\'liq chegirma">0</td>' : !c.own ? `<td class="dn dpaid" title="To'langan">${money(c.fee)}</td>` : `<td class="dn"${c.paid ? ` title="Qisman to'langan: ${money(c.paid)}"` : ''}><b class="neg">${money(c.own)}</b></td>`;
      panel = `<div class="stat-row" style="margin-bottom:12px"><div class="stat"><small>Guruh bo'yicha jami qarz</small><b class="${total ? 'neg' : 'pos'}">${money(total)}</b></div><div class="stat"><small>Qarzdorlar</small><b>${cnt} / ${rows.length}</b></div><div class="stat"><small>Oylik to'lov</small><b>${money(groupPrice(g))}</b></div></div>`
        + `<div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" id="dbo" ${debtOnly ? 'checked' : ''}> Faqat qarzdorlar</label><span class="muted" style="font-size:12.5px">Yashil — to'langan oy, qizil — shu oyning to'lanmagan summasi, «Jami qarz» — qizillar yig'indisi</span><span style="flex:1"></span><button class="btn sm" id="dbx">${ico('download')} Excelga eksport</button></div>`
        + (!months.length ? '<div class="empty">Guruhning o\'qish muddati hali boshlanmagan</div>' : `<div style="overflow-x:auto"><table class="tbl debt-tbl"><thead><tr><th>T/r</th><th>Talaba</th>${months.map(m => `<th class="dn">${mname(m)}</th>`).join('')}<th class="dn">Jami qarz</th></tr></thead><tbody>`
        + (shown.map((r, i) => `<tr><td>${i + 1}</td><td><a href="#/students/${r.e.studentId}">${esc(r.e.student.fullname)}</a>${r.e.status === 'Sinov' ? ' <span class="badge info">Sinov</span>' : ''}</td>${months.map(m => cell(r.cells[m])).join('')}<td class="dn"><b class="${r.debt ? 'neg' : 'pos'}">${money(r.debt)}</b></td></tr>`).join('') || `<tr><td colspan="${months.length + 3}" class="muted" style="text-align:center;padding:14px">${debtOnly ? "Qarzdor o'quvchi yo'q" : "Guruhda o'quvchi yo'q"}</td></tr>`)
        + `</tbody><tfoot><tr><th></th><th>Jami</th>${months.map(m => `<th class="dn">${money(sum(shown, r => r.cells[m]?.own || 0))}</th>`).join('')}<th class="dn">${money(sum(shown, r => r.debt))}</th></tr></tfoot></table></div>`);
    }
    if (tab === 'tasks') panel = '<div class="empty" style="color:var(--muted)">Mashqlar kutubxonasidan topshiriq biriktirilmagan. Sozlamalar → Kutubxona bo\'limidan material qo\'shing.</div>';
    if (tab === 'disc') panel = `<button class="btn primary" id="dsc" style="margin-bottom:10px">${ico('plus')} Chegirma qo'shish</button>` + table({ id: 'gd', cols: discountCols({ student: true }), rows: S.data.discounts.filter(d => Number(d.groupId) === g.id), empty: 'Chegirma berilmagan' });
    if (tab === 'rate') { const rows = sts.map(e => { const gs = (S.data.grades || []).filter(a => a.groupId === g.id && a.studentId === e.studentId && a.grade).map(a => a.grade); const present = S.data.attendance.filter(a => a.groupId === g.id && a.studentId === e.studentId && a.status === 'Keldi').length; return { id: e.studentId, name: e.student.fullname, avg: gs.length ? sum(gs) / gs.length : 0, present, coins: e.student.coins || 0 }; }).sort((a, b) => b.avg - a.avg || b.present - a.present); panel = table({ id: 'gr', cols: [{ label: "O'rin", render: (r, i) => i }, { label: 'Talaba', render: r => esc(r.name) }, { label: "O'rtacha baho", render: r => r.avg ? r.avg.toFixed(2) : '—' }, { label: 'Kelgan darslar', render: r => r.present }, { label: 'Tangalar', render: r => r.coins }], rows }); }
    if (tab === 'exam') panel = table({ id: 'ge', cols: [{ label: 'Imtihon', render: x => esc(nameOf('examTemplates', x.templateId)) }, { label: 'Talaba', render: x => esc(nameOf('students', x.studentId, 'fullname')) }, { label: 'Ball', render: x => x.score }, { label: 'Sana', render: x => fdate(x.date) }], rows: S.data.exams.filter(x => x.groupId === g.id), empty: 'Imtihonlar topilmadi' }) + `<button class="btn primary" id="exb" style="margin-top:10px">${ico('plus')} Imtihon natijasi kiritish</button>`;
    if (tab === 'hist') { const hs = [...S.data.removals.filter(r => r.groupId === g.id).map(r => ({ d: r.date, t: `${nameOf('students', r.studentId, 'fullname')} guruhdan chiqarildi (${r.reason || '—'})` })), ...sts.map(e => ({ d: e.joinedAt, t: `${e.student.fullname} guruhga qo'shildi` }))].sort((a, b) => String(b.d).localeCompare(String(a.d))); panel = hs.map(h => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="muted">${fdate(h.d)}</span> &nbsp; ${esc(h.t)}</div>`).join('') || '<div class="empty">Tarix bo\'sh</div>'; }
    if (tab === 'note') panel = `<div class="fld"><label>Guruh haqida izoh</label><textarea id="gn" rows="6">${esc(g.note || '')}</textarea></div><button class="btn primary" id="gnb" style="margin-top:8px">Saqlash</button>`;
    const dot = e => e.status === 'Sinov' ? '#06b6d4' : e.status === 'Muzlatilgan' ? '#facc15' : e.student.balance < 0 ? '#ef4444' : '#22c55e';
    root.innerHTML = `<div class="split"><div class="stack"><div class="card"><div style="display:flex;justify-content:space-between"><h3 style="font-size:16px">${esc(g.name)}</h3><button class="btn sm" data-edit>${ico('edit')}</button></div>
        <div style="margin-top:8px;font-size:13px;line-height:1.7"><div><b>Yo'nalish:</b> ${esc(nameOf('directions', g.directionId))}</div><div><b>To'lov (yo'nalish bo'yicha):</b> yiliga ${som(groupPrice(g) * 10)} · oyiga ${som(groupPrice(g))}</div><div><b>Fanlar:</b> ${groupSubjects(g.id).map(x => `<span class="tagc">${esc(nameOf('courses', x.courseId))}${x.split ? ' (A/B)' : ''}</span>`).join('') || '—'}</div><div><b>Boshlanish sanasi:</b> ${fdate(g.startDate)}</div><div><b>Tugash sanasi:</b> ${fdate(g.endDate)}</div>${g.telegram ? `<div><b>Telegram guruhi:</b> <a href="${esc(tgUrl(g.telegram))}" target="_blank">${esc(g.telegram)}</a></div>` : ''}<div><b>Dars kunlari:</b> ${(g.days || []).map(d => `<span style="color:var(--info)">${d}</span>`).join(', ')}</div></div>
        <hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><div style="font-size:11px;display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px"><span><i class="dotc" style="background:#ef4444"></i>Qarzdorlar</span><span><i class="dotc" style="background:#06b6d4"></i>Sinov</span><span><i class="dotc" style="background:#22c55e"></i>Faol</span><span><i class="dotc" style="background:#facc15"></i>Muzlatilgan</span></div>
        ${sts.map((e, i) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;font-size:12.5px"><span style="min-width:0;flex:1">${i + 1} <i class="dotc" style="background:${dot(e)}"></i><a href="#/students/${e.studentId}">${esc(e.student.fullname)}</a></span><span style="display:flex;gap:4px;align-items:center"><small class="muted" style="white-space:nowrap">${esc(e.student.phone || '')}</small><button class="btn sm" data-rm="${e.id}" style="padding:1px 6px">${ico('x')}</button></span></div>`).join('') || '<div class="muted">Talabalar yo\'q</div>'}
        <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap"><button class="btn sm primary" data-addst>${ico('plus')} Talaba qo'shish</button><button class="btn sm" data-sms>${ico('mail')} SMS</button><button class="btn sm" data-exp>${ico('download')} Excel</button></div></div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<div class="tab ${k === tab ? 'active' : ''}" data-tab="${k}">${l}</div>`).join('')}</div>${panel}</div></div>`;
    tableEvents(root, draw);
    root.querySelector('[data-unlock-att]')?.addEventListener('click', () => attUnlockModal(g, draw));
    root.querySelectorAll('[data-unl-close]').forEach(b => b.onclick = () => confirmBox('Ochib berish bekor qilinadi — davomat yana yopiladi', async () => { await archive('attUnlocks', b.dataset.unlClose); draw(); }));
    // taymer: har soniyada yangilanadi; vaqt tugasa sahifa qayta chiziladi (qulf holati o'zgaradi)
    clearInterval(window.__attT);
    if (root.querySelector('[data-att-timer]')) window.__attT = setInterval(() => { const els = document.querySelectorAll('[data-att-timer]'); if (!els.length) return clearInterval(window.__attT); for (const el of els) { const left = Number(el.dataset.until) - Date.now(); if (left <= 0) { clearInterval(window.__attT); return draw(); } el.textContent = hms(left); } }, 1000);
    root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { tab = t.dataset.tab; draw(); });
    root.querySelectorAll('[data-mo]').forEach(b => b.onclick = () => { month = Number(b.dataset.mo); draw(); });
    root.querySelector('#yr')?.addEventListener('change', e => { year = Number(e.target.value); draw(); });
    root.querySelector('[data-edit]').onclick = () => groupModal(g, draw);
    root.querySelector('#addsub')?.addEventListener('click', () => subjectModal({ groupId: g.id, after: draw }));
    root.querySelectorAll('[data-sed]').forEach(b => b.onclick = () => subjectModal({ groupId: g.id, rec: by('classSubjects', b.dataset.sed), after: draw }));
    root.querySelectorAll('[data-sdel]').forEach(b => b.onclick = () => confirmBox('Fan guruhdan olib tashlanadi', async () => { await archive('classSubjects', b.dataset.sdel); draw(); }));
    root.querySelectorAll('[data-mv]').forEach(b => b.onclick = async () => { const [eid, cid, to] = b.dataset.mv.split('|'); const en = by('enrollments', eid); await save('enrollments', { id: en.id, sub: { ...(en.sub || {}), [cid]: to } }); draw(); });
    root.querySelectorAll('[data-autosplit]').forEach(b => b.onclick = () => confirmBox("Ball kiritilgan o'quvchilar chegara ball bo'yicha A/B ga qayta joylanadi (qo'lda o'tkazilganlar ham)", async () => { const n = await balanceSubgroups(g.id, { force: true }); toast(`${n || 0} ta o'quvchi qayta joylandi`, 'ok'); draw(); }));
    root.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { gsub = b.dataset.in; tab = 'att'; draw(); });
    root.querySelectorAll('[data-scores]').forEach(b => b.onclick = () => {
      const cid = Number(b.dataset.scores); const x = groupSubjects(g.id).find(y => y.courseId === cid); const thr = thresholdOf(x);
      const body = `<p class="muted" style="margin-top:0">Daraja testi yoki o'qituvchi bahosi (0-100). <b>${thr}</b> va undan yuqori — A guruh, past — B guruh. Bo'sh qoldirilsa — taqsimlanmagan.</p><div style="max-height:55vh;overflow:auto">${sts.map(e => `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><span>${esc(e.student.fullname)}</span><input type="number" min="0" max="100" data-sc="${e.id}" value="${scoreOf(e, cid) ?? ''}" style="width:80px;text-align:center"></div>`).join('')}</div>`;
      modal({ title: `${nameOf('courses', cid)} — daraja ballari`, body, onOk: async ov => {
        for (const inp of ov.querySelectorAll('[data-sc]')) {
          const en = by('enrollments', inp.dataset.sc); const v = inp.value === '' ? null : Math.max(0, Math.min(100, Number(inp.value)));
          if (v === scoreOf(en, cid)) continue;
          const L = levelOf(v, thr);
          await api(`/api/enrollments/${en.id}`, 'PUT', { score: { ...(en.score || {}), [cid]: v }, sub: { ...(en.sub || {}), [cid]: L } });
        }
        await load(); toast("Ballar saqlandi, o'quvchilar A/B ga joylandi", 'ok'); draw();
      } });
    });
    root.querySelector('#gsub')?.addEventListener('change', e => { gsub = e.target.value; draw(); });
    root.querySelector('[data-addst]').onclick = () => addToGroupModal({ groupId: g.id, after: draw });
    root.querySelector('[data-sms]').onclick = () => smsModal(sts.map(e => e.student));
    root.querySelector('[data-exp]').onclick = () => exportCSV('guruh-' + g.id, [{ label: 'Talaba', key: 'n' }, { label: 'Telefon', key: 'p' }, { label: 'Balans', key: 'b' }], sts.map(e => ({ n: e.student.fullname, p: e.student.phone, b: e.student.balance })));
    root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => removeFromGroup(by('enrollments', b.dataset.rm), draw));
    root.querySelector('#dsc')?.addEventListener('click', () => discountModal({ groupId: g.id, after: draw }));
    bindDiscountDel(root, draw);
    root.querySelector('#dbo')?.addEventListener('change', e => { debtOnly = e.target.checked; draw(); });
    root.querySelector('#dbx')?.addEventListener('click', () => { const { months, rows } = debtData(); exportCSV(`qarzdorlik-${g.name}`, [{ label: 'Talaba', csv: r => r.e.student.fullname }, { label: 'Telefon', csv: r => r.e.student.phone || '' }, ...months.map(m => ({ label: `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`, csv: r => r.cells[m] ? r.cells[m].own : '' })), { label: 'Jami qarz', csv: r => r.debt }], debtOnly ? rows.filter(r => r.debt > 0) : rows); });
    root.querySelector('#gnb')?.addEventListener('click', async () => { await save('groups', { ...g, note: root.querySelector('#gn').value }); toast('Saqlandi', 'ok'); });
    root.querySelector('#exb')?.addEventListener('click', () => { const fields = [{ key: 'templateId', label: 'Imtihon shabloni', type: 'select', ref: 'examTemplates', required: true }, { key: 'studentId', label: 'Talaba', type: 'select', options: sts.map(e => ({ value: e.studentId, label: e.student.fullname })), numeric: true, required: true }, { key: 'score', label: 'Ball', type: 'number', required: true }, { key: 'date', label: 'Sana', type: 'date', default: todayISO() }]; modal({ title: 'Imtihon natijasi', body: formHTML(fields, { date: todayISO() }), onOk: async ov => { const d = readForm(ov, fields); await save('exams', { ...d, groupId: g.id, studentId: Number(d.studentId) }); draw(); } }); });
    // davomat katakchalari
    root.querySelectorAll('[data-cell]').forEach(c => c.onclick = e => {
      e.stopPropagation(); if (c.classList.contains('dis')) return;
      const sid = Number(c.dataset.sid), d = c.dataset.d;
      attPop(c, att(sid, d)?.status || '', async v => { await setAtt(sid, d, v); draw(); });
    });
    root.querySelectorAll('[data-day]').forEach(b => b.onclick = e => {
      e.stopPropagation(); const d = b.dataset.day;
      attPop(b, '', async v => { if (v === '__hol') return holidayModal(draw, { groupId: g.id, date: d }); await Promise.all(asts.map(x => setAtt(x.studentId, d, v))); toast(v ? `${fdate(d)}: ${asts.length} ta o'quvchi — ${ATT_LBL[v].toLowerCase()}` : `${fdate(d)}: davomat tozalandi`, 'ok'); draw(); }, true, canHol);
    });
    root.querySelector('[data-hols]')?.addEventListener('click', () => holidayModal(draw, { groupId: g.id }));
    root.querySelectorAll('[data-hday]').forEach(b => b.onclick = e => {
      e.stopPropagation(); const h = holOf(b.dataset.hday); if (!h) return;
      confirmBox(`«${h.name}» dam olishi bekor qilinadi${h.to && h.to !== h.date ? ` (${fdate(h.date)} — ${fdate(h.to)} — butun oraliq)` : ''}${h.groupId ? '' : ' — bu barcha guruhlar uchun umumiy dam olish'}`, async () => { await archive('holidays', h.id); toast('Dam olish bekor qilindi', 'ok'); draw(); });
    });
    root.querySelectorAll('[data-gr]').forEach(i => i.onchange = async () => {
      const sid = Number(i.dataset.sid), d = i.dataset.d; const v = i.value === '' ? null : Math.min(5, Math.max(1, Number(i.value)));
      const cg = gget(sid, d); if (cg) { if (v === null) await archive('grades', cg.id); else await save('grades', { ...cg, grade: v }); } else if (v !== null) await save('grades', { groupId: g.id, studentId: sid, subjectId: subjId, date: d, grade: v });
      draw();
    });
  };
  draw();
}
