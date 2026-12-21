import { S, esc, ico, money, by, nameOf, table, tableEvents, modal, formHTML, readForm, confirmBox, save, archive, toast, groupStudents, groupSubjects, sum, api, load, fdate } from './core.js';
import { groupModal, syncSubjectPeriod } from './groups.js';

// Yo'nalish qo'shish: foydalanuvchi belgilagan tartib — 1) nomi, 2) o'qish boshlanish va tugash sanasi, 3) to'lov summasi
const dirFields = () => [
  { key: 'name', label: "1. Yo'nalish nomi", required: true, placeholder: 'Masalan: Aniq fanlar', full: true },
  { key: 'startDate', label: "2. O'qish boshlanish sanasi", type: 'date', required: true },
  { key: 'endDate', label: "O'qish tugash sanasi", type: 'date', required: true },
  { key: 'price', label: "3. Yillik to'lov summasi (so'm) — 10 oyga bo'linadi: oylik = yillik / 10", type: 'number', required: true, full: true },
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
      const saved = await save('directions', { ...rec, ...d, price: Number(d.price), plan: rec.plan || [] });
      // sanalar o'zgarsa — yo'nalishdagi guruhlar (sanasi bo'sh yoki eski yo'nalish sanasi bilan bir xil) va ularning fanlari yangilanadi
      let n = 0;
      if (rec.id && (rec.startDate !== d.startDate || rec.endDate !== d.endDate)) {
        for (const g of S.data.groups.filter(g => g.directionId === saved.id)) {
          const follows = (!g.startDate || g.startDate === rec.startDate) && (!g.endDate || g.endDate === rec.endDate);
          if (!follows) continue;
          const ng = await save('groups', { ...g, startDate: d.startDate, endDate: d.endDate }); await syncSubjectPeriod(ng); n++;
        }
      }
      toast(n ? `Saqlandi. ${n} ta guruh va ularning fanlari sanasi yangilandi` : 'Saqlandi', 'ok'); await after?.();
    },
  });
}

export function directions(root) {
  let view = 'active'; // 'active' | 'archive'
  let arch = { directions: [], groups: [] };
  const loadArch = async () => {
    const [ds, gs] = await Promise.all([api('/api/directions?archived=1'), api('/api/groups?archived=1')]);
    arch = { directions: ds.sort((a, b) => String(b._archivedAt).localeCompare(String(a._archivedAt))), groups: gs };
  };
  const draw = () => {
    const isArch = view === 'archive';
    const rows = isArch ? arch.directions : S.data.directions.slice();
    const groupsOf = r => isArch ? arch.groups.filter(g => g.directionId === r.id && g.archivedByDirection === r.id) : S.data.groups.filter(g => g.directionId === r.id);
    const cols = [
      { label: 'T/r', render: (r, i) => i },
      { label: "Yo'nalish", sort: r => r.name, render: r => `<b>${esc(r.name)}</b>${r.description ? `<br><small class="muted">${esc(r.description)}</small>` : ''}` },
      { label: "O'qish muddati", render: r => r.startDate ? `${fd(r.startDate)} — ${fd(r.endDate)}` : '<span class="muted">—</span>', csv: r => r.startDate ? `${fd(r.startDate)} - ${fd(r.endDate)}` : '' },
      { label: "Yillik to'lov", num: true, render: r => r.price ? `${money(r.price)}<br><small class="muted">oyiga ${money(Math.round(r.price / 10))}</small>` : '—' },
      ...(isArch ? [] : [{ label: "O'quv rejasi (fanlar)", render: r => (r.plan || []).map(p => `<span class="tagc" title="${esc(nameOf('teachers', p.teacherId, 'fullname'))}">${esc(nameOf('courses', p.courseId))}${p.split ? ' (A/B)' : ''} · ${p.hours}s</span>`).join('') || '<span class="muted">Fan biriktirilmagan</span>' }]),
      { label: 'Guruhlar', render: r => groupsOf(r).map(g => isArch ? `<span class="tagc">${esc(g.name)}</span>` : `<a class="tagc" href="#/groups/${g.id}">${esc(g.name)}</a>`).join('') || '<span class="muted">—</span>' },
      isArch ? { label: 'Arxivlangan sana', render: r => fdate(r._archivedAt) } : { label: "O'quvchilar", num: true, render: r => sum(groupsOf(r), g => groupStudents(g.id).length) },
      { label: '', render: r => isArch
        ? `<button class="btn sm ok" data-rest="${r.id}">Tiklash</button>`
        : `<span style="white-space:nowrap"><button class="btn sm" data-ed="${r.id}">${ico('edit')}</button> <button class="btn sm" data-del="${r.id}" title="Arxivga">${ico('trash')}</button></span>` },
    ];
    root.innerHTML = `<div class="page-head"><h2>Yo'nalishlar</h2><div class="sp"></div>${isArch ? '' : `<button class="btn primary" data-add>${ico('plus')} Yangi yo'nalish</button>`}</div>
      <div class="tabs"><div class="tab ${isArch ? '' : 'active'}" data-view="active">Faol yo'nalishlar (${S.data.directions.length})</div><div class="tab ${isArch ? 'active' : ''}" data-view="archive">Arxiv</div></div>
      <div class="card">${isArch ? `<p class="muted" style="margin-top:0">Arxivdagi yo'nalishlar. «Tiklash» bosilsa, yo'nalish bilan birga arxivga tushgan guruhlari ham qaytadi.</p>` : ''}${table({ id: isArch ? 'dirsArch' : 'dirs', cols, rows, perPage: 25, empty: isArch ? "Arxiv bo'sh" : "Yo'nalish yo'q. «Yangi yo'nalish» tugmasini bosing: nomi, o'qish muddati va to'lov summasi kiritiladi." })}</div>`;
    tableEvents(root, draw);
    root.querySelectorAll('[data-view]').forEach(t => t.onclick = async () => { view = t.dataset.view; if (view === 'archive') await loadArch(); draw(); });
    root.querySelector('[data-add]')?.addEventListener('click', () => directionModal({}, draw));
    root.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => directionModal(by('directions', b.dataset.ed), draw));
    // Arxivga: yo'nalish va uning barcha guruhlari birga arxivlanadi
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      const dir = by('directions', b.dataset.del); const gs = S.data.groups.filter(g => g.directionId === dir.id);
      confirmBox(`<b>${esc(dir.name)}</b> yo'nalishi arxivga o'tkaziladi.${gs.length ? `<br><br>Unga tegishli <b>${gs.length} ta guruh</b> ham arxivga tushadi: ${gs.map(g => esc(g.name)).join(', ')}` : ''}`, async () => {
        for (const g of gs) { await save('groups', { ...g, archivedByDirection: dir.id }); await archive('groups', g.id); }
        await archive('directions', dir.id);
        toast(`Yo'nalish arxivlandi${gs.length ? `, ${gs.length} ta guruh ham` : ''}`, 'ok'); draw();
      }, 'Arxivga');
    });
    // Tiklash: yo'nalish va u bilan arxivlangan guruhlar
    root.querySelectorAll('[data-rest]').forEach(b => b.onclick = async () => {
      const id = Number(b.dataset.rest); const gs = arch.groups.filter(g => g.archivedByDirection === id);
      await api(`/api/directions/${id}/restore`, 'POST');
      for (const g of gs) { await api(`/api/groups/${g.id}/restore`, 'POST'); await api(`/api/groups/${g.id}`, 'PUT', { archivedByDirection: null }); }
      await load(); await loadArch();
      toast(`Yo'nalish tiklandi${gs.length ? `, ${gs.length} ta guruh ham` : ''}`, 'ok'); draw();
    });
  };
  draw();
}
