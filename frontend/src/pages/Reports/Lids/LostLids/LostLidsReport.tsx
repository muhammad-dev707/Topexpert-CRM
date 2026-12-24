// Yo'qotish sabablari: «Rad qildi» bosqichidagi lidlar va sabablari
import { by } from '@/services/store';
import { esc, fdate } from '@/utils/formatters';
import { BarRows } from '@/components/common/BarRows';
import { idxCol, Kpis } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const NO_REASON = "Sabab ko'rsatilmagan";

const build = () => {
  const lost = list('lids').filter(l => by('stages', l.stageId)?.name === 'Rad qildi');
  const by2: Record<string, number> = {};
  lost.forEach(l => (by2[l.lostReason || NO_REASON] = (by2[l.lostReason || NO_REASON] || 0) + 1));
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Lid', key: 'name' },
    { label: 'Telefon', key: 'phone' },
    { label: 'Sabab', render: r => r.lostReason || '—', csv: r => esc(r.lostReason || '—') },
    { label: 'Sana', render: r => fdate(r.stageChangedAt) },
  ];
  return {
    top: <Kpis items={[["Yo'qotilgan lidlar", lost.length]]} />,
    chart: <BarRows items={Object.entries(by2).map(([label, value]) => ({ label, value }))} />,
    cols,
    rows: lost,
    empty: "Rad etilgan lidlar yo'q",
  };
};

export const LostLidsReport = () => <ReportPage id="lost" title="Yo'qotish sabablari" build={build} />;
