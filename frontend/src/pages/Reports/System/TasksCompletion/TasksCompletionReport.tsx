// Vazifalar bajarish: xodim bo'yicha vazifalar, bajarilgan va muddati o'tganlar
import { store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import { idxCol, Kpis, Progress } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const tasks = list('tasks');
  const rows: Row[] = store.data.workers.map(w => { const t = tasks.filter(x => x.assigneeId === w.id); const done = t.filter(x => x.done).length; const late = t.filter(x => !x.done && x.due && x.due < todayISO()).length; return { w, n: t.length, done, late, pct: t.length ? Math.round(done / t.length * 100) : 0 }; });
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Xodim', render: r => r.w.fullname, csv: r => r.w.fullname },
    { label: 'Vazifalar', num: true, render: r => r.n },
    { label: 'Bajarilgan', num: true, render: r => r.done },
    { label: "Muddati o'tgan", num: true, render: r => r.late },
    { label: 'Bajarish %', render: r => <><Progress pct={r.pct} />{` ${r.pct}%`}</>, csv: r => r.pct + '%' },
  ];
  return {
    top: <Kpis items={[['Jami vazifalar', tasks.length], ['Bajarilgan', tasks.filter(x => x.done).length], ["Muddati o'tgan", rows.reduce((a, r) => a + r.late, 0)]]} />,
    cols,
    rows,
  };
};

export const TasksCompletionReport = () => <ReportPage id="taskcomp" title="Vazifalar bajarish hisoboti" build={build} />;
