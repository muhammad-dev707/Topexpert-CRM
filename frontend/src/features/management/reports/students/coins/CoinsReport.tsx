// Tanga/Kristall hisoboti: jami tanga va kristall, berilganlar tarixi (yangisi birinchi)
import { esc, money } from '@/shared/legacy';
import { sum } from '@/shared/lib/format';
import { idxCol, Kpis, StudentLink, studentName } from '../../components/cells';
import { dateTime, list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const build = () => {
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Talaba', render: r => <StudentLink id={r.studentId} />, csv: r => studentName(r.studentId) },
    { label: 'Turi', render: r => (r.coins ? 'Tanga' : 'Kristall') },
    { label: 'Soni', sort: r => r.coins || r.crystals, render: r => String(r.coins || r.crystals), csv: r => r.coins || r.crystals },
    { label: 'Sabab', render: r => r.reason || r.note || '', csv: r => esc(r.reason || r.note || '') },
    { label: 'Kim tomonidan', key: 'by' },
    { label: 'Vaqt', sort: r => r.date, render: r => dateTime(r.date) },
  ];
  return {
    top: <Kpis items={[['Jami tanga', money(sum(list('students'), s => s.coins))], ['Jami kristall', money(sum(list('students'), s => s.crystals))]]} />,
    cols,
    rows: list('coinLogs').slice().reverse(),
    empty: 'Hali tanga berilmagan',
  };
};

export const CoinsReport = () => <ReportPage id="coinrep" title="Tanga/Kristall hisoboti" build={build} />;
