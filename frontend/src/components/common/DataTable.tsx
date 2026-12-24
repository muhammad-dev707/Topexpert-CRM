// Jadval: saralash (sarlavhani bosib), sahifalash, «Jami: N». Eski table() bilan bir xil ko'rinish va xatti-harakat:
// sahifa va saralash jadval id'si bo'yicha eslab qolinadi (boshqa sahifaga o'tib qaytganda saqlanadi).
import { useState, type MouseEvent, type ReactNode } from 'react';

export interface Column<T> {
  label: string;
  render: (row: T, index: number) => ReactNode;
  sort?: (row: T) => string | number;
  num?: boolean;
}

interface TableState {
  page: number;
  sort: number | null;
  dir: 1 | -1;
}
const memory = new Map<string, TableState>();
export const resetTablePage = (id: string) => {
  const s = memory.get(id);
  if (s) s.page = 1;
};

// «Sana», «… sanasi», «Vaqt» ustunlari bir qatorda turadi
const NOWRAP = /^(sana|.*sanasi|yaratilgan vaqt|vaqt)$/i;

interface Props<T> {
  id: string;
  cols: Column<T>[];
  rows: T[];
  perPage?: number;
  empty?: string;
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  // jadval oxiridagi jami qatori (<tfoot> ichiga)
  foot?: ReactNode;
}

export function DataTable<T>({ id, cols, rows, perPage = 20, empty = "Ma'lumot topilmadi", rowKey, onRowClick, foot }: Props<T>) {
  const [, rerender] = useState(0);
  const st = memory.get(id) ?? { page: 1, sort: null, dir: 1 };
  memory.set(id, st);
  const update = (fn: (s: TableState) => void) => { fn(st); rerender(x => x + 1); };

  const list = rows.slice();
  if (st.sort != null) {
    const c = cols[st.sort];
    if (c?.sort) list.sort((a, b) => { const x = c.sort!(a), y = c.sort!(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; });
  }
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  if (st.page > pages) st.page = pages;
  const off = (st.page - 1) * perPage;
  const view = list.slice(off, off + perPage);

  const clickRow = (e: MouseEvent, row: T) => {
    if ((e.target as HTMLElement).closest('button,a,input,select')) return;
    onRowClick?.(row);
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-body">
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th
                  key={i}
                  onClick={c.sort ? () => update(s => { if (s.sort === i) s.dir = s.dir === 1 ? -1 : 1; else { s.sort = i; s.dir = 1; } }) : undefined}
                  className={`border-b border-line p-2.5 text-label font-semibold tracking-th whitespace-nowrap text-ink uppercase ${
                    c.num ? 'text-right' : 'text-left'
                  } ${c.sort ? 'cursor-pointer hover:text-primary' : 'cursor-default'}`}
                >
                  {c.label + (st.sort === i ? (st.dir > 0 ? ' ▲' : ' ▼') : '')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.length ? (
              view.map((r, i) => (
                <tr key={rowKey(r)} onClick={onRowClick ? e => clickRow(e, r) : undefined} className={`hover:bg-row-hover ${onRowClick ? 'cursor-pointer' : ''}`}>
                  {cols.map((c, ci) => (
                    <td
                      key={ci}
                      className={`border-b border-row-line p-2.5 align-middle ${c.num ? 'text-right whitespace-nowrap' : ''} ${NOWRAP.test(c.label) ? 'whitespace-nowrap' : ''}`}
                    >
                      {c.render(r, off + i + 1)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={cols.length} className="border-b border-row-line p-2.5 text-center text-bad">{empty}</td>
              </tr>
            )}
          </tbody>
          {foot && <tfoot>{foot}</tfoot>}
        </table>
      </div>
      <Pager total={list.length} page={st.page} pages={pages} onPage={p => update(s => { s.page = p; })} />
    </>
  );
}

function Pager({ total, page, pages, onPage }: { total: number; page: number; pages: number; onPage: (p: number) => void }) {
  const shown: number[] = [];
  for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - page) <= 2) shown.push(p);
  let last = 0;
  return (
    <div className="mt-3 flex items-center justify-end gap-1.5 text-body text-muted">
      <span>{`Jami: ${total}`}</span>
      {pages > 1 &&
        shown.map(p => {
          const gap = p - last > 1;
          last = p;
          return (
            <span key={p} className="contents">
              {gap && <span>…</span>}
              <button
                type="button"
                onClick={() => onPage(p)}
                className={`cursor-pointer rounded-badge border px-2.5 py-1 ${p === page ? 'border-primary bg-primary text-white' : 'border-line bg-white'}`}
              >
                {p}
              </button>
            </span>
          );
        })}
    </div>
  );
}
