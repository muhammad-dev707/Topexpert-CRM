// «To'lov qilish» oynasi: talaba, guruh, summa, to'lov usuli, sana, qaysi oy uchun, izoh.
// Talabalar, guruhlar, Moliya → To'lovlar va Qarzdorlik sahifalaridan ochiladi; to'lov va balans serverda bitta amalda yoziladi.
import { useId, useRef, useState } from 'react';
import { MONTHS } from '@/utils/constants';
import { by, op, store } from '@/services/store';
import { money, todayISO } from '@/utils/formatters';
import { studentGroups, studyMonths } from '@/utils/helpers';
import { toast } from '@/components/common/toast';
import { formatMoneyInput } from '@/utils/format';
import type { Group } from '@/utils/types';
import { Field, FormGrid, MoneyInput, Select, TextArea, TextInput } from '@/components/common/form/controls';
import { readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';

export interface PayModalOptions {
  studentId?: number;
  groupId?: number;
  after?: () => unknown;
}

// Saqlashdagi tekshiruv va qiymatlar eski formadagi kabi
const FIELDS: FieldDef[] = [
  { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
  { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups' },
  { key: 'amount', label: 'Summa', type: 'money', required: true },
  { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes', required: true },
  { key: 'date', label: 'Sana', type: 'date' },
  { key: 'forMonth', label: 'Qaysi oy uchun (summa avval shu oyga yoziladi)', type: 'select' },
  { key: 'comment', label: 'Izoh', type: 'textarea' },
];

const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const inList = (list: { id: number }[], v: unknown) => (list.some(x => String(x.id) === String(v)) ? String(v) : '');

// «Qaysi oy uchun»: guruhning o'qish oylari; odatda — to'lov sanasining oyi (kunidan qat'i nazar)
function monthChoice(groupId: string, studentId: string, date: string, current: string, touched: boolean) {
  const g = by<Group>('groups', Number(groupId)) || studentGroups(Number(studentId))[0]?.group;
  const list = g ? studyMonths(g) : [];
  const want = touched ? current : String(date || todayISO()).slice(0, 7);
  const opts = list.length ? list : [want];
  const value = opts.includes(want) ? want : want < opts[0] ? opts[0] : opts[opts.length - 1];
  return { opts, value };
}

function PayModal({ opts, onClose }: { opts: PayModalOptions; onClose: () => void }) {
  const id = useId();
  const D = store.data;
  const touched = useRef(false);
  const [v, setV] = useState(() => {
    const studentId = inList(D.students || [], opts.studentId);
    const groupId = inList(D.groups, opts.groupId);
    const date = todayISO();
    const m = monthChoice(groupId, studentId, date, '', false);
    return {
      studentId, groupId, date, amount: '', comment: '',
      methodId: inList(D.paymentTypes, D.paymentTypes[0]?.id),
      forMonth: m.value, months: m.opts,
      // guruhlar ro'yxati talaba tanlanganda shu talabaning guruhlari bilan almashadi
      groups: D.groups as Group[],
    };
  });
  type State = typeof v;
  const update = (patch: Partial<State>) => setV(s => ({ ...s, ...patch }));
  const refill = (s: State): State => {
    const m = monthChoice(s.groupId, s.studentId, s.date, s.forMonth, touched.current);
    return { ...s, months: m.opts, forMonth: m.value };
  };

  const changeStudent = (studentId: string) => setV(s => {
    const sid = Number(studentId);
    const groups = sid ? (studentGroups(sid).map(e => e.group) as Group[]) : (D.groups as Group[]);
    const want = s.groupId || String(opts.groupId);
    const groupId = groups.some(g => String(g.id) === want) ? want : '';
    return refill({ ...s, studentId, groups, groupId });
  });

  const balance = Number(by('students', Number(v.studentId))?.balance);

  const submit = async () => {
    const d = readValues(FIELDS, v as unknown as FormValues);
    if (Number(d.amount) <= 0) throw new Error("Summa 0 dan katta bo'lishi kerak");
    await op('pay', d); // to'lov va balans serverda bitta tranzaksiyada
    toast("To'lov qabul qilindi", 'ok');
    await opts.after?.();
  };

  return (
    <Modal title="To'lov qilish" onClose={onClose} onOk={submit}>
      <FormGrid>
        <Field label="Talaba" htmlFor={id + 's'} required>
          <Select
            id={id + 's'}
            className="w-full"
            autoFocus
            placeholder="Tanlang..."
            options={(D.students || []).map(s => ({ value: s.id, label: String(s.fullname) }))}
            value={v.studentId}
            onChange={e => changeStudent(e.target.value)}
          />
        </Field>
        <Field label="Guruh" htmlFor={id + 'g'}>
          <Select
            id={id + 'g'}
            className="w-full"
            placeholder="Tanlang..."
            options={v.groups.map(g => ({ value: g.id, label: g.name }))}
            value={v.groupId}
            onChange={e => setV(s => refill({ ...s, groupId: e.target.value }))}
          />
        </Field>
        <Field label="Summa" htmlFor={id + 'a'} required>
          <MoneyInput id={id + 'a'} className="w-full" value={v.amount} onChange={amount => update({ amount: formatMoneyInput(amount) })} />
          <small className="mt-1 block text-small text-muted">
            {balance < 0 && <>Joriy qarz: <b className="text-bad">{`${money(-balance)} so'm`}</b></>}
          </small>
        </Field>
        <Field label="To'lov usuli" htmlFor={id + 'm'} required>
          <Select
            id={id + 'm'}
            className="w-full"
            placeholder="Tanlang..."
            options={D.paymentTypes.map(p => ({ value: p.id, label: p.name }))}
            value={v.methodId}
            onChange={e => update({ methodId: e.target.value })}
          />
        </Field>
        <Field label="Sana" htmlFor={id + 'd'}>
          <TextInput
            id={id + 'd'}
            className="w-full"
            type="date"
            value={v.date}
            onChange={e => setV(s => (touched.current ? { ...s, date: e.target.value } : refill({ ...s, date: e.target.value })))}
          />
        </Field>
        <Field label="Qaysi oy uchun (summa avval shu oyga yoziladi)" htmlFor={id + 'f'}>
          <Select
            id={id + 'f'}
            className="w-full"
            options={v.months.map(m => ({ value: m, label: monthLabel(m) }))}
            value={v.forMonth}
            onChange={e => { touched.current = true; update({ forMonth: e.target.value }); }}
          />
        </Field>
        <Field label="Izoh" htmlFor={id + 'c'} full>
          <TextArea id={id + 'c'} className="w-full" rows={3} value={v.comment} onChange={e => update({ comment: e.target.value })} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function payModal(opts: PayModalOptions = {}) {
  openDialog(close => <PayModal opts={opts} onClose={close} />);
}

// To'lovni bekor qilish (balansdan ayirish serverda)
export async function revertPayment(p: { id: number }) {
  await op('revertPayment', { id: p.id });
}
