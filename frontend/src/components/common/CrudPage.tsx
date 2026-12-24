// Umumiy ro'yxat sahifasi (eski crud.js crudPage): sarlavha, eksport, qo'shish, tablar, qidiruv, filtrlar, jadval,
// har qatorda tahrirlash va arxivga o'tkazish. Sozlamalar, Moliya va boshqa bo'limlardagi oddiy ro'yxatlar shu bilan yoziladi.
import { useState, type ReactNode } from 'react';
import { archive, by, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { exportCsv } from '@/utils/format';
import { nodeText } from '@/utils/nodeText';
import { useRefresh } from '@/hooks/useRefresh';
import type { BaseRecord } from '@/utils/types';
import { Button } from './Button';
import { Card } from './Card';
import { DataTable, resetTablePage, type Column } from './DataTable';
import { editModal } from './form/EditModal';
import { controlClass, Filters } from './form/controls';
import { optionsOf, type FieldDef, type OptionInput } from './form/fields';
import { confirmDialog } from './Modal';
import { PageHead } from './PageHead';
import { Tabs } from './Tabs';

type Row = BaseRecord & Record<string, any>;

export interface CrudColumn<T = Row> {
  label: string;
  key?: string;
  render?: (row: T, index: number) => ReactNode;
  sort?: (row: T) => string | number;
  num?: boolean;
  csv?: (row: T, index: number) => unknown;
}

export interface CrudFilter<T = Row> {
  key: string;
  label: string;
  options?: OptionInput[];
  ref?: string;
  test: (row: T, value: string) => boolean;
}

interface CrudSection<T = Row> {
  col?: string;
  title?: string;
  addLabel?: string;
  editTitle?: string;
  cols?: CrudColumn<T>[];
  fields?: FieldDef[];
  rowFilter?: (row: T) => boolean;
  defaults?: Record<string, unknown>;
  noAdd?: boolean;
  noEdit?: boolean;
  noDelete?: boolean;
  rowActions?: (row: T, refresh: () => void) => ReactNode;
}

export interface CrudTab<T = Row> extends CrudSection<T> {
  key: string;
  label: string;
}

export interface CrudConfig<T = Row> extends CrudSection<T> {
  id: string;
  title: string;
  tabs?: CrudTab<T>[];
  filters?: CrudFilter<T>[];
  search?: (row: T) => string;
  sortDefault?: (a: T, b: T) => number;
  headExtra?: (refresh: () => void) => ReactNode;
  summary?: (rows: T[]) => ReactNode;
  onRowClick?: (row: T) => void;
  prefill?: (rec: Record<string, unknown>) => Record<string, unknown>;
  transform?: (d: Record<string, unknown>, rec: Record<string, unknown>) => Record<string, unknown> | void;
  afterSave?: (saved: BaseRecord, rec: Record<string, unknown>) => unknown;
  extraBody?: (rec: Record<string, unknown>) => ReactNode;
  modalSize?: 'sm' | 'md' | 'lg';
  perPage?: number;
  empty?: string;
}

const cellOf = <T extends Row>(c: CrudColumn<T>) => (r: T, i: number): ReactNode => (c.render ? c.render(r, i) : String(r[c.key || ''] ?? ''));

export function CrudPage<T extends Row = Row>({ cfg }: { cfg: CrudConfig<T> }) {
  const refresh = useRefresh();
  const [q, setQ] = useState('');
  const [f, setF] = useState<Record<string, string>>({});
  const [tab, setTab] = useState(cfg.tabs ? cfg.tabs[0].key : '');

  const c: CrudSection<T> = cfg.tabs ? cfg.tabs.find(t => t.key === tab)! : cfg;
  const pick = <K extends keyof CrudSection<T>>(k: K) => (c[k] ?? cfg[k]) as CrudSection<T>[K];
  const col = pick('col')!;
  const fields = pick('fields') || [];
  const tid = cfg.id + (cfg.tabs ? tab : '');

  let rows = ((store.data[col] || []) as T[]).filter(c.rowFilter || cfg.rowFilter || (() => true));
  for (const fl of cfg.filters || []) { const v = f[fl.key]; if (v !== undefined && v !== '') rows = rows.filter(r => fl.test(r, v)); }
  if (q) { const s = q.toLowerCase(); rows = rows.filter(r => (cfg.search ? cfg.search(r) : JSON.stringify(r)).toLowerCase().includes(s)); }
  if (cfg.sortDefault) rows.sort(cfg.sortDefault);

  const addLabel = pick('addLabel') || "Qo'shish";
  const open = (rec: Record<string, unknown>) =>
    editModal({
      col,
      title: rec.id ? pick('editTitle') || 'Tahrirlash' : pick('addLabel') || "Yangi qo'shish",
      fields,
      rec: cfg.prefill ? cfg.prefill(rec) : rec,
      size: cfg.modalSize,
      transform: cfg.transform,
      extraBody: cfg.extraBody?.(rec),
      after: async s => { await cfg.afterSave?.(s, rec); refresh(); },
    });
  const remove = (r: T) =>
    confirmDialog("Yozuv arxivga o'tkaziladi. Davom etasizmi?", async () => {
      await archive(col, r.id);
      toast("Arxivga o'tkazildi");
      refresh();
    });

  const noEdit = c.noEdit ?? cfg.noEdit, noDelete = c.noDelete ?? cfg.noDelete;
  const rowActions = c.rowActions || cfg.rowActions;
  const cols: Column<T>[] = (pick('cols') || []).map(x => ({ label: x.label, sort: x.sort, num: x.num, render: cellOf(x) }));
  if (!(noEdit && noDelete)) {
    cols.push({
      label: '',
      render: r => (
        <span className="whitespace-nowrap">
          {rowActions?.(r, refresh)}
          {!noEdit && <Button size="sm" icon="edit" title="Tahrirlash" onClick={e => { e.stopPropagation(); open(by(col, r.id) as Record<string, unknown>); }} />}{' '}
          {!noDelete && <Button size="sm" icon="trash" title="Arxivga" onClick={e => { e.stopPropagation(); remove(r); }} />}
        </span>
      ),
    });
  }

  const doExport = () => {
    const ex = (pick('cols') || []).filter(x => x.label);
    exportCsv(cfg.id, ex.map(x => ({ label: x.label, csv: (r: T, i: number) => (x.csv ? x.csv(r, i) : nodeText(cellOf(x)(r, i))) })), rows);
  };

  return (
    <>
      <PageHead title={c.title || cfg.title}>
        {cfg.headExtra?.(refresh)}
        <Button icon="download" onClick={doExport}>Excelga eksport</Button>
        {!(c.noAdd ?? cfg.noAdd) && <Button variant="primary" icon="plus" onClick={() => open({ ...(c.defaults || cfg.defaults || {}) })}>{addLabel}</Button>}
      </PageHead>
      {cfg.tabs && <Tabs items={cfg.tabs.map(t => ({ key: t.key, label: t.label }))} value={tab} onChange={setTab} />}
      <Card>
        <Filters>
          <input className={`${controlClass} min-w-filter`} placeholder="Qidirish..." value={q} onChange={e => { setQ(e.target.value); resetTablePage(tid); }} />
          {(cfg.filters || []).map(fl => (
            <select key={fl.key} className={`${controlClass} min-w-filter`} value={f[fl.key] ?? ''} onChange={e => { setF({ ...f, [fl.key]: e.target.value }); resetTablePage(tid); }}>
              <option value="">{fl.label}</option>
              {optionsOf({ key: fl.key, label: fl.label, options: fl.options, ref: fl.ref }).map(o => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
            </select>
          ))}
          {((cfg.filters || []).length > 0 || q) && <Button onClick={() => { setQ(''); setF({}); }}>Tozalash</Button>}
        </Filters>
        {cfg.summary?.(rows)}
        <DataTable id={tid} cols={cols} rows={rows} perPage={cfg.perPage || 20} empty={cfg.empty} rowKey={r => r.id} onRowClick={cfg.onRowClick} />
      </Card>
    </>
  );
}
