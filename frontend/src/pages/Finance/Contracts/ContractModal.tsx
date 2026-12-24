// «O'qishga qabul — shartnoma» oynasi: raqam, sana, yillik summa, chegirma holati; saqlangach shartnoma chop etish oynasida ochiladi.
// onSave(shartnoma) — guruhga qo'shish yoki holatni o'zgartirishni bajaradi (shartnoma saqlanishidan oldin).
import { useState } from 'react';
import { by, nameOf, save, store } from '@/services/store';
import { groupYearly } from '@/utils/helpers';
import { money, todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import type { Group } from '@/utils/types';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import { DISCOUNTS, finalAmount, printContract, type Contract, type ContractDraft } from './contracts';

export interface ContractModalOptions {
  studentId: number;
  groupId: number;
  title?: string;
  onSave?: (c: ContractDraft) => unknown;
  after?: () => unknown;
}

const discountOptions = DISCOUNTS.map(([value, label]) => ({ value, label }));
const FIELDS: FieldDef[] = [
  { key: 'number', label: 'Shartnoma raqami', required: true, placeholder: 'masalan 2026/125' },
  { key: 'date', label: 'Shartnoma sanasi', type: 'date', required: true },
  { key: 'baseAmount', label: "Yillik shartnoma summasi (qog'ozda yozilgani), so'm — oylik = yillik / 10", type: 'money', required: true },
  { key: 'discount', label: 'Holati (chegirma)', type: 'select', options: discountOptions, required: true },
  { key: 'manual', label: "Summa (qo'lda), so'm", type: 'money', dependsOn: 'discount', dependsValue: 'manual' },
  { key: 'note', label: 'Izoh', type: 'textarea', full: true },
];

function ContractModal({ opts, onClose }: { opts: ContractModalOptions; onClose: () => void }) {
  const { studentId, groupId } = opts;
  const g = by<Group>('groups', groupId);
  const dir = by<Group>('directions', g?.directionId);
  const [values, setValues] = useState<FormValues>(() => initialValues(FIELDS, { date: todayISO(), baseAmount: groupYearly(g) || '', discount: '0' }));
  const fin = finalAmount(values.baseAmount, values.discount, values.manual);

  const submit = async () => {
    const d = readValues(FIELDS, values) as { number: string; baseAmount: number | null; discount: string; manual: number | null } & Record<string, unknown>;
    d.number = String(d.number).trim();
    if ((store.data.contracts as Contract[] | undefined)?.some(c => String(c.number).toLowerCase() === d.number.toLowerCase())) throw new Error('Bu raqamli shartnoma allaqachon bor');
    if (!(Number(d.baseAmount) > 0) && d.discount !== 'grant') throw new Error('Shartnoma summasini kiriting');
    if (d.discount === 'manual' && !(d.manual !== null && d.manual >= 0)) throw new Error("Summani qo'lda yozing");
    const amount = finalAmount(d.baseAmount, d.discount, d.manual);
    const { manual: _manual, ...rest } = d;
    const c = { ...rest, studentId, groupId, amount } as ContractDraft;
    await opts.onSave?.(c);
    const saved = await save<Contract>('contracts', c);
    toast(`Shartnoma № ${d.number} saqlandi`, 'ok');
    printContract(saved);
    await opts.after?.();
  };

  return (
    <Modal title={opts.title || "O'qishga qabul — shartnoma"} okText="Saqlash va shartnomani chiqarish" onClose={onClose} onOk={submit}>
      <p className="mt-0 text-muted">
        {`${nameOf('students', studentId, 'fullname')} — ${g?.name || ''}${dir ? ` (${dir.name})` : ''}. «O'qimoqda» holatiga o'tishi uchun shartnoma kerak.`}
      </p>
      <FormFields fields={FIELDS} values={values} onChange={setValues} autoFocus />
      <div className="mt-3 rounded-card bg-ok-soft p-3 shadow-card">
        <b>To'lanadigan summa: <span>{money(fin)}</span> so'm</b>
      </div>
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function contractModal(opts: ContractModalOptions) {
  openDialog(close => <ContractModal opts={opts} onClose={close} />);
}
