// «Imtihonlar» tabi: guruh imtihon natijalari va yangi natija kiritish
import { nameOf, save } from '@/services/store';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import type { FieldDef } from '@/components/common/form/fields';
import { formModal } from '../../../components/FormModal';
import { fdate, todayISO, type Enr, type Rec } from '../../../lib/core';
import { records } from '../groupDetail.logic';

export function GroupExamsTab({ group: g, sts, refresh }: { group: Rec; sts: (Enr & { student: Rec })[]; refresh: () => void }) {
  const cols: Column<Rec>[] = [
    { label: 'Imtihon', render: x => nameOf('examTemplates', x.templateId) },
    { label: 'Talaba', render: x => nameOf('students', x.studentId, 'fullname') },
    { label: 'Ball', render: x => x.score },
    { label: 'Sana', render: x => fdate(x.date) },
  ];
  const add = () => {
    const fields: FieldDef[] = [
      { key: 'templateId', label: 'Imtihon shabloni', type: 'select', ref: 'examTemplates', required: true },
      { key: 'studentId', label: 'Talaba', type: 'select', options: sts.map(e => ({ value: e.studentId, label: e.student.fullname })), numeric: true, required: true },
      { key: 'score', label: 'Ball', type: 'number', required: true },
      { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
    ];
    formModal({ title: 'Imtihon natijasi', fields, rec: { date: todayISO() }, onOk: async d => { await save('exams', { ...d, groupId: g.id, studentId: Number(d.studentId) }); refresh(); } });
  };
  return (
    <>
      <DataTable id="ge" cols={cols} rows={records('exams').filter(x => x.groupId === g.id)} rowKey={x => x.id} empty="Imtihonlar topilmadi" />
      <Button variant="primary" icon="plus" className="mt-2.5" onClick={add}>Imtihon natijasi kiritish</Button>
    </>
  );
}
