// Pul oqimi: oxirgi 6 oy kirim (to'lov + qo'shimcha daromad) va chiqim (xarajat + ish haqi), oylik reja bajarilishi
import { groupPrice, groupStudents } from '@/utils/helpers';
import { money, som } from '@/utils/formatters';
import { sum } from '@/utils/format';
import { Kpis } from '../../components/cells';
import { ColumnChart } from '../../components/ColumnChart';
import { inMonth, list, monthsBack } from '../../components/lib';
import { ReportPage } from '../../components/ReportPage';

const build = () => {
  const of = (col: string, key: string) => sum(list(col).filter(p => inMonth(p.date, key)), p => p.amount);
  const rows = monthsBack(6).map(m => { const inc = of('payments', m.key) + of('incomes', m.key); const out = of('expenses', m.key) + of('salaries', m.key); return { ...m, inc, out, net: inc - out }; });
  const mx = Math.max(1, ...rows.flatMap(r => [r.inc, r.out]));
  const plan = Math.round(sum(list('groups'), g => groupPrice(g) * groupStudents(g.id).length));
  const cur = rows[rows.length - 1].inc;
  return {
    top: <Kpis items={[['Oylik reja (kirim)', som(plan)], ['Joriy oy kirimi', som(cur)], ['Bajarilish', plan ? Math.round(cur / plan * 100) + '%' : '—']]} />,
    chart: (
      <ColumnChart
        groups={rows.map(r => ({ label: r.label, bars: [{ pct: r.inc / mx * 100, className: 'bg-chart-in', title: `Kirim ${money(r.inc)}` }, { pct: r.out / mx * 100, className: 'bg-chart-out', title: `Chiqim ${money(r.out)}` }] }))}
        legend={[['Kirim', 'bg-chart-in'], ['Chiqim', 'bg-chart-out']]}
      />
    ),
    cols: [
      { label: 'Oy', key: 'label' },
      { label: 'Kirim', num: true, render: (r: typeof rows[number]) => money(r.inc) },
      { label: 'Chiqim', num: true, render: (r: typeof rows[number]) => money(r.out) },
      { label: 'Sof foyda', num: true, render: (r: typeof rows[number]) => <b className={r.net < 0 ? 'text-bad' : 'text-ok'}>{money(r.net)}</b> },
    ],
    rows,
  };
};

export const CashflowReport = () => <ReportPage id="cashflow" title="Pul oqimi — reja va fakt" build={build} />;
