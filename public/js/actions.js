import { op, balanceSubgroups, studyMonths, MONTHS, S, esc, modal, formHTML, readForm, save, archive, toast, by, nameOf, todayISO, som, money, groupStudents, studentGroups, optionsOf, confirmBox, ico } from './core.js';

// To'lov qabul qilish
export function payModal({ studentId, groupId, after } = {}) {
  const fields = [
    { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups' },
    { key: 'amount', label: 'Summa', type: 'number', required: true },
    { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes', required: true },
    { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
    { key: 'forMonth', label: "Qaysi oy uchun (summa avval shu oyga yoziladi)", type: 'select', options: [] },
    { key: 'comment', label: 'Izoh', type: 'textarea' },
  ];
  modal({ title: "To'lov qilish", body: formHTML(fields, { studentId, groupId, date: todayISO(), methodId: S.data.paymentTypes[0]?.id }),
    onMount: ov => {
      const ss = ov.querySelector('[name=studentId]'), gg = ov.querySelector('[name=groupId]');
      const fill = () => { const sid = Number(ss.value); const gs = sid ? studentGroups(sid).map(e => e.group) : S.data.groups; const cur = gg.value; gg.innerHTML = '<option value="">Tanlang...</option>' + gs.map(g => `<option value="${g.id}" ${String(g.id) === String(cur || groupId) ? 'selected' : ''}>${esc(g.name)}</option>`).join(''); };
      ss.onchange = () => { fill(); fillM(); };
      // «Qaysi oy uchun»: guruhning o'qish oylari; odatda — to'lov sanasining oyi (kunidan qat'i nazar)
      const ms = ov.querySelector('[name=forMonth]'), dt = ov.querySelector('[name=date]'); let touched = false;
      const fillM = () => { const g = by('groups', Number(gg.value)) || studentGroups(Number(ss.value))[0]?.group; const list = g ? studyMonths(g) : []; const want = touched ? ms.value : String(dt.value || todayISO()).slice(0, 7);
        const opts = list.length ? list : [want]; ms.innerHTML = opts.map(m => `<option value="${m}" ${m === want ? 'selected' : ''}>${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</option>`).join(''); if (!opts.includes(want)) ms.value = want < opts[0] ? opts[0] : opts[opts.length - 1]; };
      gg.addEventListener('change', fillM); dt.addEventListener('change', () => { if (!touched) fillM(); }); ms.addEventListener('change', () => (touched = true)); fillM();
      const sid = Number(ss.value); if (sid) { const b = by('students', sid).balance; if (b < 0) ov.querySelector('[name=amount]').value = -b; }
    },
    onOk: async ov => {
      const d = readForm(ov, fields); if (d.amount <= 0) throw new Error("Summa 0 dan katta bo'lishi kerak");
      await op('pay', d); // to'lov va balans serverda bitta tranzaksiyada
      toast("To'lov qabul qilindi", 'ok'); await after?.();
    } });
}
export async function revertPayment(p) {
  await op('revertPayment', { id: p.id });
}

// Chegirma
export function discountModal({ studentId, groupId, after } = {}) {
  const fields = [
    { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups', required: true },
    { key: 'categoryId', label: 'Chegirma turi', type: 'select', ref: 'discountCategories' },
    { key: 'amount', label: 'Miqdori', type: 'number', required: true },
    { key: 'from', label: 'Boshlanish sanasi', type: 'date', default: todayISO() },
    { key: 'to', label: 'Tugash sanasi', type: 'date' },
    { key: 'note', label: 'Izoh', type: 'textarea' },
  ];
  modal({ title: 'Chegirma qilish', body: formHTML(fields, { studentId, groupId }),
    onMount: ov => { ov.querySelector('[name=categoryId]').onchange = e => { const c = by('discountCategories', e.target.value); if (c) ov.querySelector('[name=amount]').value = c.amount; }; },
    onOk: async ov => { const d = readForm(ov, fields); await op('discount', d); toast('Chegirma berildi', 'ok'); await after?.(); } });
}

// Talabani guruhga qo'shish
export function addToGroupModal({ studentId, groupId, after, status = 'Aktiv' } = {}) {
  // Bir vaqtda bir nechta talaba: qidiruvli ro'yxatdan belgilanadi
  const fields = [
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups', required: true },
    { key: 'status', label: 'Holati', type: 'select', options: [{ value: 'Aktiv', label: "O'qimoqda" }, { value: 'Sinov', label: 'Sinov darsida' }], default: 'Aktiv' },
    { key: 'joinedAt', label: "Guruhga qo'shilgan sana", type: 'date', default: todayISO() },
    { key: 'startDate', label: 'Boshlanish sanasi', type: 'date', default: todayISO() },
  ];
  const picked = new Set(studentId ? [Number(studentId)] : []);
  const inGroup = gid => new Set(S.data.enrollments.filter(e => e.groupId === gid).map(e => e.studentId));
  const picker = `<div class="fld full"><label>Talabalar * <span class="muted" data-cnt></span></label>
    <div class="pick"><div class="pick-head"><input data-pq placeholder="Ism yoki telefon bo'yicha qidirish..." autocomplete="off"><label class="pick-all"><input type="checkbox" data-pall> Ko'ringanlarni belgilash</label></div><div class="pick-list" data-plist></div></div></div>`;
  modal({ title: "Guruhga qo'shish", body: picker + formHTML(fields, { groupId, status, joinedAt: todayISO(), startDate: todayISO() }),
    onMount: ov => {
      const q = ov.querySelector('[data-pq]'), list = ov.querySelector('[data-plist]'), all = ov.querySelector('[data-pall]'), cnt = ov.querySelector('[data-cnt]'), gsel = ov.querySelector('[name=groupId]');
      const draw = () => {
        const busy = inGroup(Number(gsel.value)); busy.forEach(id => picked.delete(id));
        const t = q.value.trim().toLowerCase();
        const rows = S.data.students.filter(x => !t || String(x.fullname || '').toLowerCase().includes(t) || String(x.phone || '').replace(/\D/g, '').includes(t.replace(/\D/g, '') || '\u0000'))
          .sort((a, b) => (picked.has(b.id) - picked.has(a.id)) || String(a.fullname).localeCompare(String(b.fullname)));
        list.innerHTML = rows.slice(0, 300).map(x => { const b = busy.has(x.id); return `<label class="pick-row${b ? ' off' : ''}"><input type="checkbox" value="${x.id}" ${picked.has(x.id) ? 'checked' : ''} ${b ? 'disabled' : ''}><span>${esc(x.fullname)}</span><small class="muted">${b ? 'guruhda bor' : esc(x.phone || '')}</small></label>`; }).join('') || '<div class="muted" style="padding:10px">Topilmadi</div>';
        const free = [...list.querySelectorAll('input:not(:disabled)')];
        all.checked = free.length > 0 && free.every(i => i.checked);
        cnt.textContent = picked.size ? `— tanlandi: ${picked.size}` : '';
      };
      list.addEventListener('change', e => { const i = e.target; if (i.type !== 'checkbox') return; i.checked ? picked.add(Number(i.value)) : picked.delete(Number(i.value)); draw(); });
      all.addEventListener('change', () => { list.querySelectorAll('input:not(:disabled)').forEach(i => all.checked ? picked.add(Number(i.value)) : picked.delete(Number(i.value))); draw(); });
      q.addEventListener('input', draw); gsel.addEventListener('change', draw); draw(); q.focus();
    },
    onOk: async ov => {
      const d = readForm(ov, fields);
      const ids = [...picked].filter(id => !inGroup(d.groupId).has(id));
      if (!ids.length) throw new Error('Kamida bitta talabani belgilang');
      const g = by('groups', d.groupId); const room = by('rooms', g.roomId);
      if (room && groupStudents(g.id).length + ids.length > room.capacity) throw new Error(`Xona sig'imi (${room.capacity}) yetmaydi: bo'sh joy ${Math.max(0, room.capacity - groupStudents(g.id).length)} ta`);
      const enroll = async (sid, c) => {
        // shartnoma bo'lsa — oylik to'lov = yillik shartnoma summasi (chegirma bilan) / 10
        const body = { ...d, studentId: sid };
        await op('enroll', c ? { ...body, yearly: c.amount, monthlyPrice: Math.round(Number(c.amount || 0) / 10) } : body); // yozilish + oylik narx yechilishi serverda
      };
      // «O'qimoqda» — har bir talabaga shartnoma: oynalar ketma-ket ochiladi
      if (d.status === 'Aktiv') {
        const { contractModal } = await import('./contracts.js');
        const next = i => contractModal({ studentId: ids[i], groupId: d.groupId, title: ids.length > 1 ? `O'qishga qabul — shartnoma (${i + 1}/${ids.length})` : undefined,
          onSave: async c => { await enroll(ids[i], c); await balanceSubgroups(g.id); toast(`${nameOf('students', ids[i], 'fullname')} guruhga qo'shildi`, 'ok'); },
          after: async () => { if (i + 1 < ids.length) next(i + 1); else await after?.(); } });
        next(0); return;
      }
      // «Sinov darsida» — shartnomasiz, hammasi birdaniga
      let ok = 0; const errs = [];
      for (const sid of ids) { try { await enroll(sid); ok++; } catch (e) { errs.push(`${nameOf('students', sid, 'fullname')}: ${e.message}`); } }
      if (ok) { await balanceSubgroups(g.id); toast(`${ok} ta talaba guruhga qo'shildi`, 'ok'); }
      if (errs.length) toast(errs.join('; '), 'err');
      await after?.();
    } });
}

// Guruhdan chiqarish
export function removeFromGroup(enr, after) {
  const fields = [{ key: 'reason', label: 'Sabab', type: 'select', options: S.data.reasons.filter(r => r.kind === 'removal').map(r => r.name) }, { key: 'note', label: 'Izoh', type: 'textarea' }];
  modal({ title: 'Guruhdan chiqarish', size: 'sm', okText: 'Chiqarish', body: `<p class="muted">${esc(nameOf('students', enr.studentId, 'fullname'))} — ${esc(nameOf('groups', enr.groupId))}</p>` + formHTML(fields),
    onOk: async ov => { const d = readForm(ov, fields); await save('removals', { ...d, studentId: enr.studentId, groupId: enr.groupId, status: enr.status, by: S.user.fullname, date: todayISO() }); await archive('enrollments', enr.id); toast('Guruhdan chiqarildi'); await after?.(); } });
}

// Tanga / kristal
export function coinsModal(studentId, after) {
  const fields = [
    { key: 'reasonId', label: 'Sabab', type: 'select', ref: 'coinReasons' },
    { key: 'coins', label: 'Tanga (manfiy bo\'lishi mumkin)', type: 'number', default: 0 },
    { key: 'crystals', label: 'Kristall', type: 'number', default: 0 },
    { key: 'note', label: 'Izoh', type: 'textarea' },
  ];
  modal({ title: 'Tanga / Kristall', size: 'sm', body: formHTML(fields, { coins: 0, crystals: 0 }),
    onMount: ov => { ov.querySelector('[name=reasonId]').onchange = e => { const r = by('coinReasons', e.target.value); if (r) { ov.querySelector('[name=coins]').value = r.coins; ov.querySelector('[name=crystals]').value = r.crystals; } }; },
    onOk: async ov => { const d = readForm(ov, fields); await op('coins', { ...d, studentId }); toast('Saqlandi', 'ok'); await after?.(); } });
}

export const statusBadge = s => `<span class="badge ${s === 'Aktiv' ? 'pri' : s === 'Sinov' ? 'info' : s === 'Muzlatilgan' ? 'warn' : ''}">${esc(s)}</span>`;
export const balHTML = b => `<span class="${b < 0 ? 'neg' : 'pos'}">${money(b)}</span>`;
