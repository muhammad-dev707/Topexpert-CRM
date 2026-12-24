// Kassa: har bir kassa (to'lov usuli) qoldig'i va kassaga qo'yilgan / olingan pullar ro'yhati
import { archive, fdate, money, nameOf, store } from '@/shared/legacy';
import { sum } from '@/shared/lib/format';
import { useRefresh } from '@/shared/lib/useRefresh';
import { Badge } from '@/shared/ui/Badge';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { confirmDialog } from '@/shared/ui/Modal';
import { PageHead } from '@/shared/ui/PageHead';
import { kpiBox, KpiGrid, kpiTop, kpiVal } from '../../components/Kpi';
import { isIn, kassaBalances, list } from '../../finance.logic';
import type { Transfer } from '../../finance.types';
import { cashModal, moveModal } from './components/kassaModals';

export function Kassa() {
  const refresh = useRefresh();
  const bal = kassaBalances();
  const total = sum(bal, b => b.in - b.out);
  const rows = list<Transfer>('transfers').slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const method = (r: Transfer) => { const n = nameOf('paymentTypes', r.methodId); return n === '—' ? store.data.paymentTypes[0]?.name : n; };

  const cols: Column<Transfer>[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: 'Sana', sort: r => r.date as string, render: r => fdate(r.date) },
    { label: 'Narx', num: true, sort: r => r.amount, render: r => <b className={isIn(r) ? 'text-ok' : 'text-bad'}>{`${isIn(r) ? '+' : '−'}${money(r.amount)}`}</b> },
    { label: 'Hodim', render: r => nameOf('workers', r.workerId, 'fullname') },
    { label: 'Turi', render: r => <Badge tone={isIn(r) ? 'ok' : 'bad'}>{r.type || ''}</Badge> },
    { label: 'Usul', render: method },
    { label: 'Sabab', render: r => r.reason || '' },
    {
      label: '',
      render: r => <Button size="sm" icon="trash" onClick={() => confirmDialog("O'tkazma arxivga o'tkaziladi", async () => { await archive('transfers', r.id); refresh(); })} />,
    },
  ];

  return (
    <>
      <PageHead title="Kassa">
        <ButtonLink href="#/finance/payments">TO'LOVLAR</ButtonLink>
        <ButtonLink href="#/finance/expenses">XARAJATLAR</ButtonLink>
        <Button icon="refresh" onClick={() => moveModal(refresh)}>Hisobga o'tkazish</Button>
        <Button variant="primary" icon="plus" onClick={() => cashModal(refresh)}>Pul olish yoki qo'yish</Button>
      </PageHead>
      <KpiGrid className="mb-4">
        <div className={`${kpiBox} border-l-4 border-l-primary`}>
          <div className={kpiTop}>Jami kassa</div>
          <div className={`${kpiVal} text-kpi`}>{money(total)}</div>
        </div>
        {bal.map(b => (
          <div key={b.m.id} className={kpiBox}>
            <div className={kpiTop}>{b.m.name}</div>
            <div className={`${kpiVal} text-stat`}>{money(b.in - b.out)}</div>
            <small className="text-muted">{`Kirim ${money(b.in)} · Chiqim ${money(b.out)}`}</small>
          </div>
        ))}
      </KpiGrid>
      <Card>
        <h3 className="mb-2.5 text-fin-title">O'tkazmalar ro'yhati</h3>
        <DataTable id="kassa" cols={cols} rows={rows} rowKey={r => r.id} />
      </Card>
    </>
  );
}
