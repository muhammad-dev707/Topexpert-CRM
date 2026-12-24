// Xodimlar faoliyati: qabul qilgan to'lovlar, xarajatlar, lidlar va bajarilgan vazifalar soni
import { store } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.workers.map(w => ({
    w,
    pay: list('payments').filter(p => p.workerId === w.id).length,
    exp: list('expenses').filter(p => p.workerId === w.id).length,
    lids: list('lids').filter(l => l.assigneeId === w.id).length,
    tasks: list('tasks').filter(t => t.assigneeId === w.id && t.done).length,
  }));
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Xodim', render: r => (r.w.kind === 'teacher' ? <>{`${r.w.fullname} `}<Badge tone="info">O'qituvchi</Badge></> : r.w.fullname), csv: r => r.w.fullname },
    { label: "Qabul qilgan to'lovlar", num: true, render: r => r.pay },
    { label: 'Xarajatlar', num: true, render: r => r.exp },
    { label: 'Lidlar', num: true, render: r => r.lids },
    { label: 'Bajarilgan vazifalar', num: true, render: r => r.tasks },
  ];
  return { cols, rows };
};

export const WorkerActivityReport = () => <ReportPage id="wact" title="Xodimlar faoliyati" build={build} />;
