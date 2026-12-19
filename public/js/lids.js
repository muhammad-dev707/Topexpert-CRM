import { S, esc, ico, modal, editModal, confirmBox, save, archive, toast, by, nameOf, formHTML, readForm, todayISO, fdate, load, api, DAYS_JS } from './core.js';

export const lidFields = () => [
  { key: 'name', label: 'Ism-familiya', required: true },
  { key: 'phone', label: 'Telefon raqam', type: 'tel', required: true },
  { key: 'directionId', label: "Yo'nalish", type: 'select', ref: 'directions' },
  { key: 'source', label: 'Manba', type: 'select', options: ['Instagram', 'Telegram', 'Tavsiya', 'Sayt', "Qo'ng'iroq", 'Boshqa'] },
  { key: 'stageId', label: "Bo'lim", type: 'select', ref: 'stages' },
  { key: 'assigneeId', label: "Mas'ul xodim", type: 'select', ref: 'workers', refLabel: 'fullname' },
  { key: 'tags', label: 'Teglar', type: 'multi', ref: 'tags', filter: t => t.type === 'Lid' },
  { key: 'note', label: 'Izoh', type: 'textarea' },
];

export function lids(root) {
  const st = { q: '', course: '', assignee: '' };
  const draw = () => {
    const stages = S.data.stages.slice().sort((a, b) => a.order - b.order);
    let list = S.data.lids;
    if (st.q) { const q = st.q.toLowerCase(); list = list.filter(l => (l.name + (l.phone || '')).toLowerCase().includes(q)); }
    if (st.course) list = list.filter(l => String(l.directionId) === st.course);
    if (st.assignee) list = list.filter(l => String(l.assigneeId) === st.assignee);
    root.innerHTML = `
      <div class="page-head"><div class="filters" style="margin:0"><input data-q placeholder="Ism yoki telefon raqam" value="${esc(st.q)}" style="min-width:230px">
        <select data-course><option value="">Barcha yo'nalishlar</option>${S.data.directions.map(c => `<option value="${c.id}" ${String(c.id) === st.course ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select data-asg><option value="">Barcha mas'ullar</option>${S.data.workers.map(c => `<option value="${c.id}" ${String(c.id) === st.assignee ? 'selected' : ''}>${esc(c.fullname)}</option>`).join('')}</select></div>
        <div class="sp"></div><span class="muted">Jami lidlar: <b>${list.length}</b></span>
        <button class="btn" data-addstage>${ico('plus')} Yangi bo'lim</button><button class="btn primary" data-addlid>${ico('plus')} Yangi lid</button></div>
      <div class="kanban">${stages.map((s, i) => {
        const cards = list.filter(l => l.stageId === s.id).sort((a, b) => String(b.stageChangedAt).localeCompare(String(a.stageChangedAt)));
        return `<div class="col" data-stage="${s.id}"><h4><span>${esc(s.name)} (${cards.length})</span>${i === 0 ? `<button class="btn sm primary" data-add="${s.id}">+ Qo'shish</button>` : `<span><button class="btn sm" data-ren="${s.id}" title="Nomini o'zgartirish">${ico('edit')}</button></span>`}</h4>
          <div class="cards">${cards.map(l => {
            const days = Math.floor((Date.now() - new Date(l.stageChangedAt || l.createdAt)) / 864e5);
            return `<div class="lid ${days > 25 && i > 0 && i < stages.length - 2 ? 'stale' : ''}" draggable="true" data-lid="${l.id}"><div class="n">${ico('user').replace('<svg', '<svg width="12" height="12"')} ${esc(l.name)}</div><div>${ico('phone').replace('<svg', '<svg width="12" height="12"')} ${esc(l.phone || '')}</div>${l.directionId ? `<div><span class="tagc">${esc(nameOf('directions', l.directionId))}</span></div>` : ''}<div class="muted">${ico('cal').replace('<svg', '<svg width="12" height="12"')} ${fdate(l.createdAt)}</div></div>`;
          }).join('')}</div></div>`;
      }).join('')}</div>`;
    const q = root.querySelector('[data-q]');
    q.oninput = e => { st.q = e.target.value; const p = e.target.selectionStart; draw(); const n = root.querySelector('[data-q]'); n.focus(); n.setSelectionRange(p, p); };
    root.querySelector('[data-course]').onchange = e => { st.course = e.target.value; draw(); };
    root.querySelector('[data-asg]').onchange = e => { st.assignee = e.target.value; draw(); };
    const addLid = stageId => editModal({ col: 'lids', title: "Yangi lid qo'shish", fields: lidFields(), rec: { stageId: stageId || S.data.stages[0]?.id, assigneeId: S.user.id }, transform: d => ({ ...d, stageChangedAt: new Date().toISOString() }), after: draw });
    root.querySelector('[data-addlid]').onclick = () => addLid();
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => addLid(Number(b.dataset.add)));
    root.querySelector('[data-addstage]').onclick = () => modal({ title: "Yangi bo'lim qo'shish", body: formHTML([{ key: 'name', label: 'Nomi', required: true }]), onOk: async ov => { const d = readForm(ov, [{ key: 'name', label: 'Nomi', required: true }]); const order = Math.max(...S.data.stages.map(s => s.order), 0) + 1; await save('stages', { ...d, order }); draw(); } });
    root.querySelectorAll('[data-ren]').forEach(b => b.onclick = () => { const s = by('stages', b.dataset.ren); modal({ title: "Bo'lim nomini o'zgartirish", body: formHTML([{ key: 'name', label: 'Nomi' }], s), onOk: async ov => { await save('stages', { ...s, name: readForm(ov, [{ key: 'name', label: 'Nomi' }]).name }); draw(); } }); });
    root.querySelectorAll('[data-lid]').forEach(c => {
      c.ondragstart = e => { e.dataTransfer.setData('text/plain', c.dataset.lid); };
      c.onclick = () => openLid(by('lids', c.dataset.lid), draw);
    });
    root.querySelectorAll('.col').forEach(col => {
      col.ondragover = e => { e.preventDefault(); col.classList.add('over'); };
      col.ondragleave = () => col.classList.remove('over');
      col.ondrop = async e => {
        e.preventDefault(); col.classList.remove('over');
        const lid = by('lids', e.dataTransfer.getData('text/plain')); const stage = by('stages', col.dataset.stage);
        if (!lid || lid.stageId === stage.id) return;
        if (stage.name === 'Rad qildi') return rejectModal(lid, stage, draw);
        await save('lids', { ...lid, stageId: stage.id, stageChangedAt: new Date().toISOString() }); draw();
      };
    });
  };
  draw();
}

function rejectModal(lid, stage, draw) {
  modal({ title: "Rad qilish sababi", size: 'sm', body: formHTML([{ key: 'lostReason', label: 'Sabab', type: 'select', options: S.data.reasons.filter(r => r.kind === 'lost').map(r => r.name) }, { key: 'note', label: 'Izoh', type: 'textarea' }], lid),
    onOk: async ov => { const d = readForm(ov, [{ key: 'lostReason' }, { key: 'note' }]); await save('lids', { ...lid, ...d, stageId: stage.id, stageChangedAt: new Date().toISOString() }); draw(); } });
}

export function openLid(lid, draw) {
  const fields = lidFields();
  modal({ title: esc(lid.name), size: 'lg', okText: 'Saqlash', body: formHTML(fields, lid) + `<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ok" data-conv>${ico('grad')} Talabaga aylantirish</button><button class="btn" data-trial style="color:#0369a1">Sinov darsiga qo'shish</button><button class="btn" data-sms>${ico('mail')} SMS jo'natish</button><button class="btn danger" data-rm>${ico('trash')} Arxivga</button></div>`,
    onMount: (ov, close) => {
      // Liddan talaba: bir lid faqat bir marta talabaga aylanadi (qayta bosilsa mavjud talaba ochiladi)
      let busy = false;
      const lidStudent = async () => {
        const existing = S.data.students.find(x => x.fromLid === lid.id);
        if (existing) return existing;
        if (busy) return null; busy = true;
        try { return await save('students', { fullname: lid.name, phone: lid.phone, gender: lid.gender || '', pinfl: lid.pinfl || '', passport: lid.passport || '', birthDate: lid.birthDate || '', parentPhone: lid.parentPhone || '', motherPhone: lid.motherPhone || '', directionId: lid.directionId || null, tags: lid.tags || [], balance: 0, coins: 0, crystals: 0, note: lid.note || '', createdAt: new Date().toISOString(), fromLid: lid.id }); } finally { busy = false; }
      };
      ov.querySelector('[data-conv]').onclick = async () => {
        const had = S.data.students.some(x => x.fromLid === lid.id);
        const s = await lidStudent(); if (!s) return;
        const fin = S.data.stages.find(x => x.name === "To'liq to'lov"); await save('lids', { ...lid, stageId: fin?.id || lid.stageId, stageChangedAt: new Date().toISOString() });
        toast(had ? 'Bu lid allaqachon talabaga aylantirilgan' : 'Talaba yaratildi', 'ok'); close(); location.hash = '#/students/' + s.id;
      };
      // Liddan sinov darsiga: talaba yaratiladi va guruhga «Sinov darsida» holatida qo'shiladi
      ov.querySelector('[data-trial]').onclick = async () => {
        const s = await lidStudent(); if (!s) return;
        close(); location.hash = '#/students/' + s.id;
        const { addToGroupModal } = await import('./actions.js'); addToGroupModal({ studentId: s.id, status: 'Sinov' });
      };
      ov.querySelector('[data-sms]').onclick = () => smsModal([lid]);
      ov.querySelector('[data-rm]').onclick = () => confirmBox('Lid arxivga o\'tkaziladi', async () => { await archive('lids', lid.id); close(); draw(); });
    },
    onOk: async ov => { const d = readForm(ov, fields); const moved = d.stageId !== lid.stageId; await save('lids', { ...lid, ...d, ...(moved ? { stageChangedAt: new Date().toISOString() } : {}) }); toast('Saqlandi', 'ok'); draw(); } });
}

export function smsModal(targets, { bot = false } = {}) {
  const tpl = S.data.smsTemplates;
  modal({ title: "SMS jo'natish", body: `<div class="stack"><div class="muted">Qabul qiluvchilar: <b>${targets.length}</b> ta</div>
    <div class="fld"><label>Shablon</label><select id="smt"><option value="">Shablonsiz</option>${tpl.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div>
    <div class="fld"><label>Xabar matni</label><textarea id="smx" rows="4"></textarea><small class="muted" id="smc">0 belgi · 0 SMS</small></div>
    ${bot ? '<label><input type="checkbox" id="smb"> Botga ham yuborilsin</label>' : ''}</div>`,
    okText: 'Yuborish', onMount: ov => { const t = ov.querySelector('#smx'); ov.querySelector('#smt').onchange = e => { const x = by('smsTemplates', e.target.value); t.value = x ? x.text : ''; t.oninput(); }; t.oninput = () => { const n = t.value.length; const per = /[а-яё]/i.test(t.value) ? 70 : 160; ov.querySelector('#smc').textContent = `${n} belgi · ${Math.ceil(n / per) || 0} SMS`; }; },
    onOk: async ov => { const text = ov.querySelector('#smx').value.trim(); if (!text) throw new Error('Xabar matnini kiriting'); for (const t of targets) await save('smsLog', { to: t.fullname || t.name, phone: t.phone, text, date: new Date().toISOString(), status: 'Yuborildi' }); toast(`${targets.length} ta SMS navbatga qo'yildi`, 'ok'); } });
}
