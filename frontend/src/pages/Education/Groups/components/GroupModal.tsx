// Guruh (sinf) ochish / tahrirlash oynasi. Yangi guruhga yo'nalish rejasidagi fanlar avtomatik biriktiriladi;
// yo'nalish tanlansa — o'quv yili sanalari yo'nalishdan qo'yiladi; dars kunlari uchun tayyor tugmalar.
import { useState } from 'react';
import { by, save } from '@/services/store';
import { toast } from '@/components/common/toast';
import type { BaseRecord } from '@/utils/types';
import { Button } from '@/components/common/Button';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import { useFirstFocus } from '../../components/FormModal';
import { groupSubjects, type Rec } from '../../lib/core';

export const groupFields = (): FieldDef[] => [
  { key: 'name', label: 'Guruh (sinf) nomi', required: true, placeholder: 'Masalan: 101-guruh' },
  { key: 'directionId', label: "Yo'nalish", type: 'select', ref: 'directions', required: true },
  { key: 'telegram', label: 'Telegram guruhi', placeholder: 'https://t.me/... yoki @guruh' },
  { key: 'startDate', label: "O'quv yili boshlanishi", type: 'date' }, { key: 'endDate', label: "O'quv yili tugashi", type: 'date' },
  { key: 'days', label: 'Dars kunlari', type: 'days' },
  { key: 'note', label: 'Izoh', type: 'textarea' },
];

// Guruh fanlariga guruhning o'quv yili sanalari qo'yiladi (fan qo'shilganda va sanalar o'zgarganda)
export async function syncSubjectPeriod(g: Rec) {
  for (const x of groupSubjects(g.id)) {
    if (x.startDate !== (g.startDate || null) || x.endDate !== (g.endDate || null)) await save('classSubjects', { ...x, startDate: g.startDate || null, endDate: g.endDate || null });
  }
}

const PRESETS: [string, string[]][] = [
  ['Toq kunlar', ['Dushanba', 'Chorshanba', 'Juma']],
  ['Juft kunlar', ['Seshanba', 'Payshanba', 'Shanba']],
  ['Du–Sha', ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']],
];

// yo'nalish sanalari: force — yo'nalish almashtirilganda (aks holda faqat bo'sh sanalar to'ldiriladi)
const fillDates = (v: FormValues, force: boolean): FormValues => {
  const dir = by<Rec>('directions', String(v.directionId || ''));
  if (!dir) return v;
  return { ...v, startDate: force || !v.startDate ? dir.startDate || '' : v.startDate, endDate: force || !v.endDate ? dir.endDate || '' : v.endDate };
};

function GroupModalView({ rec, after, onClose }: { rec: Rec | Record<string, never>; after?: (g: Rec) => unknown; onClose: () => void }) {
  const fields = groupFields();
  const [values, setValues] = useState<FormValues>(() => fillDates(initialValues(fields, rec), false));
  const ref = useFirstFocus<HTMLDivElement>();
  const change = (next: FormValues) => setValues(next.directionId !== values.directionId ? fillDates(next, true) : next);

  const afterSave = async (saved: Rec) => {
    if (!rec.id) { // yangi guruh: yo'nalish rejasidagi fanlar avtomatik biriktiriladi
      const dir = by<Rec>('directions', saved.directionId);
      let n = 0;
      for (const p of (dir?.plan || []) as Rec[]) {
        await save('classSubjects', { groupId: saved.id, courseId: p.courseId, salaryCategory: p.salaryCategory || by<Rec>('courses', p.courseId)?.salaryCategory || null, teacherId: p.teacherId || null, hours: p.hours || 2, split: !!p.split, teacherIdB: p.split ? (p.teacherIdB || null) : null, startDate: saved.startDate || null, endDate: saved.endDate || null });
        n++;
      }
      if (n) toast(`${n} ta fan guruhga biriktirildi`, 'ok');
    } else await syncSubjectPeriod(saved);
    await after?.(saved);
  };

  const submit = async () => {
    const d = readValues(fields, values);
    const obj: Record<string, unknown> = { ...rec, ...d };
    delete obj.password;
    const saved = await save<BaseRecord>('groups', obj);
    toast('Saqlandi', 'ok');
    await afterSave(saved as Rec);
    return true;
  };

  return (
    <Modal title={rec.id ? 'Guruhni tahrirlash' : 'Yangi guruh (sinf) ochish'} size="lg" onClose={onClose} onOk={submit}>
      <div ref={ref} className="contents">
        <FormFields fields={fields} values={values} onChange={change} />
        <div className="mt-2 flex gap-2">
          {PRESETS.map(([label, days]) => <Button key={label} size="sm" onClick={() => setValues({ ...values, days })}>{label}</Button>)}
        </div>
      </div>
    </Modal>
  );
}

export function groupModal(rec: Rec | Record<string, never> = {}, after?: (g: Rec) => unknown) {
  openDialog(close => <GroupModalView rec={rec} after={after} onClose={close} />);
}
