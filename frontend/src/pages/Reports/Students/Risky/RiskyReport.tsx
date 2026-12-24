// Xavfli o'quvchilar: 2 haftada 2+ marta kelmagan, katta qarz yoki past baho
import { Fragment } from 'react';
import { addDays, inRange, money, todayISO } from '@/utils/formatters';
import { by } from '@/services/store';
import { sum } from '@/utils/format';
import { Badge } from '@/components/common/Badge';
import { GroupCell, idxCol, Kpis, StudentLink, studentName, talkCol, viewCol } from '../../components/cells';
import { gradesOf, list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = list('students').map(s => {
    const reasons: string[] = [];
    const at = list('attendance').filter(a => a.studentId === s.id && inRange(a.date, addDays(todayISO(), -14), todayISO()));
    const absn = at.filter(a => a.status === 'Kelmadi').length;
    if (absn >= 2) reasons.push(`${absn} marta kelmagan`);
    if (s.balance < -500000) reasons.push(`Qarz: ${money(-s.balance)}`);
    const g = gradesOf(s.id).slice(0, 5);
    if (g.length >= 3 && sum(g, x => x.grade) / g.length < 3.3) reasons.push('Past baho');
    return { id: s.id, reasons, absn, avg: g.length ? sum(g, x => x.grade) / g.length : 0 };
  }).filter(r => r.reasons.length).sort((a, b) => b.reasons.length - a.reasons.length);
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'quvchi", render: r => <StudentLink id={r.id} />, csv: r => studentName(r.id) },
    { label: 'Guruh / Ustoz', render: r => <GroupCell g={list('enrollments').filter(e => e.studentId === r.id).map(e => by('groups', e.groupId))[0]} />, csv: () => '' },
    { label: 'Xavf sabablari', render: r => r.reasons.map((x: string, k: number) => <Fragment key={k}>{k ? ' ' : ''}<Badge tone="bad">{x}</Badge></Fragment>), csv: r => r.reasons.join('; ') },
    { label: 'Davomat / Ball', render: r => `${r.absn} NB / ${r.avg ? r.avg.toFixed(1) : '—'}` },
    talkCol('talkedRisk'),
    viewCol,
  ];
  return { top: <Kpis items={[['Xavfli talabalar', rows.length]]} />, cols, rows };
};

export const RiskyReport = () => <ReportPage id="risky" title="Xavfli o'quvchilar" build={build} />;
