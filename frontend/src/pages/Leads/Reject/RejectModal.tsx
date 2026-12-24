// Lid «Rad qildi» bo'limiga tashlanganda: rad etish sababi va izoh so'raladi
import { useState } from 'react';
import { store } from '@/services/store';
import type { Lid, Stage } from '@/utils/types';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import { useFirstFocus } from '../useFirstFocus';
import { moveLid } from '../lids.logic';

function RejectModal({ lid, stage, draw, onClose }: { lid: Lid; stage: Stage; draw: () => unknown; onClose: () => void }) {
  const fields: FieldDef[] = [
    { key: 'lostReason', label: 'Sabab', type: 'select', options: (store.data.reasons || []).filter(r => r.kind === 'lost').map(r => String(r.name)) },
    { key: 'note', label: 'Izoh', type: 'textarea' },
  ];
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, lid));
  const body = useFirstFocus();

  const submit = async () => {
    await moveLid(lid, stage.id, readValues(fields, values));
    draw();
  };

  return (
    <Modal title="Rad qilish sababi" size="sm" onClose={onClose} onOk={submit}>
      <div ref={body}>
        <FormFields fields={fields} values={values} onChange={setValues} />
      </div>
    </Modal>
  );
}

export function rejectModal(lid: Lid, stage: Stage, draw: () => unknown) {
  openDialog(close => <RejectModal lid={lid} stage={stage} draw={draw} onClose={close} />);
}
