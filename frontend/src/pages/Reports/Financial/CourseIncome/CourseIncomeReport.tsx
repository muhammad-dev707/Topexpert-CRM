// Yo'nalish bo'yicha daromad: guruhlar, o'quvchilar, tushum, reja va farq
import { groupPrice, groupStudents } from '@/utils/helpers';
import { money } from '@/utils/formatters';
import { sum } from '@/utils/format';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = list('directions').map(c => {
    const gs = list('groups').filter(g => g.directionId === c.id); const gids = gs.map(g => g.id);
    const pays = list('payments').filter(p => gids.includes(p.groupId));
    const sts = new Set(list('enrollments').filter(e => gids.includes(e.groupId)).map(e => e.studentId));
    const plan = sum(gs, g => groupPrice(g) * groupStudents(g.id).length);
    return { c, gs: gs.length, sts: sts.size, avg: pays.length ? sum(pays, p => p.amount) / pays.length : 0, inc: sum(pays, p => p.amount), plan };
  }).filter(r => r.gs);
  const tot = sum(rows, r => r.inc);
  const cols: ReportCol[] = [
    { label: "Yo'nalish", sort: r => r.c.name, render: r => r.c.name, csv: r => r.c.name },
    { label: 'Guruhlar', num: true, sort: r => r.gs, render: r => r.gs },
    { label: "O'quvchilar", num: true, sort: r => r.sts, render: r => r.sts },
    { label: "O'rtacha to'lov", num: true, render: r => money(r.avg) },
    { label: 'Daromad', num: true, sort: r => r.inc, render: r => <b>{money(r.inc)}</b> },
    { label: 'Reja', num: true, render: r => money(r.plan) },
    { label: 'Farq', num: true, render: r => <span className={r.inc - r.plan < 0 ? 'text-bad' : 'text-ok'}>{money(r.inc - r.plan)}</span> },
    { label: 'Ulush', num: true, render: r => (tot ? Math.round(r.inc / tot * 100) : 0) + '%' },
  ];
  return { cols, rows };
};

export const CourseIncomeReport = () => <ReportPage id="courseinc" title="Yo'nalish bo'yicha daromad tahlili" build={build} />;
