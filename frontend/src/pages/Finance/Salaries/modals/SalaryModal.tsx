// «Ish haqi to'lash» oynasi: o'qituvchi yoki xodimga to'lov yozish.
// O'qituvchi kartasidan, Moliya va Oylik hisob-kitob bo'limlaridan ochiladi.
import { useId, useState } from 'react';
import { save, store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { formatMoneyInput, parseMoney } from '@/utils/format';
import { Field, FormGrid, MoneyInput, Select, TextArea, TextInput } from '@/components/common/form/controls';
import { Modal, openDialog } from '@/components/common/Modal';

export interface SalaryPrefill {
  ownerType?: 'teacher' | 'worker';
  ownerId?: number;
  amount?: number;
  note?: string;
}

const required = (label: string) => new Error(`"${label}" to'ldirilishi shart`);

function SalaryModal({ rec, onClose, after }: { rec: SalaryPrefill; onClose: () => void; after?: () => unknown }) {
  const id = useId();
  const [owner, setOwner] = useState(rec.ownerId ? (rec.ownerType === 'worker' ? 'w' : 't') + rec.ownerId : '');
  const [amount, setAmount] = useState(formatMoneyInput(rec.amount));
  const [methodId, setMethodId] = useState(String(store.data.paymentTypes[0]?.id ?? ''));
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState(rec.note ?? '');

  const owners = [
    ...store.data.teachers.map(t => ({ value: 't' + t.id, label: t.fullname + " (o'qituvchi)" })),
    ...store.data.workers.map(w => ({ value: 'w' + w.id, label: w.fullname + ' (xodim)' })),
  ];
  const methods = store.data.paymentTypes.map(p => ({ value: p.id, label: p.name }));

  const submit = async () => {
    if (!owner) throw required('Xodim / ustoz');
    if (!amount.replace(/\D/g, '')) throw required('Summa');
    if (!methodId) throw required("To'lov usuli");
    await save('salaries', {
      ownerId: Number(owner.slice(1)),
      ownerType: owner.startsWith('t') ? 'teacher' : 'worker',
      amount: parseMoney(amount),
      methodId: Number(methodId),
      date,
      note,
    });
    toast("Ish haqi to'landi", 'ok');
    await after?.();
  };

  return (
    <Modal title="Ish haqi to'lash" onClose={onClose} onOk={submit}>
      <FormGrid>
        <Field label="Xodim / ustoz" htmlFor={id + 'o'} required>
          <Select id={id + 'o'} className="w-full" autoFocus placeholder="Tanlang..." options={owners} value={owner} onChange={e => setOwner(e.target.value)} />
        </Field>
        <Field label="Summa" htmlFor={id + 'a'} required>
          <MoneyInput id={id + 'a'} className="w-full" value={amount} onChange={setAmount} />
        </Field>
        <Field label="To'lov usuli" htmlFor={id + 'm'} required>
          <Select id={id + 'm'} className="w-full" placeholder="Tanlang..." options={methods} value={methodId} onChange={e => setMethodId(e.target.value)} />
        </Field>
        <Field label="Sana" htmlFor={id + 'd'}>
          <TextInput id={id + 'd'} className="w-full" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </Field>
        <Field label="Izoh" htmlFor={id + 'n'} full>
          <TextArea id={id + 'n'} className="w-full" rows={3} value={note} onChange={e => setNote(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function salaryModal(rec: SalaryPrefill = {}, after?: () => unknown) {
  openDialog(close => <SalaryModal rec={rec} onClose={close} after={after} />);
}
