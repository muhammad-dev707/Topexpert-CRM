// Lid manbalari: manba bo'yicha lidlar va to'lov qilganlar (konversiya)
import { by } from '@/services/store';
import { BarRows } from '@/components/common/BarRows';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const build = () => {
  const by2: Record<string, { n: number; c: number }> = {};
  list('lids').forEach(l => { const k = l.source || '—'; by2[k] = by2[k] || { n: 0, c: 0 }; by2[k].n++; if ((by('stages', l.stageId)?.name as string | undefined)?.includes("to'lov")) by2[k].c++; });
  const rows = Object.entries(by2).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.n - a.n);
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Manba', key: 'name' },
    { label: 'Lidlar', num: true, key: 'n' },
    { label: "To'lov qilgan", num: true, key: 'c' },
    { label: 'Konversiya', num: true, render: r => Math.round(r.c / r.n * 100) + '%' },
  ];
  return { chart: <BarRows items={rows.map(r => ({ label: r.name, value: r.n }))} />, cols, rows };
};

export const LidFormsReport = () => <ReportPage id="lidforms" title="Lid manbalari statistikasi" build={build} />;
