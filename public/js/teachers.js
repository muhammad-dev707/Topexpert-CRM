import { S, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, editModal, modal, formHTML, readForm, confirmBox, save, archive, toast, exportCSV, groupStudents, groupSubjects, teacherGroupIds, teacherWeight, sum, todayISO, api, inRange, branchList } from './core.js';
import { smsModal } from './lids.js';
import { viewFile, isPdfFile } from './certificates.js';
import { crudPage } from './crud.js';
import { staffFields, staffPrefill, staffTransform } from './staff.js';

export const teacherFields = () => staffFields('teacher');
export const teacherStudents = tid => { const g = teacherGroupIds(tid); return new Set(S.data.enrollments.filter(e => g.has(e.groupId)).map(e => e.studentId)); };
export function teacherShare(t) {
  // ustoz ulushi: guruh talabalari to'lovlari * foiz
  const gids = [...teacherGroupIds(t.id)];
  const total = Math.round(sum(S.data.payments.filter(p => gids.includes(p.groupId)), p => p.amount * teacherWeight(t.id, p.groupId)));
  const share = t.salaryType === 'Foiz' ? Math.round(total * (Number(t.salary) || 0) / 100) : t.salaryType === 'Oylik' ? Number(t.salary) || 0 : 0;
  const paid = sum(S.data.salaries.filter(s => s.ownerType === 'teacher' && s.ownerId === t.id), s => s.amount);
  return { total, share, paid, rest: share - paid };
}

export function teachers(root) {
  crudPage({
    id: 'teachers', col: 'teachers', title: "O'qituvchilar ro'yhati", addLabel: "Yangi o'qituvchi qo'shish", fields: teacherFields(), modalSize: 'lg', prefill: r => staffPrefill(r, 'teacher'), transform: staffTransform,
    search: r => r.fullname + (r.phone || ''), perPage: 20,
    cols: [
      { label: 'T/r', render: (r, i) => i },
      { label: "O'qituvchi", sort: r => r.fullname, render: r => `<a href="#/teachers/${r.id}" style="color:var(--primary)">${esc(r.fullname)}</a>`, csv: r => r.fullname },
      { label: 'Telefon', render: r => esc(r.phone || '') },
      { label: 'Filial', sort: r => r.branch || branchList()[0], render: r => esc(r.branch || branchList()[0]), csv: r => r.branch || branchList()[0] },
      { label: 'Stavka', render: r => r.rate ? `${esc(r.rate)} <small class="muted">${esc(r.workForm || '')}</small>` : '<span class="muted">—</span>' },
      { label: 'Guruh', num: true, sort: r => teacherGroupIds(r.id).size, render: r => teacherGroupIds(r.id).size },
      { label: "O'quvchi", num: true, sort: r => teacherStudents(r.id).size, render: r => teacherStudents(r.id).size },
      { label: 'Ish haqi', render: r => r.salaryType === 'Foiz' ? `${r.salary}%` : `${money(r.salary)} (${r.salaryType || ''})`, csv: r => r.salary },
    ],
    onRowClick: r => (location.hash = '#/teachers/' + r.id),
    rowFilter: () => true,
  })(root);
}

// O'qituvchi hujjatlari (formada yuklangan diplom va sertifikat) — rasm bo'lsa kichik ko'rinishi, bosilsa to'liq ochiladi
const DOCS = [{ key: 'dip', label: 'Diplom', status: 'diplomaStatus', file: 'diplomaFile' }, { key: 'cert', label: 'Sertifikat', status: 'certificateStatus', file: 'certificateFile' }];
function docsHTML(t) {
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${DOCS.map(d => {
    const f = t[d.file]; const st = t[d.status];
    const badge = st === 'Bor' ? (f?.data ? '<span class="badge ok">Bor</span>' : '<span class="badge warn">Bor, fayl yuklanmagan</span>') : st ? '<span class="badge bad">Yo\'q</span>' : '<span class="badge">Kiritilmagan</span>';
    const prev = !f?.data ? `<div class="empty" style="padding:18px 8px;font-size:12px">Fayl yo'q</div>`
      : isPdfFile(f) ? `<div style="display:grid;place-items:center;height:120px;background:#f1f5f9;border-radius:8px;font-weight:700;color:var(--bad)">PDF</div>`
      : `<img src="${esc(f.data)}" alt="${d.label}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;background:#f1f5f9">`;
    return `<div style="border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;align-items:center;gap:6px"><b>${d.label}</b><span style="flex:1"></span>${badge}</div>
      ${f?.data ? `<a href="#" data-doc="${d.key}" title="Ko'rish" style="display:block">${prev}</a><small class="muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name || '')}</small><button class="btn sm" data-doc="${d.key}">${ico('eye')} Ko'rish</button>` : prev}</div>`;
  }).join('')}</div>`;
}

export function teacherDetail(root, { id }) {
  let tab = 'main'; let hide = true;
  const draw = () => {
    const t = by('teachers', id); if (!t) return (root.innerHTML = '<div class="card empty">Topilmadi</div>');
    const gs = S.data.groups.filter(g => teacherGroupIds(t.id).has(g.id)); const sh = teacherShare(t);
    const att = S.data.attendance.filter(a => gs.some(g => g.id === a.groupId)); const present = att.length ? Math.round(att.filter(a => a.status === 'Keldi').length / att.length * 100) : 0;
    const grades = (S.data.grades || []).filter(a => gs.some(g => g.id === a.groupId) && a.grade).map(a => a.grade); const avg = grades.length ? (sum(grades) / grades.length).toFixed(1) : '—';
    const ret = 100 - Math.round(S.data.removals.filter(r => gs.some(g => g.id === r.groupId)).length / Math.max(1, teacherStudents(t.id).size) * 100);
    const tabs = [['main', 'Asosiy'], ['groups', 'Guruhlar'], ['fin', 'Moliya']];
    let panel = '';
    if (tab === 'main') panel = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div class="card flat"><h4 style="margin-bottom:10px">Asosiy ma'lumotlar</h4><dl class="kv"><dt>Telefon raqam</dt><dd style="color:var(--primary)">${esc(t.phone || '—')}</dd><dt>Filial</dt><dd>${esc(t.branch || branchList()[0])}</dd><dt>Tug'ilgan sana</dt><dd>${fdate(t.birth)}</dd><dt>Jinsi</dt><dd>${esc(t.gender || '—')}</dd><dt>Maosh</dt><dd>${t.salaryType === 'Foiz' ? t.salary + '%' : money(t.salary)} ${esc(t.salaryType || '')}</dd><dt>Izoh</dt><dd>${esc(t.note || '—')}</dd></dl></div>
      <div class="card flat"><h4 style="margin-bottom:10px">Diplom va sertifikat</h4>${docsHTML(t)}</div></div>`;
    if (tab === 'groups') panel = table({ id: 'tg', cols: [{ label: 'Guruh', render: g => `<a href="#/groups/${g.id}">${esc(g.name)}</a>` }, { label: 'Dars beradigan fanlari', render: g => groupSubjects(g.id).filter(x => x.teacherId === t.id || (x.split && x.teacherIdB === t.id)).map(x => `<span class="tagc">${esc(nameOf('courses', x.courseId))}${x.split ? (x.teacherId === t.id ? ' (A)' : ' (B)') : ''}</span>`).join('') || (g.teacherId === t.id ? '<span class="muted">Sinf rahbari</span>' : '—') }, { label: 'Kunlar', render: g => (g.days || []).join(', ') }, { label: "O'quvchilar", render: g => groupStudents(g.id).length }, { label: 'Narx', num: true, render: g => money(g.price) }], rows: gs });
    if (tab === 'fin') panel = `<div class="stat-row"><div class="stat"><small>Jami to'lovlar</small><b>${money(sh.total)}</b></div><div class="stat"><small>Ulush</small><b>${money(sh.share)}</b></div><div class="stat"><small>To'langan</small><b>${money(sh.paid)}</b></div><div class="stat"><small>Qoldiq</small><b class="${sh.rest > 0 ? 'neg' : 'pos'}">${money(sh.rest)}</b></div></div>` + table({ id: 'tf', cols: [{ label: 'Sana', render: s => fdate(s.date) }, { label: 'Summa', num: true, render: s => money(s.amount) }, { label: 'Usul', render: s => esc(nameOf('paymentTypes', s.methodId)) }, { label: 'Izoh', render: s => esc(s.note || '') }], rows: S.data.salaries.filter(s => s.ownerType === 'teacher' && s.ownerId === t.id) });
    root.innerHTML = `<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:14px"><a class="btn round" href="#/teachers">${ico('back')}</a><div class="avatar" style="width:42px;height:42px">${esc(t.fullname.split(' ').map(w => w[0]).slice(0, 2).join(''))}</div>
        <div><h3 style="font-size:16px">${esc(t.fullname)}</h3><small class="muted">${esc(t.phone || '')} · ${esc(t.branch || branchList()[0])} · Talabalar soni: ${teacherStudents(t.id).size}</small></div><div class="sp" style="flex:1"></div>
        <button class="btn sm" data-edit>${ico('edit')} Tahrirlash</button><button class="btn sm" data-sms>${ico('mail')} SMS</button><button class="btn sm primary" data-salary>${ico('money')} Ish haqi to'lash</button></div>
      <div class="stat-row"><div class="stat"><small>O'quvchilar soni</small><b>${teacherStudents(t.id).size}</b></div><div class="stat"><small>Guruh</small><b>${gs.length}</b></div><div class="stat"><small>Retention</small><b class="pos">${ret}%</b></div><div class="stat"><small>Davomat</small><b>${present}%</b></div><div class="stat"><small>O'rtacha baho</small><b>${avg}</b></div><div class="stat"><small>O'qituvchi balansi</small><b>${hide ? '••••••' : money(sh.rest)}</b> <a href="#" data-eye>${ico('eye').replace('<svg', '<svg width="16" height="16"')}</a></div></div>
      <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<div class="tab ${k === tab ? 'active' : ''}" data-tab="${k}">${l}</div>`).join('')}</div>${panel}</div>`;
    tableEvents(root, draw);
    root.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { tab = x.dataset.tab; draw(); });
    root.querySelectorAll('[data-doc]').forEach(b => b.onclick = e => { e.preventDefault(); const d = DOCS.find(x => x.key === b.dataset.doc); viewFile(t[d.file], `${d.label} — ${esc(t.fullname)}`, d.label.toLowerCase()); });
    root.querySelector('[data-eye]').onclick = e => { e.preventDefault(); hide = !hide; draw(); };
    root.querySelector('[data-edit]').onclick = () => editModal({ col: 'teachers', fields: teacherFields(), rec: staffPrefill({ ...t, password: '' }, 'teacher'), transform: staffTransform, size: 'lg', after: draw });
    root.querySelector('[data-sms]').onclick = () => smsModal([t]);
    root.querySelector('[data-salary]').onclick = () => salaryModal({ ownerType: 'teacher', ownerId: t.id, amount: Math.max(0, sh.rest) }, draw);
  };
  draw();
}

export function salaryModal(rec = {}, after) {
  const fields = [
    { key: 'ownerType', label: 'Turi', type: 'select', options: [{ value: 'teacher', label: "O'qituvchi" }, { value: 'worker', label: 'Xodim' }] },
    { key: 'ownerId', label: 'Xodim / ustoz', type: 'select', options: [...S.data.teachers.map(t => ({ value: 't' + t.id, label: t.fullname + " (o'qituvchi)" })), ...S.data.workers.map(t => ({ value: 'w' + t.id, label: t.fullname + ' (xodim)' }))], required: true },
    { key: 'amount', label: 'Summa', type: 'number', required: true }, { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes', required: true },
    { key: 'date', label: 'Sana', type: 'date' }, { key: 'note', label: 'Izoh', type: 'textarea' },
  ].filter(f => f.key !== 'ownerType');
  const pre = { ...rec, ownerId: (rec.ownerType === 'worker' ? 'w' : 't') + rec.ownerId, date: todayISO(), methodId: S.data.paymentTypes[0]?.id };
  if (!rec.ownerId) pre.ownerId = '';
  modal({ title: 'Ish haqi to\'lash', body: formHTML(fields, pre), onOk: async ov => { const d = readForm(ov, fields); const ownerType = d.ownerId.startsWith('t') ? 'teacher' : 'worker'; await save('salaries', { ...d, ownerType, ownerId: Number(d.ownerId.slice(1)) }); toast("Ish haqi to'landi", 'ok'); await after?.(); } });
}
