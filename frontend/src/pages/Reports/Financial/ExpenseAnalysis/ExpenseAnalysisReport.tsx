// Xarajatlar tahlili: tanlangan davrdagi xarajatlar kategoriya bo'yicha
import { inRange, money, som } from '@/utils/formatters';
import { sum } from '@/utils/format';
import { BarRows } from '@/components/common/BarRows';
import { idxCol, Kpis } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol, type Row } from '../../components/ReportPage';

const build = (p: Period) => {
  const ex = list('expenses').filter(e => inRange(e.date, p.from, p.to));
  const tot = sum(ex, e => e.amount);
  const cats: Row[] = list('expenseCategories').map(c => ({ name: c.name, v: sum(ex.filter(e => e.categoryId === c.id), e => e.amount) })).filter(c => c.v).sort((a, b) => b.v - a.v);
  const cols: ReportCol[] = [idxCol, { label: 'Kategoriya', key: 'name' }, { label: 'Summa', num: true, render: r => money(r.v) }, { label: 'Ulush', num: true, render: r => (tot ? Math.round(r.v / tot * 100) : 0) + '%' }];
  return {
    top: <Kpis items={[['Jami xarajat', som(tot)], ['Operatsiyalar', ex.length]]} />,
    chart: <BarRows items={cats.map(c => ({ label: c.name, value: c.v, fmt: money(c.v) }))} max={Math.max(1, ...cats.map(c => c.v))} />,
    cols,
    rows: cats,
  };
};

export const ExpenseAnalysisReport = () => <ReportPage id="expan" title="Xarajatlar tahlili (kategoriya)" range build={build} />;
