// Modullar
import { money } from '@/shared/legacy';
import { CrudPage, type CrudConfig } from '@/shared/ui/CrudPage';
import { indexCol } from '@/shared/ui/cells';

const cfg: CrudConfig = {
  id: 'mod', col: 'modules', title: 'Modullar', addLabel: "Modul qo'shish",
  fields: [
    { key: 'name', label: 'Modul nomi', required: true },
    { key: 'categories', label: 'Kategoriyalar soni', type: 'number' },
    { key: 'price', label: 'Marketdagi narxi', type: 'number' },
  ],
  cols: [indexCol, { label: 'Modul nomi', key: 'name' }, { label: 'Kategoriyalar soni', key: 'categories' }, { label: 'Market narxi', render: r => (r.price ? money(r.price) : '—') }],
};

export const ModulesPage = () => <CrudPage cfg={cfg} />;
