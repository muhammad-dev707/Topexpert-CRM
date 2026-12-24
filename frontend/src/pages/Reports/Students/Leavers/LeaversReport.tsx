// Guruhdan o'chirilgan talabalar: davrdagi o'chirishlar va sabablari
import { by, nameOf } from '@/services/store';
import { fdate, inRange } from '@/utils/formatters';
import { BarRows } from '@/components/common/BarRows';
import { GroupCell, idxCol, StudentLink, studentName } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol } from '../../components/ReportPage';

const build = (p: Period) => {
  const rows = list('removals').filter(r => inRange(r.date, p.from, p.to)).sort((a, b) => b.date.localeCompare(a.date));
  const reasons: Record<string, number> = {};
  rows.forEach(r => (reasons[r.reason || '—'] = (reasons[r.reason || '—'] || 0) + 1));
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'quvchi", render: r => <StudentLink id={r.studentId} />, csv: r => studentName(r.studentId) },
    { label: 'Guruh / Ustoz', render: r => <GroupCell g={by('groups', r.groupId)} />, csv: r => nameOf('groups', r.groupId) },
    { label: "O'chirilgan sana", render: r => fdate(r.date) },
    { label: "So'nggi holati", key: 'status' },
    { label: 'Sabab', key: 'reason' },
    { label: "Kim o'chirgan", key: 'by' },
  ];
  return { chart: <BarRows items={Object.entries(reasons).map(([label, value]) => ({ label, value }))} green />, cols, rows, empty: "Hali hech kim o'chirilmagan" };
};

export const LeaversReport = () => <ReportPage id="leavers" title="Guruhdan o'chirilgan talabalar" range build={build} />;
