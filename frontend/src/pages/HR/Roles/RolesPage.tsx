// Lavozimlar va ularning ruxsatlari
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol, tags } from '@/components/common/cells';
import { DEPARTMENTS } from '../Staff/staff';

export const PERMS: [key: string, label: string][] = [
  ['students', "Talabalar bo'limi"], ['groups', "Guruhlar bo'limi"], ['teachers', "O'qituvchilar bo'limi"], ['finance', "Moliya bo'limi"],
  ['lids', "Lidlar bo'limi"], ['reports', "Hisobotlar bo'limi"], ['settings', "Sozlamalar bo'limi"], ['archive', "Arxiv bo'limi"],
  ['salary', "Ish haqi hisob-kitobi (o'qituvchilar oyligi)"], ['ceo', 'Super admin — parollar, xodimlar, lavozimlar, sozlamalar, zaxira nusxa (faqat bosh rahbar)'],
];

const cfg: CrudConfig = {
  id: 'roles', col: 'roles', title: "Lavozimlar ro'yhati", addLabel: "Lavozim qo'shish", search: r => r.name, modalSize: 'lg',
  fields: [
    { key: 'name', label: 'Lavozim nomi', required: true },
    { key: 'department', label: "Bo'limi (xodim qo'shishda shu bo'lim tanlansa chiqadi)", type: 'select', options: DEPARTMENTS, placeholder: "Bo'limni tanlang" },
    { key: 'permissions', label: 'Ruhsatlarni tanlash', type: 'multi', options: PERMS.map(([value, label]) => ({ value, label })) },
  ],
  filters: [{ key: 'dept', label: "Bo'lim bo'yicha", options: DEPARTMENTS, test: (r, v) => r.department === v }],
  cols: [
    indexCol,
    { label: 'Lavozim', key: 'name', sort: r => r.name },
    { label: "Bo'lim", render: r => r.department || '—' },
    { label: 'Ruhsatlar', render: r => tags((r.permissions || []).map((p: string) => (PERMS.find(x => x[0] === p) || [, p])[1] as string)) },
  ],
};

export const RolesPage = () => <CrudPage cfg={cfg} />;
