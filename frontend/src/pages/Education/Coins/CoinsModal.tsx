// «Tanga / Kristall» oynasi: sabab tanlansa — uning tanga va kristall qiymati yoziladi; saqlash serverda (op coins)
import { useState } from 'react';
import { by, op } from '@/services/store';
import { toast } from '@/components/common/toast';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';

const FIELDS: FieldDef[] = [
  { key: 'reasonId', label: 'Sabab', type: 'select', ref: 'coinReasons' },
  { key: 'coins', label: "Tanga (manfiy bo'lishi mumkin)", type: 'number', default: 0 },
  { key: 'crystals', label: 'Kristall', type: 'number', default: 0 },
  { key: 'note', label: 'Izoh', type: 'textarea' },
];

function CoinsModal({ studentId, after, onClose }: { studentId: number; after?: () => unknown; onClose: () => void }) {
  const [values, setValues] = useState<FormValues>(() => initialValues(FIELDS, { coins: 0, crystals: 0 }));
  const change = (next: FormValues) => {
    const r = next.reasonId !== values.reasonId ? by<{ id: number; coins?: number; crystals?: number }>('coinReasons', String(next.reasonId)) : undefined;
    setValues(r ? { ...next, coins: String(r.coins), crystals: String(r.crystals) } : next);
  };
  const submit = async () => {
    const d = readValues(FIELDS, values);
    await op('coins', { ...d, studentId });
    toast('Saqlandi', 'ok');
    await after?.();
  };
  return (
    <Modal title="Tanga / Kristall" size="sm" onClose={onClose} onOk={submit}>
      <FormFields fields={FIELDS} values={values} onChange={change} autoFocus />
    </Modal>
  );
}

// Istalgan joydan ochish
export function coinsModal(studentId: number, after?: () => unknown) {
  openDialog(close => <CoinsModal studentId={studentId} after={after} onClose={close} />);
}
