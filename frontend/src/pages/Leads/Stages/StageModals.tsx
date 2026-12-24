// Lidlar bo'limlari (voronka bosqichlari): yangi bo'lim qo'shish va nomini o'zgartirish
import { useState } from 'react';
import { save, store } from '@/services/store';
import type { Stage } from '@/utils/types';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import { useFirstFocus } from '../useFirstFocus';

function StageModal({ stage, draw, onClose }: { stage?: Stage; draw: () => unknown; onClose: () => void }) {
  // yangi bo'limda nomi majburiy; nomini o'zgartirishda — yo'q (eskisi bilan bir xil)
  const fields: FieldDef[] = [{ key: 'name', label: 'Nomi', required: !stage }];
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, stage));
  const body = useFirstFocus();

  const submit = async () => {
    const d = readValues(fields, values);
    if (stage) await save('stages', { ...stage, name: d.name });
    else await save('stages', { ...d, order: Math.max(...store.data.stages.map(s => s.order), 0) + 1 });
    draw();
  };

  return (
    <Modal title={stage ? "Bo'lim nomini o'zgartirish" : "Yangi bo'lim qo'shish"} onClose={onClose} onOk={submit}>
      <div ref={body}>
        <FormFields fields={fields} values={values} onChange={setValues} />
      </div>
    </Modal>
  );
}

export const addStageModal = (draw: () => unknown) => openDialog(close => <StageModal draw={draw} onClose={close} />);
export const renameStageModal = (stage: Stage, draw: () => unknown) => openDialog(close => <StageModal stage={stage} draw={draw} onClose={close} />);
