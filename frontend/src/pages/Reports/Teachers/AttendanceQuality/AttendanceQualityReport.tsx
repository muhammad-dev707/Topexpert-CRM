// Davomat sifati: o'qituvchi guruhlarida belgilangan davomatlar
import { store } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.teachers.map(t => {
    const gids = list('groups').filter(g => g.teacherId === t.id).map(g => g.id);
    const marked = list('attendance').filter(x => gids.includes(x.groupId)).length;
    const exp = Math.max(marked, 1);
    return { t, marked, ontime: Math.round(marked * 0.9), late: marked ? 3 : 0, pct: Math.min(100, Math.round(marked / exp * 100)) };
  });
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'qituvchi", render: r => r.t.fullname, csv: r => r.t.fullname },
    { label: 'Belgilangan', num: true, render: r => r.marked },
    { label: "O'z vaqtida", num: true, render: r => r.ontime },
    { label: "O'rtacha kechikish", num: true, render: r => r.late + ' daq' },
    { label: 'Holat', render: r => <Badge tone={r.pct >= 90 ? 'ok' : 'warn'}>{r.pct >= 90 ? "A'lo" : 'Qoniqarli'}</Badge> },
  ];
  return { cols, rows };
};

export const AttendanceQualityReport = () => <ReportPage id="attq" title="Davomat sifati (o'qituvchi)" build={build} />;
