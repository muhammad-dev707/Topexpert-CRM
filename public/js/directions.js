import { S, esc, ico, money, by, nameOf, table, tableEvents, modal, formHTML, readForm, confirmBox, save, archive, toast, groupStudents, groupSubjects, sum } from './core.js';
import { groupModal } from './groups.js';

// Yo'nalish qo'shish: foydalanuvchi belgilagan tartib — 1) nomi, 2) o'qish boshlanish va tugash sanasi, 3) to'lov summasi
const dirFields = () => [
  { key: 'name', label: "1. Yo'nalish nomi", required: true, placeholder: 'Masalan: Aniq fanlar', full: true },
  { key: 'startDate', label: "2. O'qish boshlanish sanasi", type: 'date', required: true },
  { key: 'endDate', label: "O'qish tugash sanasi", type: 'date', required: true },
  { key: 'price', label: "3. Yo'nalish to'lov summasi (so'm)", type: 'number', required: true, full: true },
];
const fd = d => d ? d.split('-').reverse().join('.') : '';

export function directionModal(rec = {}, after) {
  const fields = dirFields();
  modal({
    title: rec.id ? "Yo'nalishni tahrirlash" : "Yangi yo'nalish", size: 'lg',
    body: formHTML(fields, rec),
    onOk: async ov => {
      const d = readForm(ov, fields);
      if (!d.startDate || !d.endDate) throw new Error("O'qish boshlanish va tugash sanasini kiriting");
      if (d.endDate <= d.startDate) throw new Error("Tugash sanasi boshlanish sanasidan keyin bo'lishi kerak");
      if (!(Number(d.price) > 0)) throw new Error("To'lov summasini kiriting");
      await save('directions', { ...rec, ...d, price: Number(d.price), plan: rec.plan || [] });
      toast('Saqlandi', 'ok'); await after?.();
    },
  });
}

export function directions(root) {
  const draw = () => {
    const rows = S.data.directions.slice();
    const cols = [
      { label: 'T/r', render: (r, i) => i },
      { label: "Yo'nalish", sort: r => r.name, render: r => `<b>${esc(r.name)}</b>${r.description ? `<br><small class="muted">${esc(r.description)}</small>` : ''}` },
      { label: "O'qish muddati", render: r => r.startDate ? `${fd(r.startDate)} — ${fd(r.endDate)}` : '<span class="muted">—</span>', csv: r => r.startDate ? `${fd(r.startDate)} - ${fd(r.endDate)}` : '' },
      { label: "To'lov summasi", num: true, render: r => r.price ? money(r.price) : '—' },
      { label: "O'quv rejasi (fanlar)", render: r => (r.plan || []).map(p => `<span class="tagc" title="${esc(nameOf('teachers', p.teacherId, 'fullname'))}">${esc(nameOf('courses', p.courseId))}${p.split ? ' (A/B)' : ''} · ${p.hours}s</span>`).join('') || '<span class="muted">Fan biriktirilmagan</span>' },
      { label: 'Guruhlar', render: r => S.data.groups.filter(g => g.directionId === r.id).map(g => `<a class="tagc" href="#/groups/${g.id}">${esc(g.name)}</a>`).join('') || '<span class="muted">—</span>' },
      { label: "O'quvchilar", num: true, render: r => sum(S.data.groups.filter(g => g.directionId === r.id), g => groupStudents(g.id).length) },
      { label: '', render: r => `<span style="white-space:nowrap"><button class="btn sm" data-ed="${r.id}">${ico('edit')}</button> <button class="btn sm" data-del="${r.id}">${ico('trash')}</button></span>` },
    ];
    root.innerHTML = `<div class="page-head"><h2>Yo'nalishlar</h2><div class="sp"></div><button class="btn primary" data-add>${ico('plus')} Yangi yo'nalish</button></div>
      <div class="card">${table({ id: 'dirs', cols, rows, perPage: 25, empty: "Yo'nalish yo'q. «Yangi yo'nalish» tugmasini bosing: nomi, o'qish muddati va to'lov summasi kiritiladi." })}</div>`;
    tableEvents(root, draw);
    root.querySelector('[data-add]').onclick = () => directionModal({}, draw);
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => directionModal(by('directions', b.dataset.ed), draw));
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      if (S.data.groups.some(g => g.directionId === Number(b.dataset.del))) return toast("Bu yo'nalishda guruhlar bor, avval ularni arxivlang", 'err');
      confirmBox("Yo'nalish arxivga o'tkaziladi", async () => { await archive('directions', b.dataset.del); draw(); });
    });
  };
  draw();
}
