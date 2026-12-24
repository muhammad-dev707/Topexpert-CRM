// «Moliya» tab: ulush, to'langan, qoldiq va to'langan ish haqlari
import { fdate, money } from '@/utils/formatters';
import { nameOf, store } from '@/services/store';
import type { Salary, Teacher } from '@/utils/types';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Stat, StatRow } from '@/components/common/Stat';
import type { TeacherShare } from '../teachers.logic';

const cols: Column<Salary>[] = [
  { label: 'Sana', render: s => fdate(s.date) },
  { label: 'Summa', num: true, render: s => money(s.amount) },
  { label: 'Usul', render: s => nameOf('paymentTypes', s.methodId) },
  { label: 'Izoh', render: s => s.note || '' },
];

export function TeacherFinanceTab({ teacher: t, share }: { teacher: Teacher; share: TeacherShare }) {
  const rows = store.data.salaries.filter(s => s.ownerType === 'teacher' && s.ownerId === t.id);
  return (
    <>
      <StatRow>
        <Stat label="Jami to'lovlar" value={money(share.total)} />
        <Stat label="Ulush" value={money(share.share)} />
        <Stat label="To'langan" value={money(share.paid)} />
        <Stat label="Qoldiq" value={money(share.rest)} />
      </StatRow>
      <DataTable id="tf" cols={cols} rows={rows} rowKey={s => s.id} />
    </>
  );
}
