// Oylik oqim: oxirgi 8 oyda kelgan lidlar va sifatli lidlar
import { by } from '@/services/store';
import { ColumnChart } from '../../components/ColumnChart';
import { inMonth, list, monthsBack } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

// Sifatsiz: hali ko'rilmagan yoki rad etilgan
const NOT_QUALITY = ['Неразобранное', 'Rad qildi'];

const build = () => {
  const rows: Row[] = monthsBack(8).map(m => {
    const l = list('lids').filter(x => inMonth(x.createdAt, m.key));
    const q = l.filter(x => !NOT_QUALITY.includes(by('stages', x.stageId)?.name as string));
    return { ...m, n: l.length, q: q.length };
  });
  const mx = Math.max(1, ...rows.map(r => r.n));
  const cols: ReportCol[] = [
    { label: 'Oy', key: 'label' },
    { label: 'Lidlar', num: true, key: 'n' },
    { label: 'Sifatli', num: true, key: 'q' },
    { label: 'Sifat %', num: true, render: r => (r.n ? Math.round(r.q / r.n * 100) : 0) + '%' },
  ];
  return {
    chart: (
      <ColumnChart
        groups={rows.map(r => ({ label: r.label, bars: [{ pct: r.n / mx * 100, className: 'bg-primary' }, { pct: r.q / mx * 100, className: 'bg-chart-in' }] }))}
        legend={[['Lidlar', 'bg-primary'], ['Sifatli lidlar', 'bg-chart-in']]}
      />
    ),
    cols,
    rows,
  };
};

export const SeasonalReport = () => <ReportPage id="season" title="Oylik oqim: lidlar va sifatli lidlar" build={build} />;
