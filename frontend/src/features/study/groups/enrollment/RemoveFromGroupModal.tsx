// «Guruhdan chiqarish» oynasi: sabab va izoh yoziladi (chiqarilganlar ro'yxatiga), yozilish arxivga o'tadi
import { useState } from 'react';
import { archive, nameOf, save, store, todayISO, toast } from '@/shared/legacy';
import type { Enrollment } from '@/shared/types';
import { FormFields } from '@/shared/ui/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/shared/ui/form/fields';
import { Modal, openDialog } from '@/shared/ui/Modal';

function RemoveFromGroupModal({ enr, after, onClose }: { enr: Enrollment & { status?: string }; after?: () => unknown; onClose: () => void }) {
  const [fields] = useState<FieldDef[]>(() => [
    { key: 'reason', label: 'Sabab', type: 'select', options: (store.data.reasons || []).filter(r => r.kind === 'removal').map(r => String(r.name)) },
    { key: 'note', label: 'Izoh', type: 'textarea' },
  ]);
  const [values, setValues] = useState<FormValues>(() => initialValues(fields));
  const submit = async () => {
    const d = readValues(fields, values);
    await save('removals', { ...d, studentId: enr.studentId, groupId: enr.groupId, status: enr.status, by: store.user?.fullname, date: todayISO() });
    await archive('enrollments', enr.id);
    toast('Guruhdan chiqarildi');
    await after?.();
  };
  return (
    <Modal title="Guruhdan chiqarish" size="sm" okText="Chiqarish" onClose={onClose} onOk={submit}>
      <p className="my-3.5 text-muted">{`${nameOf('students', enr.studentId, 'fullname')} — ${nameOf('groups', enr.groupId)}`}</p>
      <FormFields fields={fields} values={values} onChange={setValues} autoFocus />
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function removeFromGroup(enr: Enrollment, after?: () => unknown) {
  openDialog(close => <RemoveFromGroupModal enr={enr} after={after} onClose={close} />);
}
