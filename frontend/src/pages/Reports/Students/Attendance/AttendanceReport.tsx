// Davomat umumiy hisobot: davrdagi umumiy davomat foizi va kelmagan o'quvchilar (necha marta)
import { by, nameOf } from '@/services/store';
import { fdate, inRange } from '@/utils/formatters';
import { GroupCell, idxCol, Kpis, StudentLink, studentName, talkCol, viewCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol, type Row } from '../../components/ReportPage';

const build = (p: Period) => {
  const abs = list('attendance').filter(a => a.status !== 'Keldi' && inRange(a.date, p.from, p.to));
  const by2: Record<string, Row[]> = {};
  abs.forEach(a => { const k = a.studentId + ':' + a.groupId; (by2[k] = by2[k] || []).push(a); });
  const rows: Row[] = Object.values(by2).map(l => { l.sort((a, b) => b.date.localeCompare(a.date)); return { id: l[0].studentId, gid: l[0].groupId, last: l[0].date, n: l.length, reason: l[0].status }; }).sort((a, b) => b.n - a.n);
  const total = list('attendance').filter(a => inRange(a.date, p.from, p.to));
  const pr = total.length ? Math.round(total.filter(a => a.status === 'Keldi').length / total.length * 100) : 0;
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'quvchi", render: r => <StudentLink id={r.id} />, csv: r => studentName(r.id) },
    { label: 'Guruh / Ustoz', render: r => <GroupCell g={by('groups', r.gid)} />, csv: r => nameOf('groups', r.gid) },
    { label: 'Avvalgi dars', render: r => fdate(r.last) },
    { label: 'Bu oyda', num: true, sort: r => r.n, render: r => <b className="text-bad">{r.n}</b> },
    { label: 'Sabab', render: r => String(r.reason), csv: r => r.reason },
    talkCol('talkedAtt'),
    viewCol,
  ];
  return { top: <Kpis items={[['Umumiy davomat', pr + '%'], ['Kelmagan talabalar', rows.length]]} />, cols, rows };
};

export const AttendanceReport = () => <ReportPage id="attrep" title="Davomat umumiy hisobot" range build={build} />;
