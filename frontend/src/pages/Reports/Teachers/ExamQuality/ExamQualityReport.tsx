// Imtihon sifati: o'qituvchi guruhlaridagi imtihonlarning o'rtacha bali
import { store } from '@/services/store';
import { sum } from '@/utils/format';
import { Badge } from '@/components/common/Badge';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.teachers.map(t => { const gids = list('groups').filter(g => g.teacherId === t.id).map(g => g.id); const ex = list('exams').filter(x => gids.includes(x.groupId)); return { t, avg: ex.length ? sum(ex, x => x.score) / ex.length : 0, n: ex.length }; });
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'qituvchi", render: r => r.t.fullname, csv: r => r.t.fullname },
    { label: 'Imtihon bali', num: true, render: r => (r.n ? r.avg.toFixed(1) : '—') },
    { label: 'Holat', render: r => <Badge tone={r.avg >= 70 ? 'ok' : r.n ? 'warn' : 'default'}>{r.n ? (r.avg >= 70 ? "A'lo" : 'Qoniqarli') : "Ma'lumot yo'q"}</Badge> },
  ];
  return { cols, rows };
};

export const ExamQualityReport = () => <ReportPage id="exq" title="Imtihon sifati (o'qituvchi)" build={build} />;
