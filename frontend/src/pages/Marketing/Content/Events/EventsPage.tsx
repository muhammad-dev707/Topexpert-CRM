// Tadbirlar
import { fdate, money } from '@/utils/formatters';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'events', col: 'events', title: 'Tadbirlar', addLabel: "Tadbir qo'shish",
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'date', label: 'Sana', type: 'date' },
    { key: 'seats', label: "O'rinlar soni", type: 'number' },
    { key: 'price', label: 'Narx', type: 'number' },
    { key: 'about', label: 'Tadbir haqida', type: 'textarea' },
  ],
  cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Sana', render: r => fdate(r.date) }, { label: "O'rinlar", key: 'seats' }, { label: 'Narx', render: r => money(r.price) }, { label: 'Tavsif', key: 'about' }],
};

export const EventsPage = () => <CrudPage cfg={cfg} />;
