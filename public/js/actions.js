import { op, balanceSubgroups, S, esc, modal, formHTML, readForm, save, archive, toast, by, nameOf, todayISO, som, money, groupStudents, studentGroups, optionsOf, confirmBox, ico } from './core.js';

// To'lov qabul qilish
export function payModal({ studentId, groupId, after } = {}) {
  const fields = [
    { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups' },
    { key: 'amount', label: 'Summa', type: 'number', required: true },
    { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes', required: true },
    { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
    { key: 'comment', label: 'Izoh', type: 'textarea' },
  ];
  modal({ title: "To'lov qilish", body: formHTML(fields, { studentId, groupId, date: todayISO(), methodId: S.data.paymentTypes[0]?.id }),
    onMount: ov => {
      const ss = ov.querySelector('[name=studentId]'), gg = ov.querySelector('[name=groupId]');
      const fill = () => { const sid = Number(ss.value); const gs = sid ? studentGroups(sid).map(e => e.group) : S.data.groups; const cur = gg.value; gg.innerHTML = '<option value="">Tanlang...</option>' + gs.map(g => `<option value="${g.id}" ${String(g.id) === String(cur || groupId) ? 'selected' : ''}>${esc(g.name)}</option>`).join(''); };
      ss.onchange = fill; fill();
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
  const fields = [
    { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups', required: true },
    { key: 'status', label: 'Holati', type: 'select', options: [{ value: 'Aktiv', label: "O'qimoqda" }, { value: 'Sinov', label: 'Sinov darsida' }], default: 'Aktiv' },
    { key: 'joinedAt', label: "Guruhga qo'shilgan sana", type: 'date', default: todayISO() },
    { key: 'startDate', label: 'Boshlanish sanasi', type: 'date', default: todayISO() },
  ];
  modal({ title: "Guruhga qo'shish", body: formHTML(fields, { studentId, groupId, status, joinedAt: todayISO(), startDate: todayISO() }),
    onOk: async ov => {
      const d = readForm(ov, fields);
      // tez tekshiruv (server baribir qayta tekshiradi)
      if (S.data.enrollments.some(e => e.studentId === d.studentId && e.groupId === d.groupId)) throw new Error('Talaba bu guruhda allaqachon bor');
      const g = by('groups', d.groupId); const room = by('rooms', g.roomId);
      if (room && groupStudents(g.id).length >= room.capacity) throw new Error(`Xona sig'imi (${room.capacity}) to'ldi`);
      const enroll = async (c) => {
        // shartnoma bo'lsa — oylik to'lov = yillik shartnoma summasi (chegirma bilan) / 10
        await op('enroll', c ? { ...d, yearly: c.amount, monthlyPrice: Math.round(Number(c.amount || 0) / 10) } : d); // yozilish + oylik narx yechilishi serverda
        await balanceSubgroups(g.id);
        toast("Guruhga qo'shildi", 'ok');
      };
      // «O'qimoqda» — avval shartnoma; «Sinov darsida» — shartnomasiz
      if (d.status === 'Aktiv') { const { contractModal } = await import('./contracts.js'); contractModal({ studentId: d.studentId, groupId: d.groupId, onSave: enroll, after }); return; }
      await enroll(); await after?.();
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
