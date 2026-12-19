import { S, esc, ico, load, by, nameOf, table, tableEvents, resetPage, modal, formHTML, readForm, save, archive, confirmBox, toast, todayISO, fdate } from './core.js';

let ocrLoading = null;
const loadScript = (src, key) => new Promise((resolve, reject) => {
  if (window[key]) return resolve(window[key]);
  const existing = [...document.scripts].find(s => s.src === src);
  if (existing) { existing.addEventListener('load', () => resolve(window[key]), { once: true }); existing.addEventListener('error', reject, { once: true }); return; }
  const script = document.createElement('script'); script.src = src; script.onload = () => resolve(window[key]); script.onerror = reject; document.head.appendChild(script);
});

const normalizeText = value => String(value || '').toLocaleLowerCase().replace(/['’`]/g, '').replace(/[^a-zA-Z0-9а-яА-ЯўқғҳЎҚҒҲ\s]/g, ' ').replace(/\s+/g, ' ').trim();

const normalizeDate = value => {
  const match = String(value || '').match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (!match) return '';
  const [, d, m, y] = match;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
};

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

const renderCertificateCanvas = async file => {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'pdfjsLib');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return canvas;
  }
  return file;
};

const recognizeCertificate = async file => {
  await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js', 'Tesseract');
  const source = await renderCertificateCanvas(file);
  const result = await window.Tesseract.recognize(source, 'eng+rus', { logger: () => {} });
  return result.data?.text || '';
};

export function certificates(root) {
  const st = { groupId: '', q: '' };
  const certs = () => S.data.certificates || [];

  const openAdd = (studentId = null, groupId = null, certificate = null) => {
    const fields = [
      { key: 'studentId', label: 'Mos talaba', type: 'select', required: true },
      { key: 'number', label: 'Sertifikat raqami', required: true },
      { key: 'date', label: 'Berilgan sana', type: 'date', required: true, default: todayISO() },
      { key: 'validUntil', label: 'Amal qilish muddati', type: 'date', required: true },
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
    modal({
      title: certificate ? 'Sertifikatni tahrirlash' : 'Sertifikat qo\'shish', size: 'lg', okText: 'Saqlash',
      body: formHTML(fields, certificate || { studentId: studentId || '', date: todayISO() }) + `<div class="certificate-ocr"><button type="button" class="btn" data-ocr-cert>${ico('search')} Fayldan ma'lumotlarni olish</button><span data-ocr-status class="muted"></span></div>`,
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

        const updateStudents = () => {
          const current = Number(studentSelect.value);
          const matches = (S.data.students || []).slice().sort((a, b) => String(a.fullname).localeCompare(String(b.fullname)));
          studentSelect.innerHTML = '<option value="">Talabani tanlang</option>' + matches.slice(0, 100).map(s => `<option value="${s.id}" ${s.id === current ? 'selected' : ''}>${esc(s.fullname)}</option>`).join('');
          if (current && matches.some(s => s.id === current)) studentSelect.value = String(current);
          updateDetails();
        };

        studentSelect.addEventListener('change', updateDetails);
        updateStudents();

        const ocrButton = ov.querySelector('[data-ocr-cert]');
        const ocrStatus = ov.querySelector('[data-ocr-status]');
        const fileInput = ov.querySelector('[name="file"]');
        const readCertificate = async () => {
          const file = fileInput?.files?.[0];
          if (!file) { if (ocrStatus) ocrStatus.textContent = 'Avval sertifikat faylini tanlang'; return; }
          if (ocrLoading) return;
          try {
            if (ocrStatus) ocrStatus.textContent = 'OCR orqali o‘qilmoqda...';
            ocrLoading = recognizeCertificate(file);
            const text = await ocrLoading;
            const parsed = parseCertificateText(text);

            const setField = (key, value) => { if (value !== undefined && value !== null && value !== '') { const el = ov.querySelector(`[name="${key}"]`); if (el) { el.value = String(value); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } } };
            setField('number', parsed.number);
            setField('date', parsed.date);
            setField('validUntil', parsed.validUntil);
            setField('course', parsed.course);
            setField('language', parsed.language);
            setField('level', parsed.level);
            setField('listening', parsed.listening);
            setField('reading', parsed.reading);
            setField('writing', parsed.writing);
            setField('speaking', parsed.speaking);
            setField('overall', parsed.overall);

            const normalizedText = normalizeText(text);
            let best = null;
            let bestScore = 0;
            for (const student of S.data.students || []) {
              const name = normalizeText(student.fullname);
              const terms = name.split(' ').filter(Boolean);
              const score = terms.filter(term => normalizedText.includes(term)).length;
              if (score > bestScore) { bestScore = score; best = student; }
            }
            if (best && bestScore >= 2) {
              studentSelect.value = String(best.id);
              updateDetails();
            }
            const found = ['number', 'date', 'validUntil', 'language', 'level', 'overall'].filter(key => parsed[key] !== undefined && parsed[key] !== null && parsed[key] !== '').length;
            if (ocrStatus) ocrStatus.textContent = found ? `Ma’lumotlar topildi: ${found} ta maydon. Tekshirib saqlang.` : 'Matn topildi, ammo maydonlar aniqlanmadi. Ma’lumotlarni qo‘lda tekshiring.';
          } catch (error) {
            if (ocrStatus) ocrStatus.textContent = 'OCR bajarilmadi: ' + (error.message || 'Faylni o‘qib bo‘lmadi');
          } finally {
            ocrLoading = null;
          }
        };
        ocrButton?.addEventListener('click', readCertificate);
        fileInput?.addEventListener('change', () => setTimeout(readCertificate, 350));
        if (certificate) studentSelect.value = String(certificate.studentId);
        else if (studentId) studentSelect.value = String(studentId);
        updateDetails();
      },
      onOk: async (ov, close) => {
        const d = readForm(ov, fields);
        if (!String(d.number || '').trim()) throw new Error('Sertifikat raqami majburiy');
        if (d.validUntil && d.date && d.validUntil < d.date) throw new Error('Amal qilish muddati berilgan sanadan oldin bo‘lmasligi kerak');
        const studentIdToSave = Number(d.studentId);
        const enrollment = (S.data.enrollments || []).find(e => Number(e.studentId) === studentIdToSave);
        await save('certificates', { ...(certificate || {}), ...d, studentId: studentIdToSave, groupId: enrollment?.groupId || certificate?.groupId || null, issuedAt: d.date });
        await load();
        toast(certificate ? 'Sertifikat yangilandi' : 'Sertifikat qo\'shildi', 'ok');
        setTimeout(draw, 0);
        return true;
      }
    });
  };

  const draw = () => {
    const selectedGroup = Number(st.groupId) || null;
    let students = (S.data.students || []).filter(s => {
      if (!selectedGroup) return true;
      return (S.data.enrollments || []).some(e => Number(e.studentId) === Number(s.id) && Number(e.groupId) === selectedGroup);
    });
    if (st.q) students = students.filter(s => String(s.fullname || '').toLowerCase().includes(st.q.toLowerCase()));

    const studentRows = students.map(s => {
      const enr = (S.data.enrollments || []).find(e => Number(e.studentId) === Number(s.id) && (!selectedGroup || Number(e.groupId) === selectedGroup));
      const certificate = certs().find(c => Number(c.studentId) === Number(s.id));
      return { ...s, _groupId: enr?.groupId, certificate };
    });

    const cols = [
      { label: 'F.I.O', sort: r => r.fullname, render: r => `<b>${esc(r.fullname)}</b><br><small class="muted">${esc(nameOf('groups', r._groupId))}</small>` },
      { label: 'Sertifikat', render: r => r.certificate ? `<span class="badge ok">Berilgan · ${esc(r.certificate.number || '')}</span>` : '<span class="badge warn">Yo‘q</span>' },
      { label: 'Til / daraja', render: r => r.certificate ? `${esc(r.certificate.language || r.certificate.course || '—')}${r.certificate.level ? ` · ${esc(r.certificate.level)}` : ''}` : '—' },
      { label: 'Umumiy ball', render: r => r.certificate?.overall != null ? `<b>${esc(r.certificate.overall)}</b>` : '—' },
      { label: 'Berilgan sana', render: r => r.certificate ? esc(fdate(r.certificate.date || r.certificate.issuedAt)) : '—' },
      { label: 'Amal qilish muddati', render: r => r.certificate?.validUntil ? esc(fdate(r.certificate.validUntil)) : '—' },
      { label: '', render: r => r.certificate
        ? `${r.certificate.file?.data ? `<a class="btn sm" href="${esc(r.certificate.file.data)}" download="${esc(r.certificate.file.name || 'sertifikat')}">${ico('download')} Ko‘rish</a>` : ''}<button class="btn sm" data-edit-cert="${r.certificate.id}" title="Sertifikatni tahrirlash">${ico('edit')}</button><button class="btn sm danger" data-del-cert="${r.certificate.id}" title="Sertifikatni o‘chirish">${ico('trash')}</button>`
        : `<button class="btn sm primary" data-add-cert="${r.id}|${r._groupId || ''}">${ico('plus')} Sertifikat qo‘shish</button>` }
    ];

    root.innerHTML = `<div class="page-head"><h2>Sertifikatlar</h2><div class="sp"></div></div>
      <div class="card"><div class="filters"><select data-group><option value="">Barcha guruhlar</option>${S.data.groups.map(g => `<option value="${g.id}" ${String(g.id) === String(st.groupId) ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select><input data-q placeholder="Talaba F.I.O bo‘yicha" value="${esc(st.q)}"></div>
      <div data-certificate-table>${table({ id: 'certificates', cols, rows: studentRows, perPage: 25, empty: 'Talaba topilmadi' })}</div></div>`;

    tableEvents(root, draw);
    root.querySelector('[data-group]').onchange = e => { st.groupId = e.target.value; resetPage('certificates'); draw(); };
    const search = root.querySelector('[data-q]');
    if (search) {
      search.oninput = e => {
        st.q = e.target.value;
        resetPage('certificates');
        const cursor = search.selectionStart;
        let filtered = (S.data.students || []).filter(s => {
          if (st.groupId) {
            if (!(S.data.enrollments || []).some(enr => Number(enr.studentId) === Number(s.id) && Number(enr.groupId) === Number(st.groupId))) return false;
          }
          return !st.q || String(s.fullname || '').toLowerCase().includes(st.q.toLowerCase());
        }).map(s => {
          const enr = (S.data.enrollments || []).find(e => Number(e.studentId) === Number(s.id) && (!st.groupId || Number(e.groupId) === Number(st.groupId)));
          return { ...s, _groupId: enr?.groupId, certificate: certs().find(c => Number(c.studentId) === Number(s.id)) };
        });
        const tableHost = root.querySelector('[data-certificate-table]');
        if (tableHost) tableHost.innerHTML = table({ id: 'certificates', cols, rows: filtered, perPage: 25, empty: 'Talaba topilmadi' });
        tableEvents(root, draw);
        root.querySelectorAll('[data-add-cert]').forEach(b => b.onclick = () => { const [studentId, groupId] = b.dataset.addCert.split('|'); openAdd(Number(studentId), Number(groupId)); });
        root.querySelectorAll('[data-edit-cert]').forEach(b => b.onclick = () => { const certificate = certs().find(c => String(c.id) === b.dataset.editCert); if (certificate) openEdit(certificate); });
        root.querySelectorAll('[data-del-cert]').forEach(b => b.onclick = () => confirmBox('Sertifikat o‘chirilsinmi?', async () => { await archive('certificates', Number(b.dataset.delCert)); await load(); draw(); }, 'O‘chirish'));
        search.focus();
        search.setSelectionRange(cursor, cursor);
      };
    }
    root.querySelectorAll('[data-add-cert]').forEach(b => b.onclick = () => { const [studentId, groupId] = b.dataset.addCert.split('|'); openAdd(Number(studentId), Number(groupId)); });
    root.querySelectorAll('[data-edit-cert]').forEach(b => b.onclick = () => {
      const certificate = certs().find(c => String(c.id) === b.dataset.editCert);
      if (!certificate) return;
      openEdit(certificate);
    });
    root.querySelectorAll('[data-del-cert]').forEach(b => b.onclick = () => {
      confirmBox('Sertifikat o‘chirilsinmi?', async () => { await archive('certificates', Number(b.dataset.delCert)); await load(); draw(); }, 'O‘chirish');
    });
  };

  const openEdit = certificate => {
    openAdd(certificate.studentId, certificate.groupId, certificate);
  };

  draw();
}
