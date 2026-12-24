// Baholar taqsimoti: 1–5 baholar soni va har o'quvchining o'rtacha bahosi (pastdan yuqoriga)
import { Fragment } from 'react';
import { by, nameOf } from '@/services/store';
import { sum } from '@/utils/format';
import { Badge } from '@/components/common/Badge';
import { BarRows } from '@/components/common/BarRows';
import { GroupCell, idxCol, StudentLink, studentName, talkCol } from '../../components/cells';
import { gradesOf, list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const tone = (g: number) => (g >= 4 ? 'ok' : g === 3 ? 'warn' : 'bad');

const build = () => {
  const rows: Row[] = list('students').map(s => { const g = gradesOf(s.id); return { id: s.id, g, last: g[0]?.grade, avg: g.length ? sum(g, x => x.grade) / g.length : 0 }; }).filter(r => r.g.length).sort((a, b) => a.avg - b.avg);
  const dist = [1, 2, 3, 4, 5].map(n => ({ label: n + ' baho', value: list('grades').filter(a => a.grade === n).length }));
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'quvchi", render: r => <StudentLink id={r.id} />, csv: r => studentName(r.id) },
    { label: 'Guruh / Ustoz', render: r => <GroupCell g={by('groups', r.g[0].groupId)} />, csv: r => nameOf('groups', r.g[0].groupId) },
    { label: 'Oxirgi baho', render: r => r.last },
    { label: "O'rtacha", sort: r => r.avg, render: r => r.avg.toFixed(2) },
    {
      label: "So'nggi baholar",
      render: r => r.g.slice(0, 5).map((x: Row, k: number) => <Fragment key={k}>{k ? ' ' : ''}<Badge tone={tone(x.grade)}>{x.grade}</Badge></Fragment>),
      csv: r => r.g.slice(0, 5).map((x: Row) => x.grade).join(','),
    },
    talkCol('talkedScore'),
  ];
  return { chart: <BarRows items={dist} green />, cols, rows };
};

export const ScoresReport = () => <ReportPage id="score" title="Baholar taqsimoti" build={build} />;
