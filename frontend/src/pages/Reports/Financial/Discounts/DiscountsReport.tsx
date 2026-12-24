// Chegirmalar: tanlangan davrda berilgan chegirmalar
import { esc, fdate, inRange, money, som } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { sum } from '@/utils/format';
import { idxCol, Kpis, StudentLink, studentName } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol } from '../../components/ReportPage';

const build = (p: Period) => {
  const d = list('discounts').filter(x => inRange(x.from || x._createdAt, p.from, p.to));
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Talaba', render: r => <StudentLink id={r.studentId} />, csv: r => studentName(r.studentId) },
    { label: 'Guruh', render: r => nameOf('groups', r.groupId), csv: r => esc(nameOf('groups', r.groupId)) },
    { label: 'Tur', render: r => nameOf('discountCategories', r.categoryId), csv: r => esc(nameOf('discountCategories', r.categoryId)) },
    { label: 'Miqdor', num: true, render: r => money(r.amount) },
    { label: 'Sana', render: r => fdate(r.from) },
  ];
  return { top: <Kpis items={[['Jami chegirma', som(sum(d, x => x.amount))], ['Chegirma berilgan talabalar', new Set(d.map(x => x.studentId)).size]]} />, cols, rows: d, empty: "Chegirmalar yo'q" };
};

export const DiscountsReport = () => <ReportPage id="disc" title="Chegirmalar tahlili" range build={build} />;
