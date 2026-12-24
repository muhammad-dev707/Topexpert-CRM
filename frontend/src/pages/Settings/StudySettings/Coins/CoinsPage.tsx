// Ballar va tangalar: baholash sabablari
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';

const cfg: CrudConfig = {
  id: 'coins', title: 'Baholash tizimi',
  tabs: [{
    key: 'r', label: 'Sabablar', col: 'coinReasons', addLabel: 'Yangi sabab kiritish',
    fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'coins', label: 'Tangalar', type: 'number' }, { key: 'crystals', label: 'Kristall', type: 'number' }],
    cols: [{ label: 'Sabab', key: 'name' }, { label: 'Tangalar', key: 'coins' }, { label: 'Kristall', key: 'crystals' }],
  }],
};

export const CoinsPage = () => <CrudPage cfg={cfg} />;
