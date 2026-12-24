// «To'lovlar» tabi: talaba to'lovlari, to'lovni bekor qilish
import { by, nameOf, store } from '@/services/store';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import { confirmDialog } from '@/components/common/Modal';
import { fdate, money, monthName, payMonth, type Rec } from '../../../lib/core';
import { revertPayment } from '../../../lib/actions';

export function PaymentsTab({ studentId, refresh }: { studentId: number; refresh: () => void }) {
  const rows = (store.data.payments as Rec[]).filter(p => p.studentId === studentId).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const revert = (id: number) => confirmDialog("To'lov bekor qilinadi va balansdan ayriladi", async () => { await revertPayment(by('payments', id)); refresh(); });
  const cols: Column<Rec>[] = [
    { label: 'Sana', render: p => fdate(p.date) },
    { label: 'Guruh', render: p => nameOf('groups', p.groupId) },
    { label: 'Qaysi oy uchun', render: p => { const m = payMonth(p); return m ? monthName(m) : '—'; } },
    { label: 'Summa', num: true, render: p => <b>{money(p.amount)}</b> },
    { label: 'Usul', render: p => nameOf('paymentTypes', p.methodId) },
    { label: 'Hodim', render: p => nameOf('workers', p.workerId, 'fullname') },
    { label: 'Izoh', render: p => p.comment || '' },
    { label: '', render: p => <Button size="sm" icon="trash" onClick={() => revert(p.id)} /> },
  ];
  return <DataTable id="sp" cols={cols} rows={rows} rowKey={p => p.id} />;
}
