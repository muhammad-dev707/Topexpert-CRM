import { groupPrice, studyMonths, S, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, resetPage, editModal, modal, formHTML, readForm, confirmBox, save, archive, toast, exportCSV, studentGroups, groupSubjects, subOf, studentStatus, stBadge, STU_ST, ENR_LABEL, isAcadDebt, sum, todayISO, MONTHS, op, teacherGroupIds, monthDebts, payMonth } from './core.js';
import { certificateModal, viewCertificate } from './certificates.js';
import { contractsPanel } from './contracts.js';
import { payModal, discountModal, discountCols, bindDiscountDel, addToGroupModal, removeFromGroup, statusBadge, balHTML, revertPayment } from './actions.js';
import { smsModal } from './lids.js';
import { REGIONS } from './staff.js';
const NATIONS = ["O'zbek", 'Qoraqalpoq', 'Qozoq', 'Tojik', "Qirg'iz", 'Turkman', 'Rus', 'Tatar', 'Koreys', 'Boshqa'];

export const studentFields = () => [
  // Tartib foydalanuvchi belgilagan (2026-12-14)
  { key: 'fullname', label: 'F.I.O', required: true },
  { key: 'pinfl', label: 'PNFL (JSHSHIR)', placeholder: '14 ta raqam', required: true },
  { key: 'phone', label: "Telefon raqam (o'quvchiniki)", type: 'tel', required: true },
  { key: 'passport', label: 'Passport / Metrika seriya va raqami', placeholder: 'AA1234567 yoki I-TN1234567', required: true },
  { key: 'birth', label: "Tug'ilgan sana", type: 'date', required: true },
  { key: 'gender', label: 'Jinsi', type: 'select', options: ['Erkak', 'Ayol'] },
  { key: 'father', label: 'Ota F.I.O' },
  { key: 'parentPhone', label: 'Ota telefon raqami', type: 'tel', required: true },
  { key: 'mother', label: 'Ona F.I.O' },
  { key: 'motherPhone', label: 'Ona telefon raqami', type: 'tel', required: true },
  { key: 'telegram', label: "O'quvchining Telegrami", placeholder: '@username' },
  { type: 'section', key: '_sdoc', label: "Hujjat bo'yicha (doimiy ro'yxatdagi manzil)" },
  { key: 'nation', label: 'Millati', type: 'select', options: NATIONS, placeholder: 'Millatini tanlang' },
  { key: 'region', label: 'Viloyat', type: 'select', options: REGIONS, placeholder: 'Viloyatni tanlang' },
  { key: 'district', label: 'Tuman', type: 'district', regionKey: 'region', placeholder: 'Avval viloyatni tanlang' },
  { key: 'mahalla', label: 'Mahalla', placeholder: 'Mahalla nomi' },
  { key: 'address', label: 'Manzil', full: true, placeholder: "Ko'cha, uy raqami" },
  { type: 'section', key: '_scur', label: 'Hozirgi yashash joyi' },
  { key: 'curRegion', label: 'Hozirgi viloyat', type: 'select', options: REGIONS, placeholder: 'Viloyatni tanlang' },
  { key: 'curDistrict', label: 'Hozirgi tuman', type: 'district', regionKey: 'curRegion', placeholder: 'Avval viloyatni tanlang' },
  { key: 'curAddress', label: 'Hozirgi yashash manzili', full: true, placeholder: "Ko'cha, uy raqami" },
  { key: 'school', label: 'Bitirgan maktabi', full: true, placeholder: 'Masalan: Chilonzor tumani 45-maktab' },
  { type: 'section', key: '_soth', label: 'Boshqa' },
  { key: 'note', label: 'Izoh', type: 'textarea' },
  { key: 'tags', label: "Teg (Texnik bo'lim → Teglar)", type: 'multi', ref: 'tags', filter: t => t.type === 'Talaba' },
];
// JSHSHIR va passportni tekshirish va tozalash
export const studentTransform = d => {
  const pinfl = String(d.pinfl || '').replace(/\D/g, '');
  if (pinfl && pinfl.length !== 14) throw new Error("JSHSHIR 14 ta raqamdan iborat bo'lishi kerak");
  const passport = String(d.passport || '').replace(/\s/g, '').toUpperCase();
  // Passport: AA1234567; Metrika: I-TN1234567 (rim raqami - 2 harf + 7 raqam)
  if (passport && !/^[A-Z]{2}\d{7}$/.test(passport) && !/^[IVX]{1,4}-?[A-Z]{2}\d{7}$/.test(passport)) throw new Error('Passport (AA1234567) yoki metrika (I-TN1234567) formatida yozing');
  if (pinfl && S.data.students.some(s => s.pinfl === pinfl && s.id !== d.id)) throw new Error('Bu JSHSHIR bilan talaba allaqachon bor');
  return { ...d, pinfl, passport };
};

export function students(root) {
  const st = { q: '', phone: '', group: '', course: '', teacher: '', tag: '', status: '', debt: false };
  const draw = () => {
    // yangi qo'shilgan o'quvchi ro'yxat boshida
    let rows = S.data.students.map(s => ({ ...s, _g: studentGroups(s.id), _st: studentStatus(s.id, s) })).sort((a, b) => b.id - a.id);
    if (st.q) rows = rows.filter(s => s.fullname.toLowerCase().includes(st.q.toLowerCase()));
    if (st.phone) rows = rows.filter(s => (s.phone || '').replace(/\D/g, '').includes(st.phone.replace(/\D/g, '')));
    if (st.group) rows = rows.filter(s => s._g.some(e => String(e.groupId) === st.group));
    if (st.course) rows = rows.filter(s => s._g.some(e => String(e.group.directionId) === st.course));
    if (st.teacher) {
      const gidSet = teacherGroupIds(Number(st.teacher));
      rows = rows.filter(s => s._g.some(e => gidSet.has(Number(e.groupId))));
    }
    if (st.tag) rows = rows.filter(s => (s.tags || []).map(String).includes(st.tag));
    const all = rows; // status filtri hisoblagichlari uchun (boshqa filtrlar qo'llangandan keyin)
    if (st.status === 'Akademik qarzdor') rows = rows.filter(isAcadDebt); else if (st.status) rows = rows.filter(s => s._st === st.status);
    if (st.debt) rows = rows.filter(s => s.balance < 0);
    const cols = [
      { label: 'T/r', render: (r, i) => i },
      { label: 'FISH', sort: r => r.fullname, render: r => `<a href="#/students/${r.id}" style="color:var(--primary)">${esc(r.fullname)}</a>` },
      { label: 'Status', sort: r => r._st, render: r => stBadge(r._st) + (isAcadDebt(r) ? ' ' + stBadge('Akademik qarzdor') : ''), csv: r => r._st + (isAcadDebt(r) ? ', Akademik qarzdor' : '') },
      { label: 'Telefon raqam', render: r => esc(r.phone || '') + (r.parentPhone ? `<br><small class="muted">Ota: ${esc(r.parentPhone)}</small>` : '') + (r.motherPhone ? `<br><small class="muted">Ona: ${esc(r.motherPhone)}</small>` : ''), csv: r => r.phone || '' },
      { label: 'JSHSHIR / Passport', render: r => (r.pinfl || r.passport) ? `<span class="pii"><button type="button" class="btn sm pii-eye" data-pii title="Ko\'rsatish" aria-label="JSHSHIR va passportni ko\'rsatish">${ico('eye')}</button><span class="pii-mask muted">•••• ••••</span><span class="pii-val" hidden>${esc(r.pinfl || '—')}<br><small class="muted">${esc(r.passport || '')}</small></span></span>` : '<span class="muted">—</span>', csv: r => `${r.pinfl || ''} ${r.passport || ''}`.trim() },
      { label: 'LC-UP guruh', render: r => esc(r.lcupGroup || '—'), csv: r => r.lcupGroup || '' },
      { label: 'Guruhlar', render: r => r._g.map(e => `<span class="tagc" title="${esc(e.status)}">${esc(e.group.name.split('|')[0].trim())} | ${esc(nameOf('directions', e.group.directionId))}${e.status === 'Sinov' ? ' (sinov)' : ''}</span>`).join('') || '<span class="muted">—</span>' },
      { label: 'Balans', num: true, sort: r => r.balance, render: r => balHTML(r.balance), csv: r => r.balance },
      { label: '', render: r => `<span style="display:inline-flex;gap:6px"><button class="btn sm" data-sed="${r.id}" title="Tahrirlash">${ico('edit')}</button><button class="btn sm" data-del="${r.id}" title="Arxivga">${ico('trash')}</button></span>`, csv: () => '' },
    ];
    const sel = (key, label, opts) => `<select data-f="${key}"><option value="">${label}</option>${opts.map(o => `<option value="${esc(o.value)}" ${String(st[key]) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    root.innerHTML = `<div class="page-head"><h2>Talabalar ro'yxati</h2><div class="sp"></div>
      <button class="btn" data-sms>${ico('mail')} SMS (${rows.length})</button><button class="btn" data-exp>${ico('download')} Eksport</button>
      <button class="btn primary" data-add>${ico('plus')} Yangi talaba qo'shish</button></div>
      <div class="card"><div class="filters"><input data-f="q" placeholder="Ism bo'yicha" value="${esc(st.q)}"><input data-f="phone" placeholder="Telefon raqam bo'yicha" value="${esc(st.phone)}">
        ${sel('group', 'Guruh tanlang', S.data.groups.map(g => ({ value: g.id, label: g.name })))}${sel('course', "Yo'nalish bo'yicha", S.data.directions.map(g => ({ value: g.id, label: g.name })))}
        ${sel('teacher', "O'qituvchi bo'yicha", S.data.teachers.map(g => ({ value: g.id, label: g.fullname })))}${sel('tag', "Tag bo'yicha", S.data.tags.filter(t => t.type === 'Talaba').map(g => ({ value: g.id, label: g.name })))}
        
        <button class="btn" data-debt title="Balansi manfiy o'quvchilar" style="border-radius:8px;${st.debt ? 'background:#dc2626;color:#fff;border-color:#dc2626' : 'color:#dc2626;background:#fee2e2;border-color:#fecaca'}">${ico('money')} Qarzdorlar <b style="margin-left:4px;padding:0 7px;border-radius:10px;background:${st.debt ? 'rgba(255,255,255,.25)' : '#fff'}">${all.filter(s => s.balance < 0).length}</b></button><button class="btn" data-clr>Tozalash</button></div>
        <div class="stf" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><b style="font-size:13px;margin-right:4px">Status:</b>${[['', 'Hammasi', all.length], ...["O'qimoqda", "Akademik ta'til", 'Boshqa', 'Sinov darsida'].map(x => [x, x, all.filter(s => s._st === x).length]), ['Akademik qarzdor', 'Akademik qarzdor', all.filter(isAcadDebt).length]].map(([v, l, n]) => { const c = STU_ST[l] || ['#334155', '#f1f5f9']; const on = st.status === v; return `<button class="btn sm" data-stf="${esc(v)}" style="border-radius:20px;${on ? `background:${c[0]};color:#fff;border-color:${c[0]}` : `color:${c[0]};background:${c[1]};border-color:transparent`}">${v ? '● ' : ''}${esc(l)} <b>${n}</b></button>`; }).join('')}</div>
        <div style="margin-bottom:8px"><span class="badge pri">Jami: ${rows.length}</span></div>
        ${table({ id: 'students', cols, rows, perPage: 25, onRow: true })}</div>`;
    tableEvents(root, draw);
    root.querySelectorAll('[data-f]').forEach(i => { const ev = i.tagName === 'SELECT' ? 'onchange' : 'oninput'; i[ev] = e => { st[i.dataset.f] = e.target.value; resetPage('students'); const p = e.target.selectionStart; draw(); if (i.tagName !== 'SELECT') { const n = root.querySelector(`[data-f="${i.dataset.f}"]`); n.focus(); n.setSelectionRange(p, p); } }; });
    root.querySelectorAll('[data-stf]').forEach(b => b.onclick = () => { st.status = b.dataset.stf; resetPage('students'); draw(); });
    root.querySelector('[data-debt]').onclick = () => { st.debt = !st.debt; resetPage('students'); draw(); };
    root.querySelector('[data-clr]').onclick = () => { Object.assign(st, { q: '', phone: '', group: '', course: '', teacher: '', tag: '', status: '', debt: false }); draw(); };
    root.querySelector('[data-exp]').onclick = () => exportCSV('talabalar', cols.filter(c => c.label), rows);
    root.querySelector('[data-sms]').onclick = () => smsModal(rows);
    root.querySelector('[data-add]').onclick = () => editModal({ col: 'students', title: "Yangi talaba qo'shish", fields: studentFields(), transform: studentTransform, size: 'lg', rec: { balance: 0, coins: 0, crystals: 0 }, after: s => { location.hash = '#/students/' + s.id; } });
    root.querySelectorAll('[data-pay]').forEach(b => b.onclick = e => { e.stopPropagation(); payModal({ studentId: Number(b.dataset.pay), after: draw }); });
    root.querySelectorAll('[data-pii]').forEach(b => b.onclick = e => { e.stopPropagation(); const w = b.parentElement, v = w.querySelector('.pii-val'), show = v.hidden; v.hidden = !show; w.querySelector('.pii-mask').hidden = show; b.classList.toggle('on', show); b.title = show ? 'Yashirish' : "Ko'rsatish"; });
    root.querySelectorAll('[data-sed]').forEach(b => b.onclick = e => { e.stopPropagation(); const rec = by('students', Number(b.dataset.sed)); if (rec) editModal({ col: 'students', title: 'Talabani tahrirlash', fields: studentFields(), transform: (d, r) => studentTransform({ ...d, id: r.id }), rec, size: 'lg', after: draw }); });
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = e => { e.stopPropagation(); confirmBox("Talaba arxivga o'tkaziladi", async () => { await archive('students', b.dataset.del); for (const en of S.data.enrollments.filter(x => x.studentId === Number(b.dataset.del))) await archive('enrollments', en.id); draw(); }); });
    root.querySelectorAll('[data-rowid]').forEach(tr => tr.onclick = e => { if (e.target.closest('button,a')) return; location.hash = '#/students/' + tr.dataset.rowid; });
  };
  draw();
}

// Qarzdorlik: har guruh bo'yicha oyma-oy — oylik to'lov, to'langan, qarz (guruhdagi «Qarzdorlik» tabi bilan bir xil hisob)
function debtPanel(s, gs) {
  const ens = gs.filter(e => e.group && e.status !== 'Sinov');
  if (!ens.length) return '<div class="empty">Qarzdorlik hisoblanadigan guruh yo\'q (sinov darsidagi guruhlar hisoblanmaydi)</div>';
  const curM = todayISO().slice(0, 7);
  const mname = m => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
  const blocks = ens.map(e => {
    const d = monthDebts(e, s, studyMonths(e.group));
    const rows = d.months.filter(m => d.cells[m]).map(m => {
      const c = d.cells[m], fut = m > curM, own = fut ? 0 : c.own, paidM = c.paid;
      const st = fut ? (paidM >= c.fee ? '<span class="badge ok">Oldindan to\'langan</span>' : '<span class="badge">Kelgusi oy</span>') : !c.own ? '<span class="badge ok">To\'langan</span>' : paidM > 0 ? '<span class="badge warn">Qisman</span>' : '<span class="badge bad">Qarz</span>';
      return `<tr${m === curM ? ' class="cur"' : ''}><td>${mname(m)}${m === curM ? ' <small class="muted">(joriy)</small>' : ''}</td><td class="dn">${money(c.fee)}${c.disc ? ` <small class="pos" title="Chegirma">−${money(c.disc)}</small>` : ''}</td><td class="dn pos">${money(Math.max(0, paidM))}</td><td class="dn">${own ? `<b class="neg">${money(own)}</b>` : '—'}</td><td>${st}</td></tr>`;
    }).join('');
    const due = d.months.filter(m => d.cells[m] && m <= curM), unpaid = due.filter(m => d.cells[m].own > 0).length;
    return `<div style="margin-bottom:18px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><b>${esc(e.group.name)}</b><a class="btn sm" href="#/groups/${e.groupId}">Guruhga o'tish</a></div>
      <div class="stat-row" style="margin-bottom:10px"><div class="stat"><small>Jami qarz (joriy oygacha)</small><b class="${d.debt ? 'neg' : 'pos'}">${money(d.debt)}</b></div><div class="stat"><small>To'lanmagan oylar</small><b>${unpaid} / ${due.length}</b></div><div class="stat"><small>To'langan</small><b class="pos">${money(d.paid)}</b></div><div class="stat"><small>Yillik shartnoma</small><b>${money(d.yearly)}</b></div></div>
      <div style="overflow-x:auto"><table class="tbl debt-tbl"><thead><tr><th>Oy</th><th class="dn">Oylik to'lov</th><th class="dn">To'langan</th><th class="dn">Qarz</th><th>Holati</th></tr></thead><tbody>${rows}</tbody>
      <tfoot>${(() => { const all = d.months.filter(m => d.cells[m]); const fee = all.reduce((x, m) => x + d.cells[m].fee, 0), paid = all.reduce((x, m) => x + d.cells[m].paid, 0), left = all.reduce((x, m) => x + d.cells[m].own, 0), over = Math.max(0, paid - fee); return `<tr class="yr-tot"><th>Jami (${all.length} oy)</th><th class="dn">${money(fee)}</th><th class="dn">${money(paid)}</th><th class="dn">${left ? `<b class="neg">${money(left)}</b>` : '0'}</th><th>${!left ? `<span class="badge ok">To'liq to'langan${over ? ` (+${money(over)})` : ''}</span>` : `<span class="badge warn">To'lanishi kerak: ${money(left)}</span>`}</th></tr>`; })()}</tfoot></table></div></div>`;
  }).join('');
  return blocks + (ens.length > 1 ? '<p class="muted" style="font-size:12px">Talaba bir nechta guruhda: balans umumiy, shuning uchun to\'lovlar har bir guruh jadvalida alohida taqsimlanmagan.</p>' : '');
}

// Yillik to'lov jadvali: 10 oy, oylik = yillik / 10. Har to'lov o'z oyiga yoziladi (monthDebts): yashil — to'langan,
// sariq — qisman, qizil — muddati kelgan to'lanmagan oy
function paySchedule(s, gs) {
  const e = gs.find(x => x.status === 'Aktiv') || gs[0]; if (!e?.group) return '';
  const d = monthDebts(e, s, studyMonths(e.group)); const ms = d.studyMonths; if (!ms.length || !d.monthly) return '';
  const cur = todayISO().slice(0, 7);
  const chips = ms.map(m => {
    const c = d.cells[m], due = m <= cur;
    const st = !c.own ? 'paid' : c.paid > 0 ? 'part' : due ? 'debt' : 'future';
    const lbl = { paid: "To'langan", debt: 'Qarz', part: `Qisman: ${money(c.paid)}, qoldi ${money(c.own)}`, future: 'Kelgusi oy' }[st];
    return `<div class="ps-m ps-${st}${m === cur ? ' ps-cur' : ''}" title="${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)} — ${lbl} (${money(c.fee)}${c.disc ? `, chegirma ${money(c.disc)}` : ''})"><b>${MONTHS[Number(m.slice(5)) - 1]}</b><small>${st === 'paid' ? '✓' : st === 'debt' ? '!' : st === 'part' ? '½' : '·'}</small></div>`;
  }).join('');
  return `<div class="ps-box"><div class="ps-head"><b>To'lov jadvali</b><small class="muted">${esc(e.group.name)} · ${ms.length} oy</small></div>
    <div class="ps-grid">${chips}</div>
    <div class="ps-sum"><div><small>Yillik</small><b>${money(d.yearly)}</b></div><div><small>Oylik</small><b>${money(d.monthly)}</b></div><div><small>To'langan</small><b class="pos">${money(d.paid)}</b></div><div><small>Qolgan</small><b>${money(Math.max(0, d.yearly - d.paid))}</b></div></div>
    ${d.debt ? `<div class="ps-debt">Joriy qarz: <b>${money(d.debt)} so'm</b></div>` : d.paid >= d.yearly ? '<div class="ps-ok">Yillik to\'lov to\'liq to\'langan</div>' : ''}</div>`;
}

export function studentDetail(root, { id }) {
  let tab = 'groups';
  const draw = () => {
    const s = by('students', id); if (!s) return (root.innerHTML = '<div class="card empty">Talaba topilmadi</div>');
    const gs = studentGroups(s.id);
    const certs = (S.data.certificates || []).filter(c => Number(c.studentId) === s.id).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const pays = S.data.payments.filter(p => p.studentId === s.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const tabs = [['groups', 'Guruhlar'], ['debt', 'Qarzdorlik'], ['pays', "To'lovlar"], ['contracts', 'Shartnomalar'], ['notes', 'Eslatma'], ['disc', 'Chegirma'], ['exams', 'Imtihonlar'], ['certs', `Sertifikatlar${certs.length ? ` (${certs.length})` : ''}`], ['hist', 'Tarix'], ['sms', 'SMS'], ['calls', "Qo'ng'iroqlar"]];
    let panel = '';
    if (tab === 'groups') panel = gs.length ? `<div class="gcards">${gs.map(e => `<div class="gcard"><h5>${esc(e.group.name)}</h5>
      <div style="margin:6px 0"><b style="font-size:12px">Fanlari:</b>${groupSubjects(e.groupId).map(x => { const sb = x.split ? subOf(e, x.courseId) : ''; const tid = x.split && sb === 'B' ? x.teacherIdB : x.teacherId; return `<div class="r"><span>${esc(nameOf('courses', x.courseId))}${sb ? ` <span class="badge pri">${sb} guruh</span>` : ''}</span><span>${esc(nameOf('teachers', tid, 'fullname'))}</span></div>`; }).join('') || '<div class="muted">Fan biriktirilmagan</div>'}</div>
      <div class="r"><span>Dars kunlari:</span><span>${(e.group.days || []).join(', ')}</span></div>
      <div class="r"><span>Yo'nalishi:</span>${statusBadge(nameOf('directions', e.group.directionId))}</div><hr style="border:0;border-top:1px solid var(--line)">
      <div class="r"><span>Holati:</span>${stBadge(ENR_LABEL[e.status] || e.status)}</div><div class="r"><span>Guruhga qo'shilgan sana:</span><span>${fdate(e.joinedAt)}</span></div>
      <div class="r"><span>Boshlanish sanasi:</span><span>${fdate(e.startDate)}</span></div><div class="r"><span>Guruh narxi:</span><b>${som(groupPrice(e.group))}</b></div>
      <div style="display:flex;gap:6px;margin-top:8px"><a class="btn sm" style="flex:1;justify-content:center" href="#/groups/${e.groupId}">Davomat & Baho</a><button class="btn sm" data-st="${e.id}">Holat</button><button class="btn sm" data-rm="${e.id}">${ico('trash')}</button></div></div>`).join('')}</div>` : '<div class="empty">Talaba hech qaysi guruhda emas</div>';
    if (tab === 'debt') panel = debtPanel(s, gs);
    if (tab === 'contracts') panel = contractsPanel(s.id);
    if (tab === 'pays') panel = table({ id: 'sp', cols: [{ label: 'Sana', render: p => fdate(p.date) }, { label: 'Guruh', render: p => esc(nameOf('groups', p.groupId)) }, { label: 'Qaysi oy uchun', render: p => { const m = payMonth(p); return m ? `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}` : '—'; } }, { label: 'Summa', num: true, render: p => `<b>${money(p.amount)}</b>` }, { label: 'Usul', render: p => esc(nameOf('paymentTypes', p.methodId)) }, { label: 'Hodim', render: p => esc(nameOf('workers', p.workerId, 'fullname')) }, { label: 'Izoh', render: p => esc(p.comment || '') }, { label: '', render: p => `<button class="btn sm" data-rp="${p.id}">${ico('trash')}</button>` }], rows: pays });
    if (tab === 'notes') panel = `<div class="fld"><label>Eslatma</label><textarea id="nt" rows="6">${esc(s.noteLong || '')}</textarea></div><button class="btn primary" id="ntb" style="margin-top:8px">Saqlash</button>`;
    if (tab === 'disc') panel = `<div style="margin-bottom:10px"><button class="btn primary" data-disc-add>${ico('plus')} Chegirma qo'shish</button></div>` + table({ id: 'sd', cols: discountCols(), rows: S.data.discounts.filter(d => d.studentId === s.id), empty: 'Chegirma berilmagan' });
    if (tab === 'exams') panel = table({ id: 'se', cols: [{ label: 'Imtihon', render: x => esc(nameOf('examTemplates', x.templateId)) }, { label: 'Guruh', render: x => esc(nameOf('groups', x.groupId)) }, { label: 'Ball', render: x => x.score }, { label: 'Sana', render: x => fdate(x.date) }], rows: S.data.exams.filter(x => x.studentId === s.id), empty: 'Imtihonlar topilmadi' });
    if (tab === 'certs') panel = `<div style="margin-bottom:10px"><button class="btn primary" data-cert-add>${ico('plus')} Sertifikat qo'shish</button></div>` + table({ id: 'scert', cols: [
      { label: 'Raqami', render: c => `<b>${esc(c.number || '—')}</b>` },
      { label: 'Til', render: c => esc(c.language || c.course || '—') },
      { label: 'Daraja', render: c => c.level ? `<span class="lvl-b lvl-${esc(String(c.level).toUpperCase().replace(/[^A-Z0-9]/g, ''))}">${esc(c.level)}</span>` : '<span class="muted">—</span>' },
      { label: 'Umumiy ball', render: c => c.overall != null ? esc(c.overall) : '—' },
      { label: 'Berilgan sana', render: c => fdate(c.date || c.issuedAt) },
      { label: 'Amal qilish muddati', render: c => c.validUntil ? fdate(c.validUntil) : '—' },
      { label: '', render: c => `${c.file?.data ? `<button class="btn sm" data-cert-view="${c.id}">${ico('eye')} Ko‘rish</button>` : ''}<button class="btn sm" data-cert-edit="${c.id}">${ico('edit')}</button><button class="btn sm danger" data-cert-del="${c.id}">${ico('trash')}</button>` }
    ], rows: certs, empty: 'Sertifikat yo‘q' });
    if (tab === 'hist') panel = table({ id: 'sh', cols: [{ label: 'Sana', render: a => fdate(a.date) }, { label: 'Guruh', render: a => esc(nameOf('groups', a.groupId)) }, { label: 'Fan', render: a => a.subjectId ? esc(nameOf('courses', a.subjectId)) + (a.sub ? ' (' + a.sub + ')' : '') : '—' }, { label: 'Davomat', render: a => `<span class="badge ${a.status === 'Keldi' ? 'ok' : a.status === 'Kelmadi' ? 'bad' : 'warn'}">${a.status}</span>` }, { label: 'Baho', render: a => ((S.data.grades || []).find(x => x.studentId === a.studentId && x.date === a.date && x.subjectId === a.subjectId) || {}).grade || '—' }], rows: S.data.attendance.filter(a => a.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date)), perPage: 15 });
    if (tab === 'sms') panel = table({ id: 'ss', cols: [{ label: 'Sana', render: x => fdate(x.date) }, { label: 'Matn', render: x => esc(x.text) }, { label: 'Holat', render: x => x.status }], rows: S.data.smsLog.filter(x => x.phone === s.phone), empty: "SMS yuborilmagan" });
    if (tab === 'calls') panel = table({ id: 'sc', cols: [{ label: 'Sana', render: x => fdate(x.date) }, { label: 'Vaqt', render: x => x.time }, { label: 'Hodim', render: x => esc(nameOf('workers', x.workerId, 'fullname')) }], rows: S.data.calls.filter(x => x.phone === s.phone), empty: "Qo'ng'iroqlar yo'q" });
    root.innerHTML = `<div class="split"><div class="stack"><div class="card"><div style="display:flex;gap:12px;align-items:center"><div class="avatar" style="width:46px;height:46px;font-size:16px">${esc(s.fullname.split(' ').map(w => w[0]).slice(0, 2).join(''))}</div><div><h3 style="font-size:16px">${esc(s.fullname)}</h3><small class="muted">ID: ${s.id}</small> ${stBadge(studentStatus(s.id, s))}${isAcadDebt(s) ? ' ' + stBadge('Akademik qarzdor') : ''}</div></div>
        ${isAcadDebt(s) ? `<div class="card" style="margin-top:10px;padding:10px;background:#faf5ff;border-color:#e9d5ff;font-size:13px;display:flex;gap:8px;align-items:flex-start"><span style="flex:none;color:#7e22ce;display:inline-flex;width:18px;height:18px">${ico('book')}</span><span>Akademik qarzdorlik: <b>${(s.acadDebt.courses || []).map(c => esc(nameOf('courses', c))).join(', ')}</b>${s.acadDebt.note ? `<br><span class="muted">${esc(s.acadDebt.note)}</span>` : ''}<br><small class="muted">To'lov qarzdorligiga bog'liq emas</small></span></div>` : ''}
        ${s.leave && s.leave.orderNo ? `<div class="card" style="margin-top:10px;padding:10px;background:#fff7ed;border-color:#fed7aa;font-size:13px;display:flex;gap:8px;align-items:flex-start"><span style="flex:none;color:#c2410c;display:inline-flex;width:18px;height:18px">${ico('fileText')}</span><span>Akademik ta'til: buyruq № <b>${esc(s.leave.orderNo)}</b>, ${fdate(s.leave.orderDate)}${s.leave.until ? ` — ${fdate(s.leave.until)} gacha` : ''}${s.leave.reason ? `<br><span class="muted">${esc(s.leave.reason)}</span>` : ''}</span></div>` : ''}
        <div style="margin:12px 0;display:flex;gap:6px;flex-wrap:wrap"><span class="badge ${s.balance < 0 ? 'bad' : 'ok'}" style="font-size:12.5px">${money(s.balance)} balans (so'm)</span></div>
        ${paySchedule(s, gs)}
        <dl class="kv"><dt>LC-UP guruh:</dt><dd>${esc(s.lcupGroup || '—')}</dd><dt>Ona telefoni:</dt><dd>${esc(s.motherPhone || '—')}</dd><dt>JSHSHIR:</dt><dd>${esc(s.pinfl || '—')}</dd><dt>Passport:</dt><dd>${esc(s.passport || '—')}</dd><dt>Telefon raqam:</dt><dd>${esc(s.phone || '—')}</dd><dt>Ota-ona telefoni:</dt><dd>${esc(s.parentPhone || '—')}</dd><dt>Tug'ilgan sana:</dt><dd>${fdate(s.birth)}</dd><dt>Jinsi:</dt><dd>${esc(s.gender || '—')}</dd><dt>Millati:</dt><dd>${esc(s.nation || '—')}</dd><dt>Manzil (hujjat):</dt><dd>${esc([s.region, s.district, s.mahalla && s.mahalla + ' MFY', s.address].filter(Boolean).join(', ') || '—')}</dd><dt>Hozirgi manzil:</dt><dd>${esc([s.curRegion, s.curDistrict, s.curAddress].filter(Boolean).join(', ') || '—')}</dd><dt>Bitirgan maktabi:</dt><dd>${esc(s.school || '—')}</dd><dt>Otasi:</dt><dd>${esc(s.father || '—')}</dd><dt>Onasi:</dt><dd>${esc(s.mother || '—')}</dd><dt>Telegram:</dt><dd>${esc(s.telegram || '—')}</dd><dt>Talaba qo'shilgan:</dt><dd>${fdate(s.createdAt)}</dd><dt>Teglar:</dt><dd>${(s.tags || []).map(t => `<span class="tagc">${esc(nameOf('tags', t))}</span>`).join('') || '—'}</dd><dt>Izoh:</dt><dd>${esc(s.note || '—')}</dd></dl>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm" data-edit>${ico('edit')} Tahrirlash</button><button class="btn sm" data-sms>${ico('mail')} SMS</button><button class="btn sm primary" data-pay>${ico('money')} To'lov</button><button class="btn sm" data-disc>Chegirma</button><button class="btn sm" data-add>${ico('plus')} Guruhga</button><button class="btn sm" data-trial style="color:#0369a1;border-color:#bae6fd">${ico('plus')} Sinov darsiga</button>${s.leave && s.leave.orderNo ? `<button class="btn sm" data-leave-end>Ta'tildan qaytarish</button>` : `<button class="btn sm" data-leave style="color:#c2410c">Akademik ta'til (buyruq)</button>`}<button class="btn sm" data-acad style="color:#7e22ce">Akademik qarzdorlik</button></div></div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<div class="tab ${k === tab ? 'active' : ''}" data-tab="${k}">${l}</div>`).join('')}</div>${panel}</div></div>`;
    tableEvents(root, draw);
    root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { tab = t.dataset.tab; draw(); });
    root.querySelector('[data-edit]').onclick = () => editModal({ col: 'students', fields: studentFields(), transform: (d, rec) => studentTransform({ ...d, id: rec.id }), rec: s, size: 'lg', after: draw });
    root.querySelector('[data-sms]').onclick = () => smsModal([s]);
    root.querySelector('[data-pay]').onclick = () => payModal({ studentId: s.id, after: draw });
    root.querySelector('[data-disc]').onclick = () => discountModal({ studentId: s.id, after: draw });
    root.querySelector('[data-disc-add]')?.addEventListener('click', () => discountModal({ studentId: s.id, after: draw }));
    bindDiscountDel(root, draw);
    root.querySelector('[data-add]').onclick = () => addToGroupModal({ studentId: s.id, after: draw });
    // sinov darsi: shartnomasiz, holati «Sinov darsida»
    root.querySelector('[data-trial]').onclick = () => addToGroupModal({ studentId: s.id, status: 'Sinov', after: draw });
    root.querySelector('#ntb')?.addEventListener('click', async () => { await save('students', { ...s, noteLong: root.querySelector('#nt').value }); toast('Saqlandi', 'ok'); });
    root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => removeFromGroup(by('enrollments', b.dataset.rm), draw));
    root.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const en = by('enrollments', b.dataset.st); modal({ title: 'Holatni o\'zgartirish', size: 'sm', body: formHTML([{ key: 'status', label: 'Holati', type: 'select', options: [{ value: 'Aktiv', label: "O'qimoqda" }, { value: 'Sinov', label: 'Sinov darsida' }] }], en), onOk: async ov => { const nv = readForm(ov, [{ key: 'status', type: 'select' }]);
        // Sinov darsidan O'qimoqdaga o'tishda shartnoma so'raladi
        if (nv.status === 'Aktiv' && en.status !== 'Aktiv') { const { contractModal } = await import('./contracts.js'); contractModal({ studentId: en.studentId, groupId: en.groupId, title: "Sinov darsidan O'qimoqdaga — shartnoma", onSave: async c => { await op('activateEnrollment', { enrollmentId: en.id, yearly: c.amount, monthlyPrice: Math.round(Number(c.amount || 0) / 10) }); }, after: draw }); return; }
        await save('enrollments', { ...en, ...nv }); draw(); } }); });
    root.querySelectorAll('[data-cedit]').forEach(b => b.onclick = async () => { const { contractEditModal } = await import('./contracts.js'); contractEditModal(by('contracts', b.dataset.cedit), draw); });
    root.querySelectorAll('[data-cprint]').forEach(b => b.onclick = async () => { const { printContract } = await import('./contracts.js'); printContract(by('contracts', b.dataset.cprint)); });
    // Akademik qarzdorlik: fanlar bo'yicha, balansga tegmaydi
    root.querySelector('[data-acad]')?.addEventListener('click', () => { const F = [{ key: 'courses', label: 'Qarz fanlar', type: 'multi', ref: 'courses', full: true }, { key: 'note', label: 'Izoh (masalan: qayta topshirish muddati)', type: 'textarea', full: true }];
      modal({ title: 'Akademik qarzdorlik', body: `<p class="muted" style="margin-top:0">Fan bo'yicha qarzdorlik. To'lov (balans) bilan bog'liq emas. Hamma fanni olib tashlasangiz, qarzdorlik yopiladi.</p>` + formHTML(F, s.acadDebt || {}), onOk: async ov => { const d = readForm(ov, F); await save('students', { ...s, acadDebt: (d.courses || []).length ? d : null }); toast('Saqlandi', 'ok'); draw(); } }); });
    // Akademik ta'til faqat buyruq asosida
    root.querySelector('[data-leave]')?.addEventListener('click', () => { const F = [{ key: 'orderNo', label: 'Buyruq raqami', required: true }, { key: 'orderDate', label: 'Buyruq sanasi', type: 'date', required: true, default: todayISO() }, { key: 'until', label: 'Ta\'til tugash sanasi', type: 'date' }, { key: 'reason', label: 'Sabab', type: 'textarea', full: true }];
      modal({ title: "Akademik ta'til (buyruq)", body: formHTML(F, { orderDate: todayISO() }), onOk: async ov => { const d = readForm(ov, F); await save('students', { ...s, leave: d }); toast("Akademik ta'tilga o'tkazildi", 'ok'); draw(); } }); });
    root.querySelector('[data-leave-end]')?.addEventListener('click', () => confirmBox("O'quvchi akademik ta'tildan qaytariladi", async () => { await save('students', { ...s, leave: null }); toast("Ta'tildan qaytarildi", 'ok'); draw(); }, 'Qaytarish'));
    root.querySelector('[data-cert-add]')?.addEventListener('click', () => certificateModal({ studentId: s.id, after: draw }));
    root.querySelectorAll('[data-cert-view]').forEach(b => b.onclick = () => viewCertificate(by('certificates', b.dataset.certView)));
    root.querySelectorAll('[data-cert-edit]').forEach(b => b.onclick = () => certificateModal({ certificate: by('certificates', b.dataset.certEdit), after: draw }));
    root.querySelectorAll('[data-cert-del]').forEach(b => b.onclick = () => confirmBox('Sertifikat o‘chirilsinmi?', async () => { await archive('certificates', Number(b.dataset.certDel)); draw(); }, 'O‘chirish'));
    root.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => confirmBox("To'lov bekor qilinadi va balansdan ayriladi", async () => { await revertPayment(by('payments', b.dataset.rp)); draw(); }));
  };
  draw();
}
