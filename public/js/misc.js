import { S, api, load, loadArchive, stBadge, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, modal, formHTML, readForm, confirmBox, save, archive, toast, exportCSV, todayISO, editModal } from './core.js';
import { crudPage } from './crud.js';

// ---- Arxiv (arxivlangan yozuvlarni ko'rish / tiklash / butunlay o'chirish)
const ARCH = {
  lids: { col: 'lids', title: 'Lidlar arxivi', cols: [['FISH', r => r.name], ['Telefon raqam', r => r.phone], ["Yo'nalish", r => nameOf('directions', r.directionId)], ["Bo'lim", r => nameOf('stages', r.stageId)], ['Yaratilgan vaqti', r => fdate(r._createdAt)], ['Izoh', r => r.note]] },
  student: { col: 'students', title: 'Talabalar arxivi', cols: [['FISH', r => r.fullname], ['Telefon raqam', r => r.phone], ['Balans', r => money(r.balance)]] },
  teachers: { col: 'teachers', title: "O'qituvchilar arxivi", cols: [['FISH', r => r.fullname], ['Telefon', r => r.phone], ['Ish haqi', r => r.salary], ['Maosh turi', r => r.salaryType]] },
  worker: { col: 'workers', title: 'Xodimlar arxivi', cols: [['FISH', r => r.fullname], ['Ish haqi', r => money(r.salary)], ['Maosh turi', r => r.salaryType], ['Lavozim', r => nameOf('roles', r.roleId)]] },
  groups: { col: 'groups', title: 'Guruhlar arxivi', cols: [['Nomi', r => r.name], ["Yo'nalish", r => nameOf('directions', r.directionId)], ['Kunlar', r => (r.days || []).join(', ')]] },
  payments: { col: 'payments', title: "To'lovlar arxivi", cols: [['Sana', r => fdate(r.date)], ['FISH', r => nameOf('students', r.studentId, 'fullname')], ['Narx', r => money(r.amount)], ["To'lov usuli", r => nameOf('paymentTypes', r.methodId)], ['Guruh', r => nameOf('groups', r.groupId)]] },
  expenses: { col: 'expenses', title: 'Xarajatlar arxivi', cols: [['Sabab', r => r.reason], ['Tur', r => nameOf('expenseCategories', r.categoryId)], ['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)]] },
  incomes: { col: 'incomes', title: "Qo'shimcha daromadlar arxivi", cols: [['Narx', r => money(r.amount)], ['Sana', r => fdate(r.date)], ['Daromad turi', r => r.product], ['Xaridor', r => r.buyer], ['Izoh', r => r.note]] },
  bonuses: { col: 'bonuses', title: 'Bonuslar arxivi', cols: [['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)], ['Hodim', r => nameOf('workers', r.workerId, 'fullname')], ['Izoh', r => r.note]] },
  salaries: { col: 'salaries', title: 'Ish haqi arxivi', cols: [['Hodim', r => r.ownerType === 'worker' ? nameOf('workers', r.ownerId, 'fullname') : nameOf('teachers', r.ownerId, 'fullname')], ['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)], ['Izoh', r => r.note]] },
};
export const ARCH_ITEMS = [['Lidlar', 'lids'], ['Talabalar', 'student'], ["O'qituvchilar", 'teachers'], ['Xodimlar', 'worker'], ['Guruhlar', 'groups'], ["To'lovlar", 'payments'], ['Xarajatlar', 'expenses'], ["Qo'shimcha daromadlar", 'incomes'], ['Bonuslar', 'bonuses'], ['Ish haqi', 'salaries']];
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
    root.querySelectorAll('[data-rest]').forEach(b => b.onclick = async () => { await api(`/api/${cfg.col}/${b.dataset.rest}/restore`, 'POST'); await load(); await loadArchive(); toast('Tiklandi', 'ok'); draw(); });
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
export function workerAttendance(root) {
  const draw = () => {
    const t = todayISO(); const now = () => new Date().toTimeString().slice(0, 5);
    const rec = w => S.data.workerAttendance.find(a => a.workerId === w.id && a.date === t);
    const cols = [{ label: 'F.I.Sh', render: w => esc(w.fullname) }, { label: 'Keldi', render: w => { const r = rec(w); return r ? `<span class="badge ok">${r.came}</span>` : `<button class="btn sm primary" data-in="${w.id}">Keldi</button>`; } }, { label: 'Ketti', render: w => { const r = rec(w); return r?.left ? `<span class="badge">${r.left}</span>` : r ? `<button class="btn sm" data-out="${w.id}">Ketti</button>` : '—'; } }, { label: 'Harakat', render: w => rec(w) ? `<button class="btn sm" data-reset="${w.id}">${ico('refresh')}</button>` : '' }];
    root.innerHTML = `<div class="page-head"><h2>Xodimlar davomati</h2><div class="sp"></div><span class="muted">${t}</span></div><div class="card">${table({ id: 'wa', cols, rows: S.data.workers })}</div>`;
    root.querySelectorAll('[data-in]').forEach(b => b.onclick = async () => { await save('workerAttendance', { workerId: Number(b.dataset.in), date: t, came: now(), left: '' }); draw(); });
    root.querySelectorAll('[data-out]').forEach(b => b.onclick = async () => { const r = rec(by('workers', b.dataset.out)); await save('workerAttendance', { ...r, left: now() }); draw(); });
    root.querySelectorAll('[data-reset]').forEach(b => b.onclick = async () => { await archive('workerAttendance', rec(by('workers', b.dataset.reset)).id); draw(); });
  };
  draw();
}

// ---- Takliflar
export const feedbackPage = crudPage({ id: 'fb', col: 'feedback', title: 'Takliflar', addLabel: 'Taklif yuborish', fields: [{ key: 'message', label: 'Xabar', type: 'textarea', required: true }], transform: d => ({ ...d, user: S.user.fullname }), cols: [{ label: 'T/r', render: (r, i) => i }, { label: 'Yaratgan foydalanuvchi', key: 'user' }, { label: 'Xabar', key: 'message' }] });

// ---- Profil
export function profile(root) {
  root.innerHTML = `<div class="page-head"><h2>Profil va hisob</h2></div><div class="card" style="max-width:520px"><dl class="kv" style="margin-bottom:16px"><dt>FISH</dt><dd>${esc(S.user.fullname)}</dd><dt>Telefon</dt><dd>${esc(S.user.phone || '')}${S.user.phone2 ? `<br><small class="muted">Qo‘shimcha: ${esc(S.user.phone2)}</small>` : ''}</dd><dt>Lavozim</dt><dd>${esc(S.user.position || nameOf('roles', S.user.roleId))}</dd></dl>
    <h4 style="margin-bottom:8px">Parolni o'zgartirish</h4><div class="fld"><label>Yangi parol</label><input type="password" id="np" style="width:100%"></div><button class="btn primary" id="sp" style="margin-top:10px">Saqlash</button>
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><button class="btn" id="bk">${ico('download')} Ma'lumotlar zaxira nusxasini yuklab olish (JSON)</button></div>`;
  root.querySelector('#sp').onclick = async () => { const p = root.querySelector('#np').value; if (p.length < 6) return toast("Parol kamida 6 belgi bo'lsin", 'err'); await api('/api/password', 'POST', { col: S.user.isTeacher ? 'teachers' : 'workers', id: S.user.id, password: p }); toast('Parol yangilandi', 'ok'); root.querySelector('#np').value = ''; };
  root.querySelector('#bk').onclick = () => { location.href = '/api/export'; };
}

export const notFound = root => { root.innerHTML = '<div class="card" style="text-align:center;padding:60px"><h2>404</h2><p class="muted">Sahifa topilmadi</p><a class="btn primary" href="#/">Bosh sahifa</a></div>'; };
