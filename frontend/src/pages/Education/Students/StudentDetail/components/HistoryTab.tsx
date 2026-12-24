// «Tarix» tabi: davomat va baholar (eng yangisi tepada)
import { nameOf, store } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { DataTable, type Column } from '@/components/common/DataTable';
import { fdate, type Rec } from '../../../lib/core';

export function HistoryTab({ studentId }: { studentId: number }) {
  const rows = (store.data.attendance as Rec[]).filter(a => a.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date));
  const cols: Column<Rec>[] = [
    { label: 'Sana', render: a => fdate(a.date) },
    { label: 'Guruh', render: a => nameOf('groups', a.groupId) },
    { label: 'Fan', render: a => (a.subjectId ? nameOf('courses', a.subjectId) + (a.sub ? ' (' + a.sub + ')' : '') : '—') },
    { label: 'Davomat', render: a => <Badge tone={a.status === 'Keldi' ? 'ok' : a.status === 'Kelmadi' ? 'bad' : 'warn'}>{a.status}</Badge> },
    { label: 'Baho', render: a => ((store.data.grades || []).find(x => x.studentId === a.studentId && x.date === a.date && x.subjectId === a.subjectId) || {} as Rec).grade || '—' },
  ];
  return <DataTable id="sh" cols={cols} rows={rows} perPage={15} rowKey={a => a.id} />;
}
