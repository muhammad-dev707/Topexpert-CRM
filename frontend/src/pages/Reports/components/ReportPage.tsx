// Umumiy hisobot sahifasi (eski report()): sarlavha, sana oralig'i, eksport, ko'rsatkichlar, grafik va jadval.
// build(davr) har chizishda qayta hisoblanadi: {top?, chart?, cols, rows, perPage?, empty?}
import { useState, type ReactNode } from 'react';
import { todayISO } from '@/utils/formatters';
import { exportCsv } from '@/utils/format';
import { nodeText } from '@/utils/nodeText';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage } from '@/components/common/DataTable';
import { TextInput } from '@/components/common/form/controls';
import { PageHead } from '@/components/common/PageHead';

export type Row = Record<string, any>;

export interface ReportCol<T = Row> {
  label: string;
  key?: string;
  num?: boolean;
  sort?: (row: T) => string | number;
  render?: (row: T, index: number) => ReactNode;
  // eksport matni; berilmasa — katak matni
  csv?: (row: T, index: number) => unknown;
}

export interface Period {
  from: string;
  to: string;
}

export interface ReportResult<T = Row> {
  top?: ReactNode;
  chart?: ReactNode;
  cols: ReportCol<T>[];
  rows: T[];
  perPage?: number;
  empty?: string;
}

const cell = <T extends Row>(c: ReportCol<T>, r: T, i: number): ReactNode => (c.render ? c.render(r, i) : String(r[c.key || ''] ?? ''));

export function ReportPage<T extends Row>({ id, title, range = false, build }: { id: string; title: string; range?: boolean; build: (p: Period) => ReportResult<T> }) {
  const [p, setP] = useState<Period>(() => ({ from: todayISO().slice(0, 8) + '01', to: todayISO() }));
  const r = build(p);
  const setDate = (k: keyof Period, v: string) => { setP({ ...p, [k]: v }); resetTablePage(id); };
  const doExport = () =>
    exportCsv(id, r.cols.filter(c => c.label).map(c => ({ label: c.label, csv: (row: T, i: number) => (c.csv ? c.csv(row, i) : nodeText(cell(c, row, i))) })), r.rows);
  return (
    <>
      <PageHead title={title}>
        {range && (
          <>
            <TextInput type="date" value={p.from} onChange={e => setDate('from', e.target.value)} />
            <TextInput type="date" value={p.to} onChange={e => setDate('to', e.target.value)} />
          </>
        )}
        <Button icon="download" onClick={doExport}>Eksport</Button>
      </PageHead>
      {r.top}
      {r.chart && <Card className="mb-3.5">{r.chart}</Card>}
      <Card>
        <DataTable
          id={id}
          cols={r.cols.map(c => ({ label: c.label, num: c.num, sort: c.sort, render: (row: T, i: number) => cell(c, row, i) }))}
          rows={r.rows}
          perPage={r.perPage || 20}
          empty={r.empty}
          rowKey={row => r.rows.indexOf(row)}
        />
      </Card>
    </>
  );
}
