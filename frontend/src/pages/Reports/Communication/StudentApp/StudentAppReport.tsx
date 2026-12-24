// Student app aktivligi: o'quvchilar va oxirgi kirgan vaqti
import { fdate } from '@/utils/formatters';
import { idxCol, StudentLink, talkCol, viewCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const build = () => {
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'quvchi", render: r => <StudentLink id={r.id} />, csv: r => r.fullname },
    { label: 'Raqami', key: 'phone' },
    { label: 'Oxirgi online', render: r => (r.lastOnline ? fdate(r.lastOnline) : '—') },
    talkCol('talkedApp'),
    viewCol,
  ];
  return { cols, rows: list('students') };
};

export const StudentAppReport = () => <ReportPage id="appact" title="Student app aktivligi" build={build} />;
