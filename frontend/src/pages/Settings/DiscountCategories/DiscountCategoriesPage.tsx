// Chegirma turlari
import { fdate, money } from '@/utils/formatters';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol, yesNo } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'dc', col: 'discountCategories', title: 'Chegirma turlari', addLabel: "Chegirma kategoriyasi qo'shish",
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'amount', label: 'Summa', type: 'number', required: true },
    { key: 'affectTeacher', label: "Chegirma o'qituvchi ulushiga ta'sir qiladimi?", type: 'checkbox' },
  ],
  cols: [
    indexCol,
    { label: 'Nomi', key: 'name' },
    { label: 'Summa', num: true, render: r => money(r.amount) },
    { label: "O'qituvchi ulushiga ta'sir", render: r => yesNo(r.affectTeacher) },
    { label: 'Sana', render: r => fdate(r._createdAt) },
  ],
};

export const DiscountCategoriesPage = () => <CrudPage cfg={cfg} />;
