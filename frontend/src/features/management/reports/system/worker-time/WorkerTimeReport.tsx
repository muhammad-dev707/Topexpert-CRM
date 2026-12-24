// Xodimlar davomati (hisobot): davrda kelgan kunlar, kechikish, erta ketish va jarima
import { lateMin, staffPeople, workTimes } from '@/features/hr/worker-attendance/workTime';
import { inRange, money } from '@/shared/legacy';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol, type Row } from '../../components/ReportPage';

const build = (p: Period) => {
  const W = workTimes();
  const rows: Row[] = staffPeople().map(w => {
    const l = list('workerAttendance').filter(a => (w.kind === 'teacher' ? a.teacherId === w.id : a.workerId === w.id && !a.teacherId) && inRange(a.date, p.from, p.to));
    const late = l.filter(a => lateMin(a, W.start) > 0).length;
    return { w, came: l.length, late, early: l.filter(a => a.left && a.left < W.end).length, fine: late * 50000 };
  });
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Xodim', render: r => r.w.fullname, csv: r => r.w.fullname },
    { label: 'Kelgan kun', num: true, render: r => r.came },
    { label: 'Kechikish', num: true, render: r => r.late },
    { label: 'Erta ketish', num: true, render: r => r.early },
    { label: 'Jarima', num: true, render: r => money(r.fine) },
  ];
  return { cols, rows };
};

export const WorkerTimeReport = () => <ReportPage id="wtime" title="Xodimlar davomati" range build={build} />;
