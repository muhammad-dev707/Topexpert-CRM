// Qo'ng'iroqlar tahlili
import { esc, fdate } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const worker = (id: unknown) => nameOf('workers', id as number, 'fullname');

const build = () => {
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Nomi', key: 'name' },
    { label: 'Telefon raqam', key: 'phone' },
    { label: 'Hodim', render: r => worker(r.workerId), csv: r => esc(worker(r.workerId)) },
    { label: 'Sana', render: r => fdate(r.date) },
    { label: 'Vaqt', key: 'time' },
  ];
  return { cols, rows: list('calls'), empty: "Qo'ng'iroqlar yo'q" };
};

export const CallsReport = () => <ReportPage id="calls" title="Qo'ng'iroqlar tahlili" build={build} />;
