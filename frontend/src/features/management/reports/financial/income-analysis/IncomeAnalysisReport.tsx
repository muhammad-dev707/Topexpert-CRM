// Qo'shimcha daromadlar: tanlangan davrda mahsulot bo'yicha
import { inRange, money, som } from '@/shared/legacy';
import { sum } from '@/shared/lib/format';
import { idxCol, Kpis } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol } from '../../components/ReportPage';

const build = (p: Period) => {
  const inc = list('incomes').filter(e => inRange(e.date, p.from, p.to));
  const by: Record<string, number> = {};
  inc.forEach(i => (by[i.product] = (by[i.product] || 0) + i.amount));
  const rows = Object.entries(by).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v);
  const cols: ReportCol[] = [idxCol, { label: 'Mahsulot', key: 'name' }, { label: 'Summa', num: true, render: r => money(r.v) }];
  return { top: <Kpis items={[['Jami daromad', som(sum(inc, i => i.amount))]]} />, cols, rows };
};

export const IncomeAnalysisReport = () => <ReportPage id="incan" title="Qo'shimcha daromadlar tahlili" range build={build} />;
