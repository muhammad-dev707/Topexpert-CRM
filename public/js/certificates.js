import { S, esc, ico, nameOf, table, tableEvents, resetPage, modal, formHTML, readForm, save, archive, confirmBox, toast, todayISO, fdate } from './core.js';

const parseCertificateText = text => {
  const clean = String(text || '').replace(/\r/g, '\n');
  const data = {};

  const numberMatch = clean.match(/(?:Sertifikat|Certificate|Reference)\s*(?:No|N[oо]|Number|raqami)?\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{7,})/i);
  if (numberMatch) data.number = numberMatch[1].trim();
  if (!data.number) {
    const idMatch = clean.match(/\b[A-Z0-9]{8,20}\b/g);
    const candidates = (idMatch || []).filter(x => /[A-Z]/i.test(x) && /\d/.test(x));
    if (candidates.length) data.number = candidates.sort((a, b) => b.length - a.length)[0];
  }

  const dates = [...clean.matchAll(/\d{1,2}[./-]\d{1,2}[./-]\d{4}/g)].map(m => normalizeDate(m[0])).filter(Boolean);
  if (dates.length) data.date = dates[0];
  if (dates.length > 1) data.validUntil = dates[dates.length - 1];

  if (/INGLIZ|ENGLISH|IELTS|TOEFL/i.test(clean)) { data.language = 'Ingliz tili'; data.course = 'Ingliz tili'; }
  else if (/RUSSIAN|РУССКИЙ/i.test(clean)) { data.language = 'Rus tili'; data.course = 'Rus tili'; }

  const levelMatch = clean.match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
  if (levelMatch) data.level = levelMatch[1].toUpperCase();

  const score = label => {
    const re = new RegExp(`(?:${label})[^\n\d]{0,20}(\\d{1,3})`, 'i');
    const match = clean.match(re);
    return match ? Math.min(100, Number(match[1])) : null;
  };
  data.listening = score('Listening|Tinglash|Listening') ?? score('Tinglash');
  data.reading = score('Reading|O\'qish|Reading') ?? score('O\'qish');
  data.writing = score('Writing|Yozish|Writing') ?? score('Yozish');
  data.speaking = score('Speaking|Gapirish|Speaking') ?? score('Gapirish');
  data.overall = score('Overall|Umumiy|Jami|Overall') ?? score('Umumiy');

  return data;
};

const lvlBadge = v => v ? `<span class="lvl-b lvl-${esc(String(v).toUpperCase().replace(/[^A-Z0-9]/g, ""))}">${esc(v)}</span>` : '<span class="muted">—</span>';
// Sertifikat faylini (rasm yoki PDF) oynada ko'rsatish
export async function viewCertificate(certificate) {
  const student = (S.data.students || []).find(s => Number(s.id) === Number(certificate?.studentId));
  return viewFile(certificate?.file, `Sertifikat${certificate?.number ? ' · ' + esc(certificate.number) : ''}${student ? ' — ' + esc(student.fullname) : ''}`, 'sertifikat');
}
// Yuklangan faylni (rasm yoki PDF) oynada ko'rsatadi: { data: dataURL, name, type }
export const isPdfFile = file => /pdf/i.test(file?.type || '') || /^data:application\/pdf/i.test(file?.data || '') || /\.pdf$/i.test(file?.name || '');
export async function viewFile(file, title, fallbackName = 'fayl') {
  if (!file?.data) return toast('Fayl yuklanmagan', 'err');
  const isPdf = isPdfFile(file);
  // data: URL o'rniga blob: URL — brauzerlar PDFni data: orqali ochishni bloklaydi
  let url = file.data;
  try { url = URL.createObjectURL(await (await fetch(file.data)).blob()); } catch {}
  const content = isPdf
    ? `<iframe src="${esc(url)}" title="Sertifikat" style="width:100%;height:72vh;border:0;border-radius:8px;background:#f1f5f9"></iframe>`
    : `<div style="text-align:center;background:#f1f5f9;border-radius:8px;padding:8px"><img src="${esc(url)}" alt="Sertifikat" style="max-width:100%;max-height:72vh;object-fit:contain;border-radius:6px"></div>`;
  const m = modal({
    title,
    size: 'lg', okText: 'Yopish', cancelText: 'Yuklab olish',
    body: content,
    onOk: () => true
  });
  // "Yuklab olish" tugmasi faylni saqlaydi, oyna yopilganda blob URL bo'shatiladi
  const dl = m.el.querySelector('footer [data-close]');
  if (dl) dl.onclick = () => { const a = document.createElement('a'); a.href = url; a.download = file.name || fallbackName; a.click(); };
  new MutationObserver((_, obs) => { if (!m.el.isConnected) { obs.disconnect(); if (url.startsWith('blob:')) URL.revokeObjectURL(url); } }).observe(document.body, { childList: true });
}

// Sertifikat qo'shish / tahrirlash modali (Sertifikatlar bo'limi va talaba sahifasidan ishlatiladi)
export function certificateModal({ studentId = null, certificate = null, after } = {}) {
  const fields = [
    { key: 'studentId', label: 'Mos talaba', type: 'select', required: true },
    { key: 'number', label: 'Sertifikat raqami', required: true },
    { key: 'date', label: 'Berilgan sana', type: 'date', required: true, default: todayISO() },
    { key: 'validUntil', label: 'Amal qilish muddati', type: 'date' },
    { key: 'course', label: 'Yo\'nalish / kurs' },
    { key: 'language', label: 'Chet tili' },
    { key: 'level', label: 'Daraja', placeholder: 'A1, A2, B1, B2, C1, C2' },
    { key: 'listening', label: 'Listening / Tinglash', type: 'number' },
    { key: 'reading', label: 'Reading / O\'qish', type: 'number' },
    { key: 'writing', label: 'Writing / Yozish', type: 'number' },
    { key: 'speaking', label: 'Speaking / Gapirish', type: 'number' },
    { key: 'overall', label: 'Umumiy ball', type: 'number' },
    { key: 'file', label: 'Sertifikat fayli', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', full: true }
  ];
  const initialStudent = Number(certificate?.studentId || studentId) || '';
  modal({
    title: certificate ? 'Sertifikatni tahrirlash' : 'Sertifikat qo\'shish', size: 'lg', okText: 'Saqlash',
    body: formHTML(fields, certificate || { studentId: initialStudent, date: todayISO() }),
    onMount: ov => {
      const studentSelect = ov.querySelector('[name="studentId"]');
      const details = document.createElement('div');
      details.className = 'student-certificate-details';
      studentSelect.closest('.fld')?.after(details);

      const updateDetails = () => {
        const student = (S.data.students || []).find(s => Number(s.id) === Number(studentSelect.value));
        if (!student) { details.innerHTML = ''; return; }
        const enrollment = (S.data.enrollments || []).find(e => Number(e.studentId) === Number(student.id));
        details.innerHTML = `<div><b>${esc(student.fullname)}</b><span>${esc(student.phone || 'Telefon yo‘q')}</span></div><div><small>Guruh</small><b>${esc(nameOf('groups', enrollment?.groupId))}</b></div>`;
      };

      const students = (S.data.students || []).slice().sort((a, b) => String(a.fullname).localeCompare(String(b.fullname)));
      studentSelect.innerHTML = '<option value="">Talabani tanlang</option>' + students.map(s => `<option value="${s.id}">${esc(s.fullname)}</option>`).join('');
      if (initialStudent) studentSelect.value = String(initialStudent);
      studentSelect.addEventListener('change', updateDetails);
      updateDetails();
    },
    onOk: async (ov, close) => {
      const d = readForm(ov, fields);
      if (!String(d.number || '').trim()) throw new Error('Sertifikat raqami majburiy');
      if (d.validUntil && d.date && d.validUntil < d.date) throw new Error('Amal qilish muddati berilgan sanadan oldin bo‘lmasligi kerak');
      const studentIdToSave = Number(d.studentId);
      if (!studentIdToSave) throw new Error('Talabani tanlang');
      const enrollment = (S.data.enrollments || []).find(e => Number(e.studentId) === studentIdToSave);
      await save('certificates', { ...(certificate || {}), ...d, number: String(d.number).trim(), studentId: studentIdToSave, groupId: enrollment?.groupId || certificate?.groupId || null, issuedAt: d.date });
      toast(certificate ? 'Sertifikat yangilandi' : 'Sertifikat qo\'shildi', 'ok');
      close();
      await after?.();
      return false;
    }
  });
}

export function certificates(root, params = {}) {
  // Standart: faqat sertifikat olganlar. /certificates/yoq — sertifikatsizlar
  const st = { groupId: '', q: '', has: params.filter === 'yoq' ? 'no' : 'yes' };
  const certs = () => S.data.certificates || [];
  const openAdd = (studentId = null, certificate = null) => certificateModal({ studentId, certificate, after: () => draw() });

  const buildRows = () => {
    const selectedGroup = Number(st.groupId) || null;
    const q = st.q.trim().toLowerCase();
    return (S.data.students || []).filter(s => {
      if (selectedGroup && !(S.data.enrollments || []).some(e => Number(e.studentId) === Number(s.id) && Number(e.groupId) === selectedGroup)) return false;
      return !q || String(s.fullname || '').toLowerCase().includes(q);
    }).map(s => {
      const enr = (S.data.enrollments || []).find(e => Number(e.studentId) === Number(s.id) && (!selectedGroup || Number(e.groupId) === selectedGroup));
      const certificate = certs().filter(c => Number(c.studentId) === Number(s.id)).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
      return { ...s, _groupId: enr?.groupId, certificate };
    }).filter(r => st.has === 'yes' ? r.certificate : st.has === 'no' ? !r.certificate : true);
  };

  const cols = [
    { label: 'F.I.O', sort: r => r.fullname, render: r => `<a href="#/students/${r.id}"><b>${esc(r.fullname)}</b></a><br><small class="muted">${esc(nameOf('groups', r._groupId))}</small>` },
    { label: 'Sertifikat', render: r => r.certificate ? `<span class="badge ok">Berilgan · ${esc(r.certificate.number || '')}</span>` : '<span class="badge warn">Yo‘q</span>' },
    { label: 'Til', render: r => r.certificate ? esc(r.certificate.language || r.certificate.course || '—') : '—' },
    { label: 'Daraja', sort: r => r.certificate?.level || '', render: r => lvlBadge(r.certificate?.level) },
    { label: 'Umumiy ball', render: r => r.certificate?.overall != null ? `<b>${esc(r.certificate.overall)}</b>` : '—' },
    { label: 'Berilgan sana', sort: r => r.certificate?.date || '', render: r => r.certificate ? esc(fdate(r.certificate.date || r.certificate.issuedAt)) : '—' },
    { label: 'Amal qilish muddati', render: r => r.certificate?.validUntil ? esc(fdate(r.certificate.validUntil)) : '—' },
    { label: '', render: r => r.certificate
      ? `${r.certificate.file?.data ? `<button class="btn sm" data-view-cert="${r.certificate.id}">${ico('eye')} Ko‘rish</button>` : ''}<button class="btn sm" data-edit-cert="${r.certificate.id}" title="Sertifikatni tahrirlash">${ico('edit')}</button><button class="btn sm danger" data-del-cert="${r.certificate.id}" title="Sertifikatni o‘chirish">${ico('trash')}</button>`
      : `<button class="btn sm primary" data-add-cert="${r.id}">${ico('plus')} Sertifikat qo‘shish</button>` }
  ];

  const bindRows = () => {
    tableEvents(root, drawTable);
    root.querySelectorAll('[data-add-cert]').forEach(b => b.onclick = () => openAdd(Number(b.dataset.addCert)));
    root.querySelectorAll('[data-view-cert]').forEach(b => b.onclick = () => viewCertificate(certs().find(x => String(x.id) === b.dataset.viewCert)));
    root.querySelectorAll('[data-edit-cert]').forEach(b => b.onclick = () => { const c = certs().find(x => String(x.id) === b.dataset.editCert); if (c) openAdd(c.studentId, c); });
    root.querySelectorAll('[data-del-cert]').forEach(b => b.onclick = () => confirmBox('Sertifikat o‘chirilsinmi?', async () => { await archive('certificates', Number(b.dataset.delCert)); draw(); }, 'O‘chirish'));
  };
  const drawTable = () => {
    const host = root.querySelector('[data-certificate-table]');
    if (!host) return;
    host.innerHTML = table({ id: 'certificates', cols, rows: buildRows(), perPage: 25, empty: st.has === 'yes' ? 'Sertifikat olgan talaba topilmadi' : 'Talaba topilmadi' });
    bindRows();
  };

  const draw = () => {
    const title = st.has === 'no' ? 'Sertifikat olmaganlar' : 'Sertifikat olganlar';
    root.innerHTML = `<div class="page-head"><h2>${title}</h2><div class="sp"></div><button class="btn primary" data-add-new>${ico('plus')} Sertifikat qo‘shish</button></div>
      <div class="card"><div class="filters">
        <select data-has>${[['yes', 'Sertifikat olganlar'], ['no', 'Sertifikat olmaganlar']].map(([v, l]) => `<option value="${v}" ${st.has === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-group><option value="">Barcha guruhlar</option>${S.data.groups.map(g => `<option value="${g.id}" ${String(g.id) === String(st.groupId) ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>
        <input data-q placeholder="Talaba F.I.O bo‘yicha" value="${esc(st.q)}"></div>
      <div data-certificate-table></div></div>`;
    drawTable();
    root.querySelector('[data-add-new]').onclick = () => openAdd();
    root.querySelector('[data-has]').onchange = e => { st.has = e.target.value; resetPage('certificates'); draw(); };
    root.querySelector('[data-group]').onchange = e => { st.groupId = e.target.value; resetPage('certificates'); drawTable(); };
    root.querySelector('[data-q]').oninput = e => { st.q = e.target.value; resetPage('certificates'); drawTable(); };
  };

  resetPage('certificates');
  draw();
}
