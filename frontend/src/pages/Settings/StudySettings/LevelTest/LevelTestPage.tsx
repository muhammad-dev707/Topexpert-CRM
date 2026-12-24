// Daraja testi
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { activeCol, indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'lt', col: 'levelTests', title: 'Daraja testi', addLabel: "Yangi yo'nalish qo'shish",
  fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }],
  cols: [indexCol, { label: "Yo'nalish", key: 'name' }, { label: 'Havola', render: r => <code>/test/{r.id}</code> }, activeCol],
};

export const LevelTestPage = () => <CrudPage cfg={cfg} />;
