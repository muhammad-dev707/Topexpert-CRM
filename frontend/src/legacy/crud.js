import { S, esc, ico, table, tableEvents, resetPage, editModal, confirmBox, archive, toast, exportCSV, optionsOf, fdate, by } from './core.js';

// Umumiy CRUD sahifa generatori
// cfg: {id,col,title,addLabel,cols,fields,filters,search,rowFilter,noAdd,noEdit,noDelete,rowActions(r),headExtra(),onRowClick(r),afterSave,transform,tabs}
export function crudPage(cfg) {
  return root => {
    const st = { q: '', f: {}, tab: cfg.tabs ? cfg.tabs[0].key : null };
    const cur = () => cfg.tabs ? cfg.tabs.find(t => t.key === st.tab) : cfg;
    const draw = () => {
      const c = cur(); const col = c.col || cfg.col; const fields = c.fields || cfg.fields; const cols = c.cols || cfg.cols;
      let rows = (S.data[col] || []).filter(c.rowFilter || cfg.rowFilter || (() => true));
      for (const fl of (cfg.filters || [])) { const v = st.f[fl.key]; if (v !== undefined && v !== '') rows = rows.filter(r => fl.test(r, v)); }
      if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => (cfg.search ? cfg.search(r) : JSON.stringify(r)).toLowerCase().includes(q)); }
      if (cfg.sortDefault) rows.sort(cfg.sortDefault);
      const allCols = [...cols];
      if (!(c.noEdit && c.noDelete) && !(cfg.noEdit && cfg.noDelete)) allCols.push({
        label: '', render: r => `<span style="white-space:nowrap">${(c.rowActions || cfg.rowActions)?.(r) || ''}${(c.noEdit ?? cfg.noEdit) ? '' : `<button class="btn sm" data-edit="${r.id}" title="Tahrirlash">${ico('edit')}</button>`} ${(c.noDelete ?? cfg.noDelete) ? '' : `<button class="btn sm" data-del="${r.id}" title="Arxivga">${ico('trash')}</button>`}</span>`,
        csv: () => '',
      });
      const tid = cfg.id + (cfg.tabs ? st.tab : '');
      root.innerHTML = `
        <div class="page-head"><h2>${c.title || cfg.title}</h2><div class="sp"></div>
          ${cfg.headExtra ? cfg.headExtra() : ''}
          <button class="btn" data-export>${ico('download')} Excelga eksport</button>
          ${(c.noAdd ?? cfg.noAdd) ? '' : `<button class="btn primary" data-add>${ico('plus')} ${c.addLabel || cfg.addLabel || "Qo'shish"}</button>`}</div>
        ${cfg.tabs ? `<div class="tabs">${cfg.tabs.map(t => `<div class="tab ${t.key === st.tab ? 'active' : ''}" data-tab="${t.key}">${t.label}</div>`).join('')}</div>` : ''}
        <div class="card">
          <div class="filters"><input data-q placeholder="Qidirish..." value="${esc(st.q)}">
            ${(cfg.filters || []).map(fl => `<select data-fl="${fl.key}"><option value="">${fl.label}</option>${optionsOf(fl).map(o => `<option value="${esc(o.value)}" ${String(st.f[fl.key]) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`).join('')}
            ${(cfg.filters || []).length || st.q ? `<button class="btn" data-clear>Tozalash</button>` : ''}</div>
          ${cfg.summary ? cfg.summary(rows) : ''}
          ${table({ id: tid, cols: allCols, rows, perPage: cfg.perPage || 20, onRow: !!cfg.onRowClick, empty: cfg.empty })}
        </div>`;
      const again = () => draw();
      tableEvents(root, again);
      root.querySelector('[data-q]').oninput = e => { st.q = e.target.value; resetPage(tid); const p = e.target.selectionStart; draw(); const i = root.querySelector('[data-q]'); i.focus(); i.setSelectionRange(p, p); };
      root.querySelectorAll('[data-fl]').forEach(s => s.onchange = () => { st.f[s.dataset.fl] = s.value; resetPage(tid); draw(); });
      root.querySelector('[data-clear]')?.addEventListener('click', () => { st.q = ''; st.f = {}; draw(); });
      root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { st.tab = t.dataset.tab; draw(); });
      root.querySelector('[data-export]').onclick = () => exportCSV(cfg.id, allCols.filter(x => x.label), rows);
      const open = rec => editModal({ col, title: rec.id ? (c.editTitle || cfg.editTitle || 'Tahrirlash') : (c.addLabel || cfg.addLabel || "Yangi qo'shish"), fields, rec: cfg.prefill ? cfg.prefill(rec) : rec, size: cfg.modalSize, transform: cfg.transform, extraBody: cfg.extraBody ? cfg.extraBody(rec) : '', after: async s => { await cfg.afterSave?.(s, rec); draw(); } });
      root.querySelector('[data-add]')?.addEventListener('click', () => open({ ...(c.defaults || cfg.defaults || {}) }));
      root.querySelectorAll('[data-edit]').forEach(b => b.onclick = e => { e.stopPropagation(); open(by(col, b.dataset.edit)); });
      root.querySelectorAll('[data-del]').forEach(b => b.onclick = e => { e.stopPropagation(); confirmBox("Yozuv arxivga o'tkaziladi. Davom etasizmi?", async () => { await archive(col, b.dataset.del); toast("Arxivga o'tkazildi"); draw(); }); });
      if (cfg.onRowClick) root.querySelectorAll('[data-rowid]').forEach(tr => tr.onclick = e => { if (e.target.closest('button,a,input,select')) return; cfg.onRowClick(by(col, tr.dataset.rowid)); });
      cfg.mount?.(root, draw, st);
    };
    draw();
  };
}
