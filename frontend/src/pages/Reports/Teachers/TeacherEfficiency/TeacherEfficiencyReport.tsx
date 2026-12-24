// Ustozlar samaradorligi: guruhlar, doimiy va sinovdagi o'quvchilar, chiqib ketganlar, konversiya va ushlab qolish
import { store } from '@/services/store';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.teachers.map(t => {
    const gids = list('groups').filter(g => g.teacherId === t.id).map(g => g.id);
    const es = list('enrollments').filter(e => gids.includes(e.groupId));
    const n = new Set(es.map(e => e.studentId)).size;
    const left = list('removals').filter(r => gids.includes(r.groupId)).length;
    const trial = es.filter(e => e.status === 'Sinov').length, act = es.filter(e => e.status === 'Aktiv').length;
    return { t, g: gids.length, n, act, trial, left, ret: n + left ? Math.round(n / (n + left) * 100) : 100, conv: trial + act ? Math.round(act / (trial + act) * 100) : 0 };
  });
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'qituvchi", render: r => r.t.fullname, csv: r => r.t.fullname },
    { label: 'Guruhlar soni', num: true, render: r => r.g },
    { label: "Doimiy o'quvchilar", num: true, render: r => r.act },
    { label: 'Sinovdagi', num: true, render: r => r.trial },
    { label: 'Chiqib ketdi', num: true, render: r => r.left },
    { label: 'Konversiya (%)', num: true, render: r => r.conv + '%' },
    { label: 'Ushlab qolish (%)', num: true, render: r => r.ret + '%' },
  ];
  return { cols, rows };
};

export const TeacherEfficiencyReport = () => <ReportPage id="teff" title="O'qituvchilar samaradorligi" build={build} />;
