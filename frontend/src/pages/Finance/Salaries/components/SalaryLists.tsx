// Ish haqi sahifasining oddiy tablari: to'langan ish haqlari, bonuslar, o'qituvchilar bo'yicha hisobot
import { archive, nameOf, store } from '@/services/store';
import { fdate, money } from '@/utils/formatters';
import { teacherShare } from '@/pages/HR/Teachers';
import { salaryModal } from '@/pages/Finance/Salaries/modals';
import type { Salary, Teacher } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import { confirmDialog } from '@/components/common/Modal';
import { list } from '../../finance.logic';
import type { Bonus } from '../../finance.types';

const owner = (s: Salary) => (s.ownerType === 'worker' ? nameOf('workers', s.ownerId, 'fullname') : nameOf('teachers', s.ownerId, 'fullname'));

export function SalaryList({ redraw }: { redraw: () => void }) {
  const rows = store.data.salaries.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cols: Column<Salary>[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: 'Hodim', sort: owner, render: r => <>{`${owner(r)} `}<Badge>{r.ownerType === 'worker' ? 'xodim' : "o'qituvchi"}</Badge></> },
    { label: 'Sana', sort: r => r.date as string, render: r => fdate(r.date) },
    { label: 'Narx', num: true, sort: r => r.amount, render: r => <b>{money(r.amount)}</b> },
    { label: "To'lov usuli", render: r => nameOf('paymentTypes', r.methodId) },
    { label: 'Izoh', render: r => r.note || '' },
    { label: '', render: r => <Button size="sm" icon="trash" onClick={() => confirmDialog("Arxivga o'tkaziladi", async () => { await archive('salaries', r.id); redraw(); })} /> },
  ];
  return <DataTable id="sal" cols={cols} rows={rows} rowKey={r => r.id} />;
}

const bonusCols: Column<Bonus>[] = [
  { label: 'T/r', render: (_, i) => i },
  { label: 'Sana', render: r => fdate(r.date) },
  { label: 'Narx', num: true, render: r => <b className={r.amount < 0 ? 'text-bad' : 'text-ok'}>{money(r.amount)}</b> },
  { label: 'Hodim', render: r => (r.teacherId ? `${nameOf('teachers', r.teacherId, 'fullname')} (o'qituvchi)` : nameOf('workers', r.workerId, 'fullname')) },
  { label: 'Izoh', render: r => r.note || '' },
];
export const BonusList = () => <DataTable id="bon" cols={bonusCols} rows={list<Bonus>('bonuses')} rowKey={r => r.id} />;

type ShareRow = { t: Teacher } & ReturnType<typeof teacherShare>;
export function ShareReport({ redraw }: { redraw: () => void }) {
  const rows: ShareRow[] = store.data.teachers.map(t => ({ t, ...teacherShare(t) }));
  const cols: Column<ShareRow>[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: "O'qituvchi bo'yicha", render: r => <a href={`#/teachers/${r.t.id}`}>{r.t.fullname}</a> },
    { label: "To'lov miqdori", num: true, render: r => money(r.total) },
    { label: "O'qituvchi uchun ulush", num: true, render: r => money(r.share) },
    { label: "Oylik (to'langan)", num: true, render: r => money(r.paid) },
    { label: 'Qoldiq', num: true, render: r => <b className={r.rest > 0 ? 'text-bad' : 'text-ok'}>{money(r.rest)}</b> },
    { label: '', render: r => <Button size="sm" variant="primary" onClick={() => salaryModal({ ownerType: 'teacher', ownerId: r.t.id, amount: Math.max(0, r.rest) }, redraw)}>To'lash</Button> },
  ];
  return <DataTable id="rep" cols={cols} rows={rows} rowKey={r => r.t.id} />;
}
