// Kontrakt dashboard — Excel'dagi «Dashboard» varag'i kabi: guruhlar bo'yicha kontrakt, tushum, qoldiq va bugungi qarz
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { money } from '@/utils/formatters';
import { store } from '@/services/store';
import { exportCsv } from '@/utils/format';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHead } from '@/components/common/PageHead';
import { kpiBox, KpiGrid, KpiIcon, kpiTop, kpiVal } from '../components/Kpi';
import { ContractTable } from './components/ContractTable';
import { PayBar } from './components/PayBar';
import { contractRows, filterRows, groupRows, pct, totals, type ContractFilter, type ContractRow } from './contracts.logic';

function Kpi({ label, value, icon, color, extra }: { label: string; value: ReactNode; icon: string; color: string; extra?: ReactNode }) {
  return (
    <div className={kpiBox}>
      <div className={kpiTop}><KpiIcon name={icon} color={color} />{label}</div>
      <div className={`${kpiVal} text-kpi`}>{value}</div>
      {extra}
    </div>
  );
}

const csvCols = [
  { label: 'Guruh', csv: (r: ContractRow) => r.gname }, { label: 'FISH', csv: (r: ContractRow) => r.s.fullname }, { label: "Yo'nalish", csv: (r: ContractRow) => r.dir },
  { label: 'Kurs', csv: (r: ContractRow) => r.kurs }, { label: 'Telefon', csv: (r: ContractRow) => r.s.phone || '' }, { label: 'Kontrakt', csv: (r: ContractRow) => r.contract },
  { label: 'Tushum', csv: (r: ContractRow) => r.t }, { label: 'Qoldiq', csv: (r: ContractRow) => r.rest }, { label: 'Bugungi qarz', csv: (r: ContractRow) => r.debt },
];

export function ContractsDashboard() {
  // qidiruv maydoni darhol yangilanadi, jadval esa yozish to'xtagach (250 ms) qayta hisoblanadi
  const [input, setInput] = useState('');
  const [st, setSt] = useState<ContractFilter>({ q: '', dir: '', kurs: '', debt: false });
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const all = contractRows();
  const rows = filterRows(all, st);
  const T = totals(rows);
  const { groups, keys } = groupRows(rows);
  const dirs = [...new Set(all.map(r => r.dir))].sort();
  const kurslar = [...new Set(all.map(r => String(r.kurs)).filter(Boolean))].sort();
  const imp = (store.data.settings?.[0] as { importedFrom?: { file: string; asOf: string } } | undefined)?.importedFrom;

  const typeQ = (v: string) => { setInput(v); clearTimeout(timer.current); timer.current = setTimeout(() => setSt(s => ({ ...s, q: v })), 250); };
  const toggle = (g: string) => setOpen(o => { const n = new Set(o); if (n.has(g)) n.delete(g); else n.add(g); return n; });
  const toggleAll = () => setOpen(o => (o.size ? new Set() : new Set(keys)));

  return (
    <>
      <PageHead title="Kontrakt dashboard">
        {imp && <span className="text-field text-muted">{`Manba: ${imp.file} · ${imp.asOf}`}</span>}
        <Button icon="download" onClick={() => exportCsv('kontrakt-dashboard', csvCols, rows)}>Excelga eksport</Button>
      </PageHead>
      <KpiGrid className="mb-3.5">
        <Kpi label="O'quvchilar" value={T.n} icon="grad" color="[--fin-c:var(--color-fin-blue)]" />
        <Kpi label="Kontrakt summasi" value={money(T.c)} icon="fileSign" color="[--fin-c:var(--color-fin-violet)]" />
        <Kpi label="Tushum" value={money(T.t)} icon="wallet" color="[--fin-c:var(--color-ok)]" />
        <Kpi label="Qoldiq (yillik)" value={money(T.c - T.t)} icon="receipt" color="[--fin-c:var(--color-fin-online)]" />
        <Kpi label="Bugungi qarzdorlik" value={<span className="text-bad">{money(T.d)}</span>} icon="landmark" color="[--fin-c:var(--color-bad)]" />
        <Kpi label="Qarzdorlar" value={T.dn} icon="userX" color="[--fin-c:var(--color-fin-rose)]" />
        <Kpi label="To'lov %" value={Math.round(pct(T.t, T.c) * 100) + '%'} icon="percent" color="[--fin-c:var(--color-fin-fuchsia)]" extra={<PayBar p={pct(T.t, T.c)} block />} />
      </KpiGrid>
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input className="max-w-fin-filter" placeholder="FISH, telefon yoki guruh..." value={input} onChange={e => typeQ(e.target.value)} />
          <select className="max-w-fin-filter" value={st.dir} onChange={e => setSt({ ...st, dir: e.target.value })}>
            <option value="">Barcha yo'nalishlar</option>
            {dirs.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="max-w-fin-filter" value={st.kurs} onChange={e => setSt({ ...st, kurs: e.target.value })}>
            <option value="">Barcha kurslar</option>
            {kurslar.map(x => <option key={x} value={x}>{`${x}-kurs`}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-body">
            <input type="checkbox" checked={st.debt} onChange={e => setSt({ ...st, debt: e.target.checked })} /> Faqat qarzdorlar
          </label>
          <span className="flex-1"></span>
          <Button size="sm" onClick={toggleAll}>{open.size ? 'Hammasini yopish' : 'Hammasini ochish'}</Button>
        </div>
        <ContractTable groups={groups} keys={keys} open={open} total={T} onToggle={toggle} />
      </Card>
    </>
  );
}
