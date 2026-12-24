// Daraja testi
import { CrudPage, type CrudConfig } from '@/shared/ui/CrudPage';
import { activeCol, indexCol } from '@/shared/ui/cells';

const cfg: CrudConfig = {
  id: 'lt', col: 'levelTests', title: 'Daraja testi', addLabel: "Yangi yo'nalish qo'shish",
  fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }],
  cols: [indexCol, { label: "Yo'nalish", key: 'name' }, { label: 'Havola', render: r => <code>/test/{r.id}</code> }, activeCol],
};

export const LevelTestPage = () => <CrudPage cfg={cfg} />;
