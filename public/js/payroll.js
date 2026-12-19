// O'qituvchilar ish haqi — avtomatik hisob natijalari, tariflar, audit jurnali.
// Hisob-kitob serverda (payroll.js); bu yerda faqat ko'rsatish va boshqaruv tugmalari.
import { S, op, esc, ico, money, by, table, tableEvents, modal, formHTML, readForm, toast, exportCSV, todayISO } from './core.js';
import { salaryModal } from './teachers.js';

export const QUAL = { diplom_sert: 'Diplom + sertifikat', diplom: 'Faqat diplom', yoq: "Diplom yo'q" };
export const FORMULA = { per_student: "O'quvchilar × tarif", per_student_lesson: "O'quvchilar × darslar × tarif" };
const DEFAULT_CATS = [['spetsial', 'Spetsial fan'], ['oddiy', 'Oddiy fan (3-para)'], ['tarix', 'Tarix'], ['onatili', 'Ona tili']];
const MONTH_UZ = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
export const monthLabel = m => m ? `${m.slice(0, 4)}-yil ${MONTH_UZ[Number(m.slice(5, 7)) - 1]}` : '';
const dt = s => s ? String(s).slice(0, 16).replace('T', ' ') : '—';

// Ruxsat: lavozimida «Ish haqi hisob-kitobi» bo'lgan xodim (o'qituvchi emas). Server ham shu qoidani tekshiradi.
export const canPayroll = () => !!S.user && !S.user.isTeacher && (by('roles', S.user.roleId)?.permissions || []).includes('salary');
// Fan turlari (Fanlar formasi uchun): tariflardagi turlar + standart turlar
export const salaryCats = () => {
  const m = new Map(DEFAULT_CATS);
  for (const t of S.data.salaryTariffs || []) m.set(t.category, t.categoryName);
  return [...m].map(([value, label]) => ({ value, label }));
};
export const catName = c => salaryCats().find(x => x.value === c)?.label || '';

const tariffText = u => u.tariffAmount ? `${money(u.tariffAmount)}${u.formula === 'per_student_lesson' ? ' /dars' : ''}` : '—';
const unitName = u => `${u.courseName}${u.sub ? ` (${u.sub})` : ''}`;

// Filtrlangan bo'limlardan o'qituvchi bo'yicha yig'indi
function teacherRows(units) {
  const m = new Map();
  for (const u of units) {
    const k = u.teacherId || 0;
    const x = m.get(k) || { id: k, teacherId: u.teacherId, name: u.teacherName, qual: '', courses: new Set(), cats: new Set(), groups: new Set(), students: 0, counted: 0, notCounted: 0, lessons: 0, amount: 0, units: [] };
    if (u.qualification) x.qual = u.qualification;
    x.courses.add(unitName(u)); x.cats.add(u.categoryName || '—'); x.groups.add(u.groupName);
    x.students += u.total; x.counted += u.counted; x.notCounted += u.notCounted; x.lessons += u.lessons; x.amount += u.amount; x.units.push(u);
    m.set(k, x);
  }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
const qualOfTeacher = t => !t ? '' : t.diplomaStatus === 'Bor' ? (t.certificateStatus === 'Bor' ? 'diplom_sert' : 'diplom') : 'yoq';

// ---- Hisobot (bir o'qituvchi) — Excel (CSV) va PDF (chop etish oynasi)
function reportHTML(p, tr) {
  const rowsKV = u => [['O\'qituvchi', tr.name], ['Fan', unitName(u)], ['Fan turi', u.categoryName || '—'], ['Malaka darajasi', u.qualification ? QUAL[u.qualification] : '—'], ['Guruh', u.groupName], ["O'tilgan darslar", u.lessons], ["Jami o'quvchilar", u.total], ['Hisobga olinganlar', u.counted], ['Hisobga olinmaganlar', u.notCounted], ['Tarif', tariffText(u) + (u.formula ? ` (${FORMULA[u.formula]})` : '')], ['Jami ish haqi', money(u.amount) + " so'm"]];
  return `<h2>Ish haqi hisoboti — ${esc(monthLabel(p.month))}</h2>
    <p><b>${esc(tr.name)}</b>${tr.teacherId ? ` · Malaka: ${esc(QUAL[qualOfTeacher(by('teachers', tr.teacherId))] || '—')}` : ''} · Holat: ${p.status === 'approved' ? `tasdiqlangan (${esc(p.approvedBy || '')}, ${dt(p.approvedAt)})` : 'qoralama'}</p>
    ${tr.units.map(u => `<h3>${esc(u.groupName)} — ${esc(unitName(u))}</h3>
      <table><tr><th>Ko'rsatkich</th><th>Natija</th></tr>${rowsKV(u).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join('')}</table>
      <table style="margin-top:8px"><tr><th>#</th><th>O'quvchi</th><th>Jami dars</th><th>Kelgan</th><th>Davomat</th><th>Hisob</th></tr>${u.students.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.name)}</td><td>${s.total}</td><td>${s.present}</td><td>${s.pct == null ? '—' : s.pct + '%'}</td><td>${s.counted ? 'Ha' : "Yo'q" + (s.reason ? ' — ' + esc(s.reason) : '')}</td></tr>`).join('')}</table>`).join('')}
    <h3>Oylik umumiy summa: ${money(tr.amount)} so'm</h3>`;
}
function printReport(title, html) {
  const w = window.open('', '_blank');
  if (!w) return toast("Brauzer yangi oynani blokladi — bu sayt uchun pop-up'larga ruxsat bering", 'err');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px;color:#111}h2{margin:0 0 6px}h3{margin:18px 0 6px;font-size:14px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:4px 6px;text-align:left}th{background:#eee}@media print{h3{break-after:avoid}}</style></head><body>${html}<script>window.onload=()=>{window.print()}<\/script></body></html>`);
  w.document.close();
}
const studentCSVCols = [
  { label: 'Oy', csv: r => r.month }, { label: "O'qituvchi", csv: r => r.u.teacherName }, { label: 'Guruh', csv: r => r.u.groupName }, { label: 'Fan', csv: r => unitName(r.u) },
  { label: 'Fan turi', csv: r => r.u.categoryName }, { label: "O'quvchi", csv: r => r.s.name }, { label: 'Jami dars', csv: r => r.s.total }, { label: 'Kelgan', csv: r => r.s.present },
  { label: 'Davomat %', csv: r => r.s.pct ?? '' }, { label: 'Hisobga olindi', csv: r => r.s.counted ? 'Ha' : "Yo'q" }, { label: 'Sabab', csv: r => r.s.reason },
];
const unitCSVCols = [
  { label: 'Oy', csv: r => r.month }, { label: "O'qituvchi", csv: r => r.u.teacherName }, { label: 'Fan', csv: r => unitName(r.u) }, { label: 'Fan turi', csv: r => r.u.categoryName },
  { label: 'Malaka', csv: r => QUAL[r.u.qualification] || '' }, { label: 'Guruh', csv: r => r.u.groupName }, { label: "O'tilgan darslar", csv: r => r.u.lessons },
  { label: "Jami o'quvchilar", csv: r => r.u.total }, { label: 'Hisobga olinganlar (>=70%)', csv: r => r.u.counted }, { label: 'Hisobga olinmaganlar (<70%)', csv: r => r.u.notCounted },
  { label: 'Tarif', csv: r => r.u.tariffAmount }, { label: 'Formula', csv: r => FORMULA[r.u.formula] || '' }, { label: 'Ish haqi', csv: r => r.u.amount },
];

function teacherReport(p, tr) {
  modal({ title: `${esc(tr.name)} — ${esc(monthLabel(p.month))}`, size: 'lg', okText: 'Yopish', cancelText: 'Excel',
    extra: `<button class="btn" data-pdf>${ico('print')} PDF</button>`,
    body: `<dl class="kv" style="margin-bottom:12px"><dt>O'qituvchi</dt><dd><b>${esc(tr.name)}</b></dd><dt>Malaka darajasi</dt><dd>${esc(QUAL[tr.qual] || QUAL[qualOfTeacher(by('teachers', tr.teacherId))] || '—')}</dd><dt>Fanlar</dt><dd>${esc([...tr.courses].join(', '))}</dd><dt>Guruhlar</dt><dd>${esc([...tr.groups].join(', '))}</dd><dt>Oylik umumiy summa</dt><dd><b style="font-size:16px">${money(tr.amount)} so'm</b></dd></dl>
      ${tr.units.map(u => `<div class="card" style="padding:12px;margin-bottom:10px">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><b>${esc(u.groupName)} — ${esc(unitName(u))}</b><span class="badge pri">${esc(u.categoryName || 'fan turi yo\'q')}</span><span class="muted">${u.lessons} ta dars · tarif ${tariffText(u)}</span><span class="sp" style="flex:1"></span><b>${money(u.amount)} so'm</b></div>
        <table class="tbl"><thead><tr><th>Ko'rsatkich</th><th class="num">Natija</th></tr></thead><tbody>
          <tr><td>Jami o'quvchilar</td><td class="num">${u.total}</td></tr><tr><td>Hisobga olinganlar (davomat ≥ 70%)</td><td class="num">${u.counted}</td></tr><tr><td>Hisobga olinmaganlar</td><td class="num">${u.notCounted}</td></tr>
          <tr><td>Formula</td><td class="num">${esc(FORMULA[u.formula] || '—')}</td></tr></tbody></table>
        <details style="margin-top:8px"><summary style="cursor:pointer">O'quvchilar davomati (${u.students.length})</summary>
          <table class="tbl"><thead><tr><th>#</th><th>O'quvchi</th><th class="num">Jami</th><th class="num">Kelgan</th><th class="num">Davomat</th><th>Hisob</th></tr></thead><tbody>${u.students.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.name)}</td><td class="num">${s.total}</td><td class="num">${s.present}</td><td class="num">${s.pct == null ? '—' : s.pct + '%'}</td><td>${s.counted ? '<span class="badge ok">Ha</span>' : `<span class="badge bad">Yo'q</span> <small class="muted">${esc(s.reason)}</small>`}</td></tr>`).join('')}</tbody></table></details>
        ${u.warnings.length ? `<div class="muted" style="color:var(--warn);font-size:12px;margin-top:6px">⚠ ${u.warnings.map(esc).join('<br>⚠ ')}</div>` : ''}</div>`).join('')}`,
    onMount: ov => {
      const csvBtn = [...ov.querySelectorAll('footer [data-close]')].pop();
      csvBtn.removeAttribute('data-close'); csvBtn.onclick = () => exportCSV(`ish-haqi-${p.month}-${tr.name}`, studentCSVCols, tr.units.flatMap(u => u.students.map(s => ({ month: p.month, u, s }))));
      ov.querySelector('[data-pdf]').onclick = () => printReport(`Ish haqi — ${tr.name} — ${p.month}`, reportHTML(p, tr));
    },
    onOk: () => true });
}

// ---- «Avtomatik hisob» tabi
const st = { month: '', teacher: '', group: '', course: '' };
export function payrollPanel(root, redraw) {
  if (!st.month) st.month = todayISO().slice(0, 7);
  const p = (S.data.payrolls || []).find(x => x.month === st.month);
  let units = p ? p.units : [];
  if (st.teacher) units = units.filter(u => String(u.teacherId || 0) === st.teacher);
  if (st.group) units = units.filter(u => String(u.groupId) === st.group);
  if (st.course) units = units.filter(u => String(u.courseId) === st.course);
  const trs = teacherRows(units);
  const opts = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const uniq = (f) => [...new Map((p?.units || []).map(u => f(u))).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  const approved = p?.status === 'approved';
  const tot = units.reduce((s, u) => s + u.amount, 0);
  const kp = (l, v, c) => `<div class="card kpi"><div class="top">${l}</div><div class="val ${c || ''}">${v}</div></div>`;
  const html = `<div class="filters">
      <label style="display:flex;align-items:center;gap:6px">Oy: <input type="month" data-pf="month" value="${st.month}" max="${todayISO().slice(0, 7)}"></label>
      <select data-pf="teacher"><option value="">Barcha o'qituvchilar</option>${opts(uniq(u => [u.teacherId || 0, u.teacherName]), st.teacher)}</select>
      <select data-pf="group"><option value="">Barcha guruhlar</option>${opts(uniq(u => [u.groupId, u.groupName]), st.group)}</select>
      <select data-pf="course"><option value="">Barcha fanlar</option>${opts(uniq(u => [u.courseId, u.courseName]), st.course)}</select>
      <span style="flex:1"></span>
      ${approved ? `<button class="btn" data-reopen>Tasdiqni bekor qilish</button>` : `<button class="btn" data-calc>${ico('refresh')} ${p ? 'Qayta hisoblash' : 'Hisoblash'}</button>${p ? `<button class="btn primary" data-approve>Tasdiqlash</button>` : ''}`}
      ${p ? `<button class="btn" data-pexcel>${ico('download')} Excel</button><button class="btn" data-ppdf>${ico('print')} PDF</button>` : ''}</div>
    ${!p ? `<div class="empty">${esc(monthLabel(st.month))} uchun hisob-kitob hali yo'q. «Hisoblash» tugmasini bosing.</div>` : `
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0 12px">
      ${approved ? `<span class="badge ok">✔ Tasdiqlangan</span><span class="muted">${esc(p.approvedBy || '')}, ${dt(p.approvedAt)} — tarif yoki davomat o'zgarsa ham bu oy o'zgarmaydi</span>` : `<span class="badge warn">Qoralama</span><span class="muted">Hisoblangan: ${dt(p.calculatedAt)} (${esc(p.calculatedBy || '')}). Tasdiqlangach muzlatiladi.</span>`}</div>
    <div class="kpi-grid" style="margin-bottom:12px">${kp('Jami ish haqi', money(tot) + " so'm")}${kp("O'qituvchilar", trs.filter(t => t.teacherId).length)}${kp("Jami o'quvchilar", units.reduce((s, u) => s + u.total, 0))}${kp('Hisobga olinganlar (≥70%)', units.reduce((s, u) => s + u.counted, 0))}${kp('Hisobga olinmaganlar (<70%)', units.reduce((s, u) => s + u.notCounted, 0))}${kp("O'tilgan darslar", units.reduce((s, u) => s + u.lessons, 0))}</div>
    ${p.warnings.length ? `<details class="card" style="padding:10px 12px;margin-bottom:12px;border-color:var(--warn)"><summary style="cursor:pointer;color:var(--warn)"><b>⚠ Ogohlantirishlar: ${p.warnings.length} ta</b> — ko'rish uchun bosing</summary><ul style="margin:8px 0 0;padding-left:18px;font-size:13px">${p.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
    ${table({ id: 'payroll', perPage: 50, rows: trs, empty: 'Bu filtr bo\'yicha ma\'lumot yo\'q', cols: [
      { label: 'T/r', render: (r, i) => i },
      { label: "O'qituvchi F.I.Sh.", sort: r => r.name, render: r => r.teacherId ? `<a href="#/teachers/${r.teacherId}">${esc(r.name)}</a>` : `<span style="color:var(--bad)">${esc(r.name)}</span>` },
      { label: 'Fan', render: r => esc([...r.courses].join(', ')) }, { label: 'Fan turi', render: r => esc([...r.cats].join(', ')) },
      { label: 'Malaka', render: r => esc(QUAL[r.qual] || '—') }, { label: 'Guruhlar', render: r => esc([...r.groups].join(', ')) },
      { label: "O'quvchilar", num: true, sort: r => r.students, render: r => r.students }, { label: '≥70%', num: true, render: r => `<span class="badge ok">${r.counted}</span>` }, { label: '<70%', num: true, render: r => `<span class="badge bad">${r.notCounted}</span>` },
      { label: 'Darslar', num: true, render: r => r.lessons }, { label: 'Birlik tarif', render: r => [...new Set(r.units.map(tariffText))].join(', ') },
      { label: 'Ish haqi', num: true, sort: r => r.amount, render: r => `<b>${money(r.amount)}</b>` },
      { label: '', render: r => `<span style="white-space:nowrap"><button class="btn sm" data-prep="${r.id}">Hisobot</button>${r.teacherId && approved ? ` <button class="btn sm primary" data-ppay="${r.teacherId}" data-amt="${r.amount}">To'lash</button>` : ''}</span>` },
    ], foot: `<tr><td colspan="11" style="text-align:right"><b>Oylik umumiy summa</b></td><td class="num"><b>${money(tot)}</b></td><td></td></tr>` })}`}`;
  root.innerHTML = html;
  tableEvents(root, redraw);
  root.querySelectorAll('[data-pf]').forEach(el => el.onchange = () => { st[el.dataset.pf] = el.value; if (el.dataset.pf === 'month') { st.teacher = st.group = st.course = ''; if (!el.value) st.month = todayISO().slice(0, 7); } redraw(); });
  const run = async (name, body, msg) => { try { await op(name, body); toast(msg, 'ok'); } catch (e) { toast(e.message, 'err'); } redraw(); };
  root.querySelector('[data-calc]')?.addEventListener('click', e => { e.target.disabled = true; run('payrollCalc', { month: st.month }, 'Hisoblandi'); });
  root.querySelector('[data-approve]')?.addEventListener('click', () => modal({ title: 'Tasdiqlash', size: 'sm', okText: 'Tasdiqlash', body: `<p style="margin:0">${esc(monthLabel(st.month))} ish haqi <b>${money(p.total)} so'm</b> tasdiqlanadi. Tasdiqlangan oy keyingi o'zgarishlardan (tarif, davomat) ta'sirlanmaydi.</p>`, onOk: () => run('payrollApprove', { month: st.month }, 'Tasdiqlandi') }));
  root.querySelector('[data-reopen]')?.addEventListener('click', () => { const f = [{ key: 'reason', label: 'Sababi (audit jurnaliga yoziladi)', type: 'textarea', required: true }]; modal({ title: 'Tasdiqni bekor qilish', size: 'sm', okText: 'Bekor qilish', cancelText: 'Yopish', body: formHTML(f), onOk: async ov => { const d = readForm(ov, f); await op('payrollReopen', { month: st.month, reason: d.reason }); toast('Tasdiq bekor qilindi — endi qayta hisoblash mumkin', 'ok'); redraw(); } }); });
  root.querySelector('[data-pexcel]')?.addEventListener('click', () => exportCSV(`ish-haqi-${st.month}`, unitCSVCols, units.map(u => ({ month: st.month, u }))));
  root.querySelector('[data-ppdf]')?.addEventListener('click', () => printReport(`Ish haqi — ${st.month}`, `<h2>O'qituvchilar ish haqi — ${esc(monthLabel(st.month))}</h2><p>Holat: ${approved ? 'tasdiqlangan' : 'qoralama'} · Jami: <b>${money(tot)} so'm</b></p><table><tr><th>#</th><th>O'qituvchi</th><th>Fan</th><th>Fan turi</th><th>Malaka</th><th>Guruhlar</th><th>O'quvchilar</th><th>≥70%</th><th>&lt;70%</th><th>Darslar</th><th>Tarif</th><th>Ish haqi</th></tr>${trs.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc([...r.courses].join(', '))}</td><td>${esc([...r.cats].join(', '))}</td><td>${esc(QUAL[r.qual] || '—')}</td><td>${esc([...r.groups].join(', '))}</td><td>${r.students}</td><td>${r.counted}</td><td>${r.notCounted}</td><td>${r.lessons}</td><td>${[...new Set(r.units.map(tariffText))].join(', ')}</td><td>${money(r.amount)}</td></tr>`).join('')}<tr><th colspan="11" style="text-align:right">Oylik umumiy summa</th><th>${money(tot)}</th></tr></table>`));
  root.querySelectorAll('[data-prep]').forEach(b => b.onclick = () => teacherReport(p, trs.find(t => String(t.id) === b.dataset.prep)));
  root.querySelectorAll('[data-ppay]').forEach(b => b.onclick = () => salaryModal({ ownerType: 'teacher', ownerId: Number(b.dataset.ppay), amount: Number(b.dataset.amt), note: `${monthLabel(st.month)} oyligi (avtomatik hisob)` }, redraw));
}

// ---- «Tariflar» tabi
export function tariffPanel(root, redraw) {
  const list = (S.data.salaryTariffs || []).slice().sort((a, b) => a.categoryName.localeCompare(b.categoryName) || String(a.qualification).localeCompare(String(b.qualification)) || b.from.localeCompare(a.from));
  const cm = todayISO().slice(0, 7);
  // Har bir (tur, malaka) uchun hozir amaldagi versiya
  const current = new Set();
  const seen = new Set();
  for (const t of list) { const k = t.category + '|' + t.qualification; if (t.active !== false && t.from <= cm && !seen.has(k)) { seen.add(k); current.add(t.id); } }
  root.innerHTML = `<div class="filters"><span class="muted">Tarif o'zgartirilsa — yangi narx tanlangan oydan kuchga kiradi. Tasdiqlangan oylar o'zgarmaydi.</span><span style="flex:1"></span><button class="btn primary" data-tadd>${ico('plus')} Yangi tarif</button></div>
    ${table({ id: 'tariffs', perPage: 50, rows: list, cols: [
      { label: 'Fan turi', render: r => `<b>${esc(r.categoryName)}</b>` }, { label: 'Malaka darajasi', render: r => esc(QUAL[r.qualification] || '—') },
      { label: 'Formula', render: r => esc(FORMULA[r.formula] || '') }, { label: 'Tarif', num: true, render: r => `<b>${money(r.amount)}</b>` },
      { label: 'Kuchga kirish', render: r => r.from <= '2000-12' ? 'boshidan' : esc(monthLabel(r.from)) },
      { label: 'Holat', render: r => r.active === false ? '<span class="badge bad">Faol emas</span>' : current.has(r.id) ? '<span class="badge ok">Amalda</span>' : r.from > cm ? '<span class="badge info">Kelajakda</span>' : '<span class="badge">Eski versiya</span>' },
      { label: '', render: r => `<span style="white-space:nowrap"><button class="btn sm" data-tedit="${r.id}">Narxni o'zgartirish</button> <button class="btn sm" data-ttog="${r.id}">${r.active === false ? 'Faollashtirish' : 'Faolsizlantirish'}</button></span>` },
    ] })}`;
  tableEvents(root, redraw);
  const run = async (name, body) => { await op(name, body); toast('Saqlandi', 'ok'); redraw(); };
  root.querySelector('[data-tadd]').onclick = () => {
    const cats = salaryCats();
    const f = [
      { key: 'cat', label: 'Fan turi', type: 'select', options: [...cats, { value: '_new', label: '+ Yangi fan turi' }], required: true },
      { key: 'categoryName', label: 'Yangi fan turi nomi' },
      { key: 'qualification', label: 'Malaka darajasi (faqat malakaga bog\'liq turlar uchun)', type: 'select', options: [{ value: '', label: 'Malakaga bog\'liq emas' }, ...Object.entries(QUAL).map(([value, label]) => ({ value, label }))] },
      { key: 'formula', label: 'Hisoblash formulasi', type: 'select', options: Object.entries(FORMULA).map(([value, label]) => ({ value, label })), required: true },
      { key: 'amount', label: "Tarif (so'm)", type: 'number', required: true },
      { key: 'from', label: 'Qaysi oydan kuchga kiradi', type: 'month', required: true },
    ];
    modal({ title: 'Yangi tarif', body: formHTML(f, { from: cm, formula: 'per_student' }), onMount: ov => { const s = ov.querySelector('[name=cat]'), n = ov.querySelector('[name=categoryName]').closest('.fld'); const sy = () => n.style.display = s.value === '_new' ? '' : 'none'; s.addEventListener('change', sy); sy(); },
      onOk: async ov => { const d = readForm(ov, f); const isNew = d.cat === '_new'; if (isNew && !String(d.categoryName || '').trim()) throw new Error('Yangi fan turi nomini yozing'); await run('tariffSave', { category: isNew ? '' : d.cat, categoryName: isNew ? d.categoryName : cats.find(c => c.value === d.cat)?.label, qualification: d.qualification || '', formula: d.formula, amount: d.amount, from: d.from }); } });
  };
  root.querySelectorAll('[data-tedit]').forEach(b => b.onclick = () => {
    const t = by('salaryTariffs', b.dataset.tedit);
    const f = [{ key: 'amount', label: "Yangi tarif (so'm)", type: 'number', required: true }, { key: 'from', label: 'Qaysi oydan kuchga kiradi', type: 'month', required: true }];
    modal({ title: `${esc(t.categoryName)}${t.qualification ? ' — ' + esc(QUAL[t.qualification]) : ''}`, size: 'sm', body: `<p class="muted" style="margin-top:0">Hozirgi: <b>${money(t.amount)}</b>. Boshqa oy tanlansa — yangi versiya yaratiladi, oldingi oylar eski narxda qoladi.</p>` + formHTML(f, { amount: t.amount, from: t.from <= cm ? cm : t.from }), onOk: async ov => { const d = readForm(ov, f); await run('tariffSave', { id: t.id, amount: d.amount, from: d.from }); } });
  });
  root.querySelectorAll('[data-ttog]').forEach(b => b.onclick = () => { const t = by('salaryTariffs', b.dataset.ttog); run('tariffToggle', { id: t.id, active: t.active === false }).catch(e => toast(e.message, 'err')); });
}

// ---- «Audit jurnali» tabi
export function auditPanel(root, redraw) {
  const rows = (S.data.auditLog || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)) || b.id - a.id);
  root.innerHTML = table({ id: 'audit', perPage: 30, rows, empty: "Jurnal bo'sh", cols: [
    { label: 'Vaqt', render: r => dt(r.at) }, { label: 'Kim', render: r => esc(r.by || '') }, { label: 'Amal', render: r => `<b>${esc(r.action)}</b>` },
    { label: 'Oy', render: r => esc(r.month ? monthLabel(r.month) : '—') }, { label: 'Tafsilot', render: r => esc(r.details || '') },
  ] });
  tableEvents(root, redraw);
}
