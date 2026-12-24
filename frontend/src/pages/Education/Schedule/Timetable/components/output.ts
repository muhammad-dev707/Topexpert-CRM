// Excel'ga eksport va chop etish (joriy ko'rinish, filtrlar bilan)
import { toast } from '@/components/common/toast';
import { getRoot } from '../actions';
import { DF, params, st, wd } from '../model';
import { printBox } from './dialogs';

export async function exportXlsx() {
  const qs = new URLSearchParams({ format: 'xlsx', ...params() }); for (const [k, v] of [...qs]) if (v === '') qs.delete(k);
  try {
    const r = await fetch('/api/schedule/export?' + qs, { credentials: 'same-origin' });
    if (!r.ok) { const j = await r.json().catch(() => ({})); return toast(j.error || 'Eksportda xato', 'err'); }
    const blob = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (r.headers.get('content-disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'dars-jadvali.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Excel: ${r.headers.get('x-rows')} ta dars`);
  } catch (e) { toast((e as Error).message, 'err'); }
}

export async function printDlg() {
  const a = await printBox();
  if (!a.v) return;
  const root = getRoot()!;
  const grid = root.querySelector<HTMLElement>('[data-print-grid]'); if (!grid) return toast("Chop etiladigan jadval yo'q", 'err');
  const pageW = a.v === 'A4' ? 1050 : 1500; const w = grid.scrollWidth; const z = Math.min(1, pageW / w);
  const title = st.view === 'day' ? `${DF[wd(st.date)]}, ${st.date}` : st.view === 'odd' ? 'Toq kunlar (Du, Chor, Ju)' : st.view === 'even' ? 'Juft kunlar (Se, Pay, Sha)' : 'Haftalik: ' + (root.querySelector('[data-wid] option:checked')?.textContent || '');
  // chop etish qutisi: ekranda ko'rinmaydi, chop etishda faqat u chiqadi
  const box = document.createElement('div'); box.id = 'tt-print'; box.className = 'hidden print:block print:text-black';
  const h = document.createElement('h2'); h.className = 'mx-0 mt-0 mb-0.5 text-heading'; h.textContent = 'TOPEX TECHNIKUM — Dars jadvali';
  const p = document.createElement('p'); p.className = 'mx-0 mt-0 mb-1.5 text-tiny'; p.textContent = `${title} · ${root.querySelector('[data-subt]')?.textContent || ''}`;
  const wrap = document.createElement('div'); wrap.style.zoom = String(z); wrap.appendChild(grid.cloneNode(true));
  box.append(h, p, wrap);
  const style = document.createElement('style'); style.textContent = `@page{size:${a.v} landscape;margin:8mm}`;
  const hid = [...document.body.children].filter(el => !el.classList.contains('print:hidden'));
  document.head.appendChild(style); hid.forEach(el => el.classList.add('print:hidden')); document.body.appendChild(box);
  const done = () => { box.remove(); style.remove(); hid.forEach(el => el.classList.remove('print:hidden')); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); setTimeout(() => window.print(), 50);
}
