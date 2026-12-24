// Retention: o'qituvchi bo'yicha qolgan va chiqib ketgan o'quvchilar ulushi
import { teacherStudents } from '@/features/hr/teachers';
import { by, store } from '@/shared/legacy';
import { idxCol, Progress } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.teachers.map(t => { const n = teacherStudents(t.id).size; const left = list('removals').filter(r => by('groups', r.groupId)?.teacherId === t.id).length; return { t, n, left, pct: n + left ? Math.round(n / (n + left) * 100) : 100 }; }).sort((a, b) => b.pct - a.pct);
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'qituvchi", render: r => r.t.fullname, csv: r => r.t.fullname },
    { label: "O'quvchilar soni", num: true, render: r => r.n },
    { label: 'Nechta chiqib ketdi', num: true, render: r => r.left },
    { label: 'Ushlab qolish', render: r => <div className="flex items-center gap-2"><Progress pct={r.pct} className="flex-1" /><b>{r.pct}%</b></div>, csv: r => r.pct + '%' },
  ];
  return { cols, rows };
};

export const RetentionReport = () => <ReportPage id="retention" title="O'quvchi ushlab turish (Retention)" build={build} />;
