// O'qituvchi reytingi: o'quvchilar soni bo'yicha (eng ko'pi birinchi), top-5 grafigi
import { teacherStudents } from '@/pages/HR/Teachers';
import { store } from '@/services/store';
import { BarRows } from '@/components/common/BarRows';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.teachers.map(t => ({ t, n: teacherStudents(t.id).size, g: list('groups').filter(g => g.teacherId === t.id).length })).sort((a, b) => b.n - a.n);
  const cols: ReportCol[] = [
    { label: "O'rin", render: (_, i) => i },
    { label: 'Ustoz', render: r => <a href={`#/teachers/${r.t.id}`}>{r.t.fullname}</a>, csv: r => r.t.fullname },
    { label: "O'quvchilar soni", num: true, render: r => r.n },
    { label: 'Guruhlar', num: true, render: r => r.g },
  ];
  return { chart: <BarRows items={rows.slice(0, 5).map(r => ({ label: r.t.fullname, value: r.n }))} />, cols, rows };
};

export const TeacherRatingReport = () => <ReportPage id="trating" title="O'qituvchi samaradorlik reytingi" build={build} />;
