// Kutubxona
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { activeCol, indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'lib', col: 'books', title: 'Kutubxona', addLabel: 'Kitob yaratish', search: r => r.name,
  fields: [
    { key: 'type', label: 'Turi', type: 'select', options: ['Kitob', 'Audio', 'Video'] },
    { key: 'name', label: 'Nomi', required: true },
    { key: 'note', label: 'Izoh', type: 'textarea' },
    { key: 'active', label: 'Faol', type: 'checkbox', default: true },
  ],
  cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Turi', key: 'type' }, activeCol, { label: 'Izoh', key: 'note' }],
};

export const LibraryPage = () => <CrudPage cfg={cfg} />;
