// Shartnomani tahrirlash: summa o'zgarsa oylik to'lov (yillik / 10) va yechilgan oylar bo'yicha balans serverda qayta hisoblanadi
import { useState } from 'react';
import { money } from '@/utils/formatters';
import { nameOf, op } from '@/services/store';
import { toast } from '@/components/common/toast';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import { DISCOUNTS, finalAmount, type Contract } from './contracts';

const FIELDS: FieldDef[] = [
  { key: 'number', label: 'Shartnoma raqami', required: true },
  { key: 'date', label: 'Shartnoma sanasi', type: 'date', required: true },
  { key: 'baseAmount', label: "Yillik shartnoma summasi, so'm — oylik = yillik / 10", type: 'money', required: true },
  { key: 'discount', label: 'Holati (chegirma)', type: 'select', options: DISCOUNTS.map(([value, label]) => ({ value, label })), required: true },
  { key: 'manual', label: "Summa (qo'lda), so'm", type: 'money', dependsOn: 'discount', dependsValue: 'manual' },
  { key: 'note', label: 'Izoh', type: 'textarea', full: true },
];

function ContractEditModal({ c, after, onClose }: { c: Contract; after?: () => unknown; onClose: () => void }) {
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(FIELDS, { ...c, discount: String(c.discount ?? '0'), manual: c.discount === 'manual' ? c.amount : '' }));
  const fin = finalAmount(values.baseAmount, values.discount, values.manual);

  const submit = async () => {
    const d = readValues(FIELDS, values);
    await op('editContract', { id: c.id, ...d, number: String(d.number).trim() });
    toast(`Shartnoma № ${d.number} saqlandi`, 'ok');
    await after?.();
  };

  return (
    <Modal title={`Shartnoma № ${c.number} — tahrirlash`} onClose={onClose} onOk={submit}>
      <p className="mt-0 text-muted">{`${nameOf('students', c.studentId, 'fullname')} — ${nameOf('groups', c.groupId)}`}</p>
      <FormFields fields={FIELDS} values={values} onChange={setValues} autoFocus />
      <div className="mt-3 rounded-card bg-ok-soft p-3 shadow-card">
        <b>To'lanadigan summa: <span>{money(fin)}</span> so'm</b>{' '}
        <span className="text-muted">· oylik: <span>{money(Math.round(fin / 10))}</span></span>
        <div className="mt-1 text-field text-muted">
          {fin !== Number(c.amount) ? "Summa o'zgaradi: o'quvchining oylik to'lovi yangilanadi, allaqachon yechilgan oylar farqi balansga tuzatiladi." : ''}
        </div>
      </div>
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function contractEditModal(c: Contract, after?: () => unknown) {
  openDialog(close => <ContractEditModal c={c} after={after} onClose={close} />);
}
