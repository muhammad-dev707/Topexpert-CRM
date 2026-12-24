// Imtihon hisoboti: guruh bo'yicha natijalar soni, o'rtacha ball va oxirgi sana
import { fdate } from '@/shared/legacy';
import { sum } from '@/shared/lib/format';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = list('groups').map(g => { const ex = list('exams').filter(x => x.groupId === g.id); return { g, ex, avg: ex.length ? sum(ex, x => x.score) / ex.length : 0 }; });
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Guruh', render: r => <a href={`#/groups/${r.g.id}`}>{r.g.name}</a>, csv: r => r.g.name },
    { label: 'Natijalar soni', num: true, render: r => r.ex.length },
    { label: "O'rtacha ball", num: true, sort: r => r.avg, render: r => (r.avg ? r.avg.toFixed(1) : '—') },
    { label: 'Oxirgi sana', render: r => fdate(r.ex.map((x: Row) => x.date).sort().at(-1)) },
  ];
  return { cols, rows, empty: "Imtihon natijalari yo'q" };
};

export const ExamsReport = () => <ReportPage id="examrep" title="Imtihon hisoboti" build={build} />;
