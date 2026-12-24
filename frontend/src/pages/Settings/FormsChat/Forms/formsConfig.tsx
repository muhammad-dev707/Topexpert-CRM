// Formalar (lid, oddiy, o'qituvchi, xodim) — bitta «forms» kolleksiyasi, turi bo'yicha ajratiladi.
// Marketing bo'limidagi «Lid formalar» ham shu sozlamadan foydalanadi.
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';
import type { FieldDef } from '@/components/common/form/fields';

const fields: FieldDef[] = [
  { key: 'name', label: 'Forma nomi', required: true },
  { key: 'title', label: 'Sarlavha' },
  { key: 'bg', label: 'Fon rangi', type: 'color' },
  { key: 'thanks', label: 'Tasdiqlash matni', type: 'textarea' },
  { key: 'thanks2', label: "Tasdiqlash matniga qo'shimcha" },
  { key: 'tg', label: 'Telegram' },
  { key: 'ig', label: 'Instagram' },
  { key: 'yt', label: 'Youtube' },
  { key: 'fb', label: 'Facebook' },
];

export type FormKind = 'simple' | 'lid' | 'teacher' | 'worker';

const formConfig = (id: FormKind, title: string): CrudConfig => ({
  id, col: 'forms', title, addLabel: "Forma qo'shish", rowFilter: r => (r.kind || 'lid') === id, defaults: { kind: id }, fields,
  cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Sarlavha', key: 'title' }],
});

export const formsPage = (id: FormKind, title: string) => {
  const cfg = formConfig(id, title);
  return () => <CrudPage cfg={cfg} />;
};
