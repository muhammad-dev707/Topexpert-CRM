// «Imtihonlar» tabi
import { nameOf, store } from '@/services/store';
import { DataTable, type Column } from '@/components/common/DataTable';
import { fdate, type Rec } from '../../../lib/core';

export function ExamsTab({ studentId }: { studentId: number }) {
  const cols: Column<Rec>[] = [
    { label: 'Imtihon', render: x => nameOf('examTemplates', x.templateId) },
    { label: 'Guruh', render: x => nameOf('groups', x.groupId) },
    { label: 'Ball', render: x => x.score },
    { label: 'Sana', render: x => fdate(x.date) },
  ];
  return <DataTable id="se" cols={cols} rows={(store.data.exams || []).filter(x => x.studentId === studentId) as Rec[]} rowKey={x => x.id} empty="Imtihonlar topilmadi" />;
}
