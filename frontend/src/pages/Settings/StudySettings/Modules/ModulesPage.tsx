// Modullar
import { money } from '@/utils/formatters';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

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
