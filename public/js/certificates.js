import { S, esc, ico, load, by, nameOf, table, tableEvents, resetPage, modal, formHTML, readForm, save, archive, confirmBox, toast, todayISO, fdate } from './core.js';

export function certificates(root) {
  const st = { groupId: '', q: '' };
  const certs = () => S.data.certificates || [];

  const openAdd = (studentId = null, groupId = null, certificate = null) => {
    const fields = [
      { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups', required: true },
      { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
      { key: 'number', label: 'Sertifikat raqami', required: true },
      { key: 'date', label: 'Berilgan sana', type: 'date', required: true, default: todayISO() },
      { key: 'course', label: 'Yo\'nalish / kurs' },
      { key: 'file', label: 'Sertifikat fayli', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', full: true }
    ];
    modal({
      title: certificate ? 'Sertifikatni tahrirlash' : 'Sertifikat qo\'shish', size: 'lg', okText: 'Saqlash',
      body: formHTML(fields, certificate || { groupId: groupId || st.groupId || '', studentId: studentId || '', date: todayISO() }),
      onMount: ov => {
        const groupSelect = ov.querySelector('[name="groupId"]');
        const studentSelect = ov.querySelector('[name="studentId"]');
        const updateStudents = () => {
          const gid = Number(groupSelect.value);
          const ids = new Set((S.data.enrollments || []).filter(e => Number(e.groupId) === gid).map(e => Number(e.studentId)));
          const current = studentSelect.value;
          studentSelect.innerHTML = '<option value="">Talabani tanlang</option>' + (S.data.students || []).filter(s => ids.has(Number(s.id))).sort((a, b) => String(a.fullname).localeCompare(String(b.fullname))).map(s => `<option value="${s.id}" ${String(s.id) === current ? 'selected' : ''}>${esc(s.fullname)}</option>`).join('');
        };
        groupSelect.addEventListener('change', updateStudents);
        if (studentId) updateStudents();
      },
      onOk: async (ov, close) => {
        const d = readForm(ov, fields);
        await save('certificates', { ...(certificate || {}), ...d, groupId: Number(d.groupId), studentId: Number(d.studentId), issuedAt: d.date });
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
      { label: 'Sana', render: r => r.certificate ? esc(fdate(r.certificate.date || r.certificate.issuedAt)) : '—' },
      { label: '', render: r => r.certificate
        ? `${r.certificate.file?.data ? `<a class="btn sm" href="${esc(r.certificate.file.data)}" download="${esc(r.certificate.file.name || 'sertifikat')}">${ico('download')} Ko‘rish</a>` : ''}<button class="btn sm" data-edit-cert="${r.certificate.id}" title="Sertifikatni tahrirlash">${ico('edit')}</button><button class="btn sm danger" data-del-cert="${r.certificate.id}" title="Sertifikatni o‘chirish">${ico('trash')}</button>`
        : `<button class="btn sm primary" data-add-cert="${r.id}|${r._groupId || ''}">${ico('plus')} Sertifikat qo‘shish</button>` }
    ];

    root.innerHTML = `<div class="page-head"><h2>Sertifikatlar</h2><div class="sp"></div><button class="btn primary" data-add-global>${ico('plus')} Sertifikat qo‘shish</button></div>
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
    root.querySelector('[data-add-global]').onclick = () => openAdd();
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
