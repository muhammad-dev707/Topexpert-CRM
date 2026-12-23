import { S, api, load, loadArchive, stBadge, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, modal, formHTML, readForm, confirmBox, save, archive, toast, exportCSV, todayISO, editModal, sum, setHeaderAvatar } from './core.js';
import { crudPage } from './crud.js';

// ---- Arxiv (arxivlangan yozuvlarni ko'rish / tiklash / butunlay o'chirish)
const ARCH = {
  lids: { col: 'lids', title: 'Lidlar arxivi', cols: [['FISH', r => r.name], ['Telefon raqam', r => r.phone], ["Yo'nalish", r => nameOf('directions', r.directionId)], ["Bo'lim", r => nameOf('stages', r.stageId)], ['Yaratilgan vaqti', r => fdate(r._createdAt)], ['Izoh', r => r.note]] },
  student: { col: 'students', title: 'Talabalar arxivi', cols: [['FISH', r => r.fullname], ['Telefon raqam', r => r.phone], ['Balans', r => money(r.balance)]] },
  teachers: { col: 'teachers', title: "O'qituvchilar arxivi", cols: [['FISH', r => r.fullname], ['Telefon', r => r.phone], ['Ish haqi', r => r.salary], ['Maosh turi', r => r.salaryType]] },
  worker: { col: 'workers', title: 'Xodimlar arxivi', cols: [['FISH', r => r.fullname], ['Ish haqi', r => money(r.salary)], ['Maosh turi', r => r.salaryType], ['Lavozim', r => nameOf('roles', r.roleId)]] },
  directions: { col: 'directions', title: "Yo'nalishlar arxivi", cols: [['Nomi', r => r.name], ["O'qish muddati", r => r.startDate ? `${fdate(r.startDate)} — ${fdate(r.endDate)}` : ''], ["To'lov summasi", r => money(r.price)]] },
  groups: { col: 'groups', title: 'Guruhlar arxivi', cols: [['Nomi', r => r.name], ["Yo'nalish", r => nameOf('directions', r.directionId)], ['Kunlar', r => (r.days || []).join(', ')]] },
  payments: { col: 'payments', title: "To'lovlar arxivi", cols: [['Sana', r => fdate(r.date)], ['FISH', r => nameOf('students', r.studentId, 'fullname')], ['Narx', r => money(r.amount)], ["To'lov usuli", r => nameOf('paymentTypes', r.methodId)], ['Guruh', r => nameOf('groups', r.groupId)]] },
  expenses: { col: 'expenses', title: 'Xarajatlar arxivi', cols: [['Sabab', r => r.reason], ['Tur', r => nameOf('expenseCategories', r.categoryId)], ['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)]] },
  incomes: { col: 'incomes', title: "Qo'shimcha daromadlar arxivi", cols: [['Narx', r => money(r.amount)], ['Sana', r => fdate(r.date)], ['Daromad turi', r => r.product], ['Xaridor', r => r.buyer], ['Izoh', r => r.note]] },
  bonuses: { col: 'bonuses', title: 'Bonuslar arxivi', cols: [['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)], ['Hodim', r => nameOf('workers', r.workerId, 'fullname')], ['Izoh', r => r.note]] },
  salaries: { col: 'salaries', title: 'Ish haqi arxivi', cols: [['Hodim', r => r.ownerType === 'worker' ? nameOf('workers', r.ownerId, 'fullname') : nameOf('teachers', r.ownerId, 'fullname')], ['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)], ['Izoh', r => r.note]] },
};
export const ARCH_ITEMS = [['Lidlar', 'lids'], ['Talabalar', 'student'], ["O'qituvchilar", 'teachers'], ['Xodimlar', 'worker'], ["Yo'nalishlar", 'directions'], ['Guruhlar', 'groups'], ["To'lovlar", 'payments'], ['Xarajatlar', 'expenses'], ["Qo'shimcha daromadlar", 'incomes'], ['Bonuslar', 'bonuses'], ['Ish haqi', 'salaries']];
export async function archivePage(root, { kind }) {
  const cfg = ARCH[kind]; if (!cfg) return (root.innerHTML = '<div class="card empty">Topilmadi</div>');
  await loadArchive(); let q = '';
  const draw = () => {
    let rows = (S.arch[cfg.col] || []).slice().sort((a, b) => String(b._archivedAt).localeCompare(String(a._archivedAt)));
    if (q) rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
    const cols = [{ label: 'T/r', render: (r, i) => i }, ...cfg.cols.map(([l, f]) => ({ label: l, render: r => esc(f(r) ?? '') })), ...(cfg.col === 'students' ? [{ label: 'Status', render: () => stBadge('Chetlashgan'), csv: () => 'Chetlashgan' }] : []), { label: "O'chirilgan sana", render: r => fdate(r._archivedAt) }, { label: 'Harakatlar', render: r => `<button class="btn sm ok" data-rest="${r.id}">Tiklash</button> <button class="btn sm danger" data-hard="${r.id}">${ico('trash')}</button>`, csv: () => '' }];
    root.innerHTML = `<div class="page-head"><h2>${cfg.title}</h2><div class="sp"></div><button class="btn" data-exp>${ico('download')} Eksport</button></div><div class="card"><div class="filters"><input data-q placeholder="Qidirish..." value="${esc(q)}"></div>${table({ id: 'arch' + kind, cols, rows, empty: 'Arxiv bo\'sh' })}</div>`;
    tableEvents(root, draw);
    root.querySelector('[data-q]').oninput = e => { q = e.target.value; const p = e.target.selectionStart; draw(); const n = root.querySelector('[data-q]'); n.focus(); n.setSelectionRange(p, p); };
    root.querySelector('[data-exp]').onclick = () => exportCSV('arxiv-' + kind, cols.filter(c => c.label && c.label !== 'Harakatlar'), rows);
    root.querySelectorAll('[data-rest]').forEach(b => b.onclick = async () => { await api(`/api/${cfg.col}/${b.dataset.rest}/restore`, 'POST');
      // yo'nalish tiklansa — u bilan birga arxivlangan guruhlar ham qaytadi
      if (cfg.col === 'directions') for (const g of (S.arch.groups || []).filter(g => g.archivedByDirection === Number(b.dataset.rest))) { await api(`/api/groups/${g.id}/restore`, 'POST'); await api(`/api/groups/${g.id}`, 'PUT', { archivedByDirection: null }); }
      await load(); await loadArchive(); toast('Tiklandi', 'ok'); draw(); });
    root.querySelectorAll('[data-hard]').forEach(b => b.onclick = () => confirmBox("Yozuv butunlay o'chiriladi va qaytarib bo'lmaydi!", async () => { await api(`/api/${cfg.col}/${b.dataset.hard}?hard=1`, 'DELETE'); await loadArchive(); draw(); }, "O'chirish"));
  };
  draw();
}

// ---- Market
export function market(root) {
  const items = [['Zoom integratsiyasi', 'Onlayn darslar uchun Zoom xonalari', 'cal', 150000], ['Ota-ona boti', 'Telegram orqali baho/davomat xabarlari', 'msg', 100000], ['Talaba ilovasi', 'Mobil ilova: jadval, baho, tangalar', 'grad', 300000], ['Online to\'lov', 'Payme va Click ulanishi', 'money', 0], ['IP telefoniya', "Qo'ng'iroqlarni CRM ga ulash", 'phone', 200000], ['Test platformasi', 'Onlayn testlar va imtihonlar', 'task', 120000], ['Kutubxona+', 'Audio va video materiallar', 'box', 90000], ['AI yordamchi', 'Hisobotlar bo\'yicha tavsiyalar', 'star', 250000]];
  const have = (S.data.settings[0] || {}).market || {};
  root.innerHTML = `<div class="page-head"><h2>Market</h2></div><div class="market">${items.map(([n, d, ic, p]) => `<div class="card"><span class="ico" style="width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--primary-l);color:var(--primary)">${ico(ic)}</span><h4>${n}</h4><p class="muted" style="margin:0 0 12px">${d}</p><div style="display:flex;justify-content:space-between;align-items:center"><b>${p ? money(p) + " so'm/oy" : 'Bepul'}</b><button class="btn sm ${have[n] ? 'ok' : 'primary'}" data-m="${n}">${have[n] ? 'Yoqilgan ✓' : 'Yoqish'}</button></div></div>`).join('')}</div>`;
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => { const st = S.data.settings[0]; const cur = { ...(st.market || {}) }; cur[b.dataset.m] = !cur[b.dataset.m]; await save('settings', { ...st, market: cur }); market(root); });
}

// ---- Vazifalar
export function tasks(root) {
  const draw = () => {
    const fields = [{ key: 'title', label: 'Nomi', required: true }, { key: 'note', label: 'Izoh', type: 'textarea' }, { key: 'due', label: 'Topshirish muddati', type: 'date' }, { key: 'assigneeId', label: "Mas'ul xodim", type: 'select', ref: 'workers', refLabel: 'fullname' }];
    const list = S.data.tasks.slice().sort((a, b) => Number(a.done) - Number(b.done) || String(a.due).localeCompare(String(b.due)));
    root.innerHTML = `<div class="page-head"><h2>Vazifalar</h2><div class="sp"></div><button class="btn primary" data-add>${ico('plus')} Yangi vazifa</button></div><div class="card">${list.map(t => `<div style="display:flex;gap:12px;align-items:center;padding:12px 4px;border-bottom:1px solid var(--line)"><input type="checkbox" data-done="${t.id}" ${t.done ? 'checked' : ''}><div style="flex:1;${t.done ? 'text-decoration:line-through;color:var(--muted)' : ''}"><b>${esc(t.title)}</b><br><small class="muted">${esc(nameOf('workers', t.assigneeId, 'fullname'))} · muddat: ${fdate(t.due)} ${!t.done && t.due < todayISO() ? '<span class="badge bad">Muddati o\'tgan</span>' : ''}</small></div><button class="btn sm" data-ed="${t.id}">${ico('edit')}</button><button class="btn sm" data-del="${t.id}">${ico('trash')}</button></div>`).join('') || '<div class="empty">Vazifalar yo\'q</div>'}</div>`;
    root.querySelector('[data-add]').onclick = () => editModal({ col: 'tasks', title: 'Yangi vazifa', fields, rec: { assigneeId: S.user.id, done: false }, after: draw });
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editModal({ col: 'tasks', fields, rec: by('tasks', b.dataset.ed), after: draw }));
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await archive('tasks', b.dataset.del); draw(); });
    root.querySelectorAll('[data-done]').forEach(c => c.onchange = async () => { await save('tasks', { ...by('tasks', c.dataset.done), done: c.checked }); draw(); });
  };
  draw();
}

// ---- Xabarnomalar
export function notifications(root) {
  const draw = () => {
    const list = S.data.notifications.slice().reverse();
    root.innerHTML = `<div class="page-head"><h2>Bildirishnomalar</h2><div class="sp"></div><button class="btn" data-all>Hammasini o'qilgan deb belgilash</button></div><div class="card">${list.map(n => `<div style="padding:12px 4px;border-bottom:1px solid var(--line);${n.read ? 'color:var(--muted)' : 'font-weight:600'}">${esc(n.text)} <small class="muted" style="font-weight:400">· ${fdate(n._createdAt)}</small></div>`).join('') || '<div class="empty" style="color:var(--muted)">Xabarlar yo\'q</div>'}</div>`;
    root.querySelector('[data-all]').onclick = async () => { for (const n of S.data.notifications.filter(x => !x.read)) await save('notifications', { ...n, read: true }); draw(); };
  };
  draw();
}

// ---- Xodimlar davomati (kelish/ketish)
// ---- Xodimlar davomati: xodimlar va o'qituvchilar — kelgan/ketgan vaqt, ishlagan vaqt, kechikish (kunlik / haftalik / oylik)
// workerAttendance yozuvi: { workerId | teacherId, date, came:'HH:MM', left:'HH:MM' }
export const workTimes = () => { const s = (S.data.settings || [])[0] || {}; return { start: s.workStart || '09:00', end: s.workEnd || '17:30' }; };
const toMin = hm => { const [h, m] = String(hm || '').split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null; };
export const durTxt = min => min == null ? '—' : `${Math.floor(min / 60)} soat ${String(min % 60).padStart(2, '0')} daq`;
export const lateMin = (a, start = workTimes().start) => { const c = toMin(a?.came), s = toMin(start); return c != null && c > s ? c - s : 0; };
export const workedMin = a => { const c = toMin(a?.came), l = toMin(a?.left); return c != null && l != null && l > c ? l - c : null; };
export const staffPeople = () => [
  ...S.data.workers.map(w => ({ key: 'w' + w.id, id: w.id, kind: 'worker', fullname: w.fullname, role: w.position || nameOf('roles', w.roleId) })),
  ...S.data.teachers.map(t => ({ key: 't' + t.id, id: t.id, kind: 'teacher', fullname: t.fullname, role: "O'qituvchi" })),
];
export const attOf = (p, date) => S.data.workerAttendance.find(a => a.date === date && (p.kind === 'teacher' ? a.teacherId === p.id : a.workerId === p.id && !a.teacherId));

export function workerAttendance(root) {
  const t = todayISO();
  const st = { view: 'day', date: t, week: t, month: t.slice(0, 7), who: '', q: '' };
  const nowHM = () => new Date().toTimeString().slice(0, 5);
  const monday = d => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10) === d ? d : new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const addD = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const range = () => {
    if (st.view === 'day') return [st.date, st.date];
    if (st.view === 'week') { const m = monday(st.week); return [m, addD(m, 6)]; }
    const [y, mo] = st.month.split('-').map(Number); return [st.month + '-01', `${st.month}-${String(new Date(y, mo, 0).getDate()).padStart(2, '0')}`];
  };
  const people = () => staffPeople().filter(p => (!st.who || p.kind === st.who) && (!st.q || p.fullname.toLowerCase().includes(st.q.toLowerCase())));
  const recsOf = (p, from, to) => S.data.workerAttendance.filter(a => a.date >= from && a.date <= to && (p.kind === 'teacher' ? a.teacherId === p.id : a.workerId === p.id && !a.teacherId)).sort((x, y) => x.date.localeCompare(y.date));
  const kindBadge = p => p.kind === 'teacher' ? '<span class="badge info">O\'qituvchi</span>' : '<span class="badge">Xodim</span>';
  const lateBadge = m => m ? `<span class="badge bad">${durTxt(m)} kech</span>` : '<span class="badge ok">O\'z vaqtida</span>';

  const editModal2 = (p, date, after) => {
    const a = attOf(p, date);
    const F = [{ key: 'came', label: 'Kelgan vaqti', type: 'time', required: true }, { key: 'left', label: 'Ketgan vaqti', type: 'time' }];
    modal({ title: `${esc(p.fullname)} — ${fdate(date)}`, size: 'sm', body: formHTML(F, a || { came: workTimes().start }), onOk: async ov => {
      const d = readForm(ov, F);
      if (d.left && d.left <= d.came) throw new Error("Ketgan vaqti kelgan vaqtidan keyin bo'lishi kerak");
      await save('workerAttendance', { ...(a || { date, ...(p.kind === 'teacher' ? { teacherId: p.id } : { workerId: p.id }) }), came: d.came, left: d.left || '' });
      toast('Saqlandi', 'ok'); after();
    } });
  };
  const detailModal = (p, from, to) => {
    const rs = recsOf(p, from, to);
    modal({ title: `${esc(p.fullname)} — ${fdate(from)} … ${fdate(to)}`, size: 'lg', footer: false, body: table({ id: 'wad', cols: [
      { label: 'Sana', render: a => fdate(a.date) }, { label: 'Keldi', render: a => esc(a.came || '—') }, { label: 'Ketdi', render: a => esc(a.left || '—') },
      { label: 'Ishlagan vaqt', render: a => durTxt(workedMin(a)) }, { label: 'Holati', render: a => lateBadge(lateMin(a)) }], rows: rs, perPage: 40, empty: 'Bu davrda kelmagan' }) });
  };

  const draw = () => {
    const [from, to] = range(); const W = workTimes(); const isToday = st.view === 'day' && st.date === t;
    const ps = people();
    let cols, rows, summary = '';
    if (st.view === 'day') {
      rows = ps.map(p => ({ ...p, a: attOf(p, st.date) }));
      const came = rows.filter(r => r.a), late = came.filter(r => lateMin(r.a));
      summary = `<div class="kpi-grid" style="margin-bottom:12px">${[['Jami', rows.length], ['Kelgan', came.length], ['Kelmagan', rows.length - came.length], ['Kech qolgan', late.length], ['Hali ketmagan', came.filter(r => !r.a.left).length]].map(([l, v]) => `<div class="card kpi"><div class="top">${l}</div><div class="val">${v}</div></div>`).join('')}</div>`;
      cols = [{ label: 'T/r', render: (r, i) => i }, { label: 'F.I.Sh', sort: r => r.fullname, render: r => `<b>${esc(r.fullname)}</b><br><small class="muted">${esc(r.role || '')}</small>`, csv: r => r.fullname }, { label: 'Turi', render: kindBadge, csv: r => r.kind === 'teacher' ? "O'qituvchi" : 'Xodim' },
        { label: 'Keldi', sort: r => r.a?.came || '99', render: r => r.a ? `<b>${esc(r.a.came)}</b>` : (isToday ? `<button class="btn sm primary" data-in="${r.key}">Keldi</button>` : '<span class="badge warn">Kelmagan</span>'), csv: r => r.a?.came || 'Kelmagan' },
        { label: 'Ketdi', render: r => r.a?.left ? `<b>${esc(r.a.left)}</b>` : r.a && isToday ? `<button class="btn sm" data-out="${r.key}">Ketdi</button>` : '—', csv: r => r.a?.left || '' },
        { label: 'Ishlagan vaqt', sort: r => workedMin(r.a) || 0, render: r => durTxt(workedMin(r.a)), csv: r => durTxt(workedMin(r.a)) },
        { label: 'Kechikish', sort: r => lateMin(r.a), render: r => r.a ? lateBadge(lateMin(r.a)) : '—', csv: r => r.a ? lateMin(r.a) + ' daq' : '' },
        { label: '', render: r => `<button class="btn sm" data-ed="${r.key}" title="Vaqtni qo'lda kiritish / tahrirlash">${ico('edit')}</button>${r.a ? ` <button class="btn sm" data-reset="${r.key}" title="Belgini o'chirish">${ico('x')}</button>` : ''}`, csv: () => '' }];
    } else {
      rows = ps.map(p => { const rs = recsOf(p, from, to); const lates = rs.map(a => lateMin(a)).filter(Boolean); const worked = rs.map(workedMin).filter(x => x != null); const cameAvg = rs.length ? Math.round(rs.reduce((s, a) => s + (toMin(a.came) || 0), 0) / rs.length) : null;
        return { ...p, days: rs.length, lateDays: lates.length, lateTotal: lates.reduce((s, x) => s + x, 0), worked: worked.reduce((s, x) => s + x, 0), noLeft: rs.filter(a => !a.left).length, cameAvg }; });
      const hm = m => m == null ? '—' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      cols = [{ label: 'T/r', render: (r, i) => i }, { label: 'F.I.Sh', sort: r => r.fullname, render: r => `<a href="#" data-det="${r.key}"><b>${esc(r.fullname)}</b></a><br><small class="muted">${esc(r.role || '')}</small>`, csv: r => r.fullname }, { label: 'Turi', render: kindBadge, csv: r => r.kind === 'teacher' ? "O'qituvchi" : 'Xodim' },
        { label: 'Kelgan kunlar', num: true, sort: r => r.days, render: r => r.days, csv: r => r.days },
        { label: "O'rtacha kelish", render: r => hm(r.cameAvg), csv: r => hm(r.cameAvg) },
        { label: 'Kech qolgan kunlar', num: true, sort: r => r.lateDays, render: r => r.lateDays ? `<span class="neg"><b>${r.lateDays}</b></span>` : '0', csv: r => r.lateDays },
        { label: 'Jami kechikish', sort: r => r.lateTotal, render: r => r.lateTotal ? durTxt(r.lateTotal) : '—', csv: r => r.lateTotal + ' daq' },
        { label: 'Jami ishlagan vaqt', sort: r => r.worked, render: r => durTxt(r.worked), csv: r => durTxt(r.worked) },
        { label: 'Ketish belgilanmagan', num: true, render: r => r.noLeft || '0', csv: r => r.noLeft },
        { label: '', render: r => `<button class="btn sm" data-det="${r.key}">Kunlar bo'yicha</button>`, csv: () => '' }];
      summary = `<div class="kpi-grid" style="margin-bottom:12px">${[['Kelish (jami kun)', sum(rows, r => r.days)], ['Kechikishlar', sum(rows, r => r.lateDays)], ['Jami kechikish', durTxt(sum(rows, r => r.lateTotal))], ['Jami ishlangan', durTxt(sum(rows, r => r.worked))]].map(([l, v]) => `<div class="card kpi"><div class="top">${l}</div><div class="val ${String(v).length > 8 ? 'sm' : ''}">${v}</div></div>`).join('')}</div>`;
    }
    const picker = st.view === 'day' ? `<input type="date" data-date value="${st.date}">` : st.view === 'week' ? `<input type="date" data-week value="${st.week}" title="Haftadagi istalgan kun"><span class="muted">${fdate(from)} — ${fdate(to)}</span>` : `<input type="month" data-month value="${st.month}">`;
    root.innerHTML = `<div class="page-head"><h2>Xodimlar davomati</h2><div class="sp"></div><span class="muted">Ish vaqti: <b>${W.start} — ${W.end}</b></span><button class="btn" data-times>${ico('clock')} Ish vaqti</button><button class="btn" data-exp>${ico('download')} Eksport</button></div>
      <div class="card"><div class="filters">
        <div class="seg">${[['day', 'Kunlik'], ['week', 'Haftalik'], ['month', 'Oylik']].map(([v, l]) => `<button class="btn sm ${st.view === v ? 'primary' : ''}" data-view="${v}">${l}</button>`).join('')}</div>
        ${picker}
        <select data-who><option value="">Xodimlar va o'qituvchilar</option><option value="worker" ${st.who === 'worker' ? 'selected' : ''}>Faqat xodimlar</option><option value="teacher" ${st.who === 'teacher' ? 'selected' : ''}>Faqat o'qituvchilar</option></select>
        <input data-q placeholder="F.I.Sh bo'yicha" value="${esc(st.q)}"></div>
        ${summary}${table({ id: 'wa' + st.view, cols, rows, perPage: 50, empty: 'Xodim topilmadi' })}</div>`;
    tableEvents(root, draw);
    const P = k => staffPeople().find(p => p.key === k);
    root.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { st.view = b.dataset.view; draw(); });
    root.querySelector('[data-date]')?.addEventListener('change', e => { st.date = e.target.value || t; draw(); });
    root.querySelector('[data-week]')?.addEventListener('change', e => { st.week = e.target.value || t; draw(); });
    root.querySelector('[data-month]')?.addEventListener('change', e => { st.month = e.target.value || t.slice(0, 7); draw(); });
    root.querySelector('[data-who]').onchange = e => { st.who = e.target.value; draw(); };
    root.querySelector('[data-q]').oninput = e => { st.q = e.target.value; const pos = e.target.selectionStart; draw(); const i = root.querySelector('[data-q]'); i.focus(); i.setSelectionRange(pos, pos); };
    root.querySelector('[data-exp]').onclick = () => exportCSV(`xodimlar-davomati-${from}_${to}`, cols.filter(c => c.label && c.label !== 'T/r'), rows);
    root.querySelector('[data-times]').onclick = () => { const F = [{ key: 'workStart', label: 'Ish boshlanishi (shundan keyin kelsa — kechikish)', type: 'time', required: true }, { key: 'workEnd', label: 'Ish tugashi', type: 'time', required: true }];
      modal({ title: 'Ish vaqti', size: 'sm', body: formHTML(F, { workStart: W.start, workEnd: W.end }), onOk: async ov => { const d = readForm(ov, F); if (d.workEnd <= d.workStart) throw new Error("Tugash vaqti boshlanishdan keyin bo'lsin"); await save('settings', { ...((S.data.settings || [])[0] || {}), ...d }); toast('Saqlandi', 'ok'); draw(); } }); };
    root.querySelectorAll('[data-in]').forEach(b => b.onclick = async () => { const p = P(b.dataset.in); if (attOf(p, t)) return draw(); await save('workerAttendance', { ...(p.kind === 'teacher' ? { teacherId: p.id } : { workerId: p.id }), date: t, came: nowHM(), left: '' }); draw(); });
    root.querySelectorAll('[data-out]').forEach(b => b.onclick = async () => { const a = attOf(P(b.dataset.out), t); if (a) await save('workerAttendance', { ...a, left: nowHM() }); draw(); });
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editModal2(P(b.dataset.ed), st.date, draw));
    root.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => confirmBox("Shu kungi davomat belgisi o'chiriladi", async () => { const a = attOf(P(b.dataset.reset), st.date); if (a) await archive('workerAttendance', a.id); draw(); }, "O'chirish"));
    root.querySelectorAll('[data-det]').forEach(b => b.onclick = e => { e.preventDefault(); detailModal(P(b.dataset.det), from, to); });
  };
  draw();
}

// ---- Takliflar
export const feedbackPage = crudPage({ id: 'fb', col: 'feedback', title: 'Takliflar', addLabel: 'Taklif yuborish', fields: [{ key: 'message', label: 'Xabar', type: 'textarea', required: true }], transform: d => ({ ...d, user: S.user.fullname }), cols: [{ label: 'T/r', render: (r, i) => i }, { label: 'Yaratgan foydalanuvchi', key: 'user' }, { label: 'Xabar', key: 'message' }] });

// ---- Profil: shaxsiy ma'lumotlarni tahrirlash, parol, zaxira nusxa
export function profile(root) {
  const col = S.user.isTeacher ? 'teachers' : 'workers';
  const me = () => ({ ...(S.data[col] || []).find(x => x.id === S.user.id), ...S.user });
  const isCeo = (by('roles', S.user.roleId)?.permissions || []).includes('ceo');
  const F = [
    { key: 'fullname', label: 'F.I.O', required: true, full: true, placeholder: 'Familiya Ism Otasining ismi' },
    { key: 'phone', label: 'Telefon raqam (login)', type: 'tel', required: true },
    { key: 'phone2', label: "Qo'shimcha telefon", type: 'tel' },
    { key: 'email', label: 'Email', type: 'email', full: true, placeholder: 'misol@gmail.com' },
  ];
  const draw = () => {
    const u = me(); const ini = String(u.fullname || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const role = u.position || nameOf('roles', u.roleId) || (S.user.isTeacher ? "O'qituvchi" : 'Xodim');
    const pw = (id, ph) => `<label class="pw-inp prof-pw"><input type="password" id="${id}" autocomplete="new-password" placeholder="${ph}"><button type="button" class="pw-eye" data-eye="${id}" title="Ko'rsatish">${ico('eye')}</button></label>`;
    root.innerHTML = `<div class="page-head"><h2>Profil va hisob</h2></div>
    <div class="prof">
      <div class="card prof-hero">
        <div class="prof-avw"><div class="prof-av">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : esc(ini)}</div>
          <button type="button" class="prof-cam" id="pav" title="Rasmni o'zgartirish" aria-label="Profil rasmini o'zgartirish">${ico('camera')}</button>
          <input type="file" id="pavf" accept="image/jpeg,image/png,image/webp" hidden>
          ${u.avatar ? `<button type="button" class="prof-avdel" id="pavd">Rasmni o'chirish</button>` : ''}</div>
        <div class="prof-who"><h3>${esc(u.fullname || '—')}</h3><div class="prof-tags"><span class="badge pri">${esc(role)}</span>${isCeo ? '<span class="badge ok">To\'liq huquq</span>' : ''}${u.branch ? `<span class="badge">${esc(u.branch)}</span>` : ''}</div>
          <div class="prof-meta"><span>${ico('phone')} ${esc(u.phone || '—')}</span>${u.email ? `<span>${ico('mail')} ${esc(u.email)}</span>` : ''}</div></div>
      </div>
      <div class="prof-grid">
        <div class="card"><h4 class="prof-h">${ico('user')} Shaxsiy ma'lumotlar</h4><div data-pf>${formHTML(F, u)}</div>
          <div class="prof-foot"><small class="muted">Telefon raqam — tizimga kirish logini. O'zgartirsangiz, keyingi safar yangi raqam bilan kirasiz.</small><button class="btn primary" id="psave">${ico('check')} Saqlash</button></div></div>
        <div class="stack">
          <div class="card"><h4 class="prof-h">${ico('lock')} Xavfsizlik — parolni o'zgartirish</h4>
            <div class="fld"><label>Yangi parol</label>${pw('np', 'Kamida 6 belgi')}</div>
            <div class="fld" style="margin-top:10px"><label>Yangi parolni takrorlang</label>${pw('np2', 'Yana bir marta')}</div>
            <div class="prof-str" data-str><i></i></div><small class="muted" data-strt>Harf, raqam va belgilarni aralashtirsangiz, parol kuchliroq bo'ladi</small>
            <div class="prof-foot"><span></span><button class="btn primary" id="sp">${ico('lock')} Parolni yangilash</button></div></div>
          ${isCeo ? `<div class="card"><h4 class="prof-h">${ico('download')} Zaxira nusxa</h4><p class="muted" style="margin:0 0 10px;font-size:13px">Barcha ma'lumotlarni bitta faylga (JSON) yuklab oling va xavfsiz joyda saqlang.</p><button class="btn" id="bk">${ico('download')} Zaxira nusxani yuklab olish</button></div>` : ''}
        </div>
      </div>
    </div>`;
    // profil rasmi: brauzerda 256x256 ga kesib-kichraytiriladi, JPEG holida saqlanadi
    const saveAv = async avatar => { const r = await api('/api/profile', 'POST', { avatar }); const { record, ...x } = r; S.user = { ...S.user, ...x, avatar }; if (record) { const arr = S.data[col] || []; const i = arr.findIndex(y => y.id === record.id); if (i >= 0) arr[i] = record; } draw(); setHeaderAvatar(); };
    const pavf = root.querySelector('#pavf');
    root.querySelector('#pav').onclick = () => pavf.click();
    pavf.onchange = async () => {
      const f = pavf.files[0]; pavf.value = ''; if (!f) return;
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Faqat JPG, PNG yoki WEBP rasm tanlang', 'err');
      if (f.size > 15e6) return toast('Rasm juda katta (15 MB dan oshmasin)', 'err');
      try {
        const url = URL.createObjectURL(f); const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Rasmni o'qib bo'lmadi")); i.src = url; });
        const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const s = Math.min(img.naturalWidth, img.naturalHeight);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, N, N); URL.revokeObjectURL(url);
        await saveAv(c.toDataURL('image/jpeg', 0.85)); toast('Profil rasmi yangilandi', 'ok');
      } catch (err) { toast(err.message, 'err'); }
    };
    root.querySelector('#pavd')?.addEventListener('click', () => confirmBox("Profil rasmini o'chirasizmi?", async () => { try { await saveAv(''); toast("Rasm o'chirildi", 'ok'); } catch (err) { toast(err.message, 'err'); } }, "O'chirish"));
    root.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = root.querySelector('#' + b.dataset.eye); const h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.classList.toggle('on', h); });
    const np = root.querySelector('#np'), np2 = root.querySelector('#np2');
    np.oninput = () => { const p = np.value; const sc = !p ? 0 : Math.min(4, (p.length >= 6) + (p.length >= 10) + (/[A-Za-z]/.test(p) && /\d/.test(p)) + (/[^A-Za-z0-9]/.test(p) || /[A-Z]/.test(p) && /[a-z]/.test(p))); const L = ['', 'Zaif', "O'rtacha", 'Yaxshi', 'Kuchli'][sc]; const bar = root.querySelector('[data-str]'); bar.className = 'prof-str s' + sc; root.querySelector('[data-strt]').textContent = p ? `Parol kuchi: ${L}` : "Harf, raqam va belgilarni aralashtirsangiz, parol kuchliroq bo'ladi"; };
    root.querySelector('#psave').onclick = async e => {
      const b = e.currentTarget; b.disabled = true;
      try { const d = readForm(root.querySelector('[data-pf]'), F); const r = await api('/api/profile', 'POST', d); const { record, ...u } = r; S.user = { ...S.user, ...u }; if (record) { const arr = S.data[col] || []; const i = arr.findIndex(x => x.id === record.id); if (i >= 0) arr[i] = record; } toast("Ma'lumotlar saqlandi", 'ok'); draw(); document.querySelectorAll('[data-uname]').forEach(el => (el.textContent = S.user.fullname)); setHeaderAvatar(); }
      catch (err) { toast(err.message, 'err'); b.disabled = false; }
    };
    root.querySelector('#sp').onclick = async () => {
      const p = np.value; if (p.length < 6) return toast("Parol kamida 6 belgi bo'lsin", 'err'); if (p !== np2.value) return toast('Parollar bir xil emas', 'err');
      try { await api('/api/password', 'POST', { col, id: S.user.id, password: p }); toast('Parol yangilandi', 'ok'); np.value = np2.value = ''; np.oninput(); } catch (err) { toast(err.message, 'err'); }
    };
    // zaxira: sahifadan chiqmasdan (fetch + Blob) yuklanadi — ba'zi antiviruslar to'g'ridan-to'g'ri havolani to'sib qo'yadi
    root.querySelector('#bk')?.addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { const r = await fetch('/api/export', { credentials: 'same-origin' }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Yuklab bo\'lmadi'); const url = URL.createObjectURL(await r.blob()); const a = document.createElement('a'); a.href = url; a.download = `topex-zaxira-${todayISO()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); toast('Zaxira nusxa yuklab olindi', 'ok'); } catch (err) { toast(err.message, 'err'); } b.disabled = false; });
  };
  draw();
}

export const notFound = root => { root.innerHTML = '<div class="card" style="text-align:center;padding:60px"><h2>404</h2><p class="muted">Sahifa topilmadi</p><a class="btn primary" href="#/">Bosh sahifa</a></div>'; };
