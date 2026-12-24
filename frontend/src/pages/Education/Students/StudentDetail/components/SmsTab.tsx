// «SMS» va «Qo'ng'iroqlar» tablari: talaba telefoniga yuborilgan SMS'lar va qo'ng'iroqlar
import { nameOf, store } from '@/services/store';
import { DataTable, type Column } from '@/components/common/DataTable';
import { fdate, type Rec } from '../../../lib/core';

export function SmsTab({ phone }: { phone?: string }) {
  const cols: Column<Rec>[] = [
    { label: 'Sana', render: x => fdate(x.date) },
    { label: 'Matn', render: x => x.text },
    { label: 'Holat', render: x => x.status },
  ];
  return <DataTable id="ss" cols={cols} rows={(store.data.smsLog || []).filter(x => x.phone === phone) as Rec[]} rowKey={x => x.id} empty="SMS yuborilmagan" />;
}

export function CallsTab({ phone }: { phone?: string }) {
  const cols: Column<Rec>[] = [
    { label: 'Sana', render: x => fdate(x.date) },
    { label: 'Vaqt', render: x => x.time },
    { label: 'Hodim', render: x => nameOf('workers', x.workerId, 'fullname') },
  ];
  return <DataTable id="sc" cols={cols} rows={(store.data.calls || []).filter(x => x.phone === phone) as Rec[]} rowKey={x => x.id} empty="Qo'ng'iroqlar yo'q" />;
}
