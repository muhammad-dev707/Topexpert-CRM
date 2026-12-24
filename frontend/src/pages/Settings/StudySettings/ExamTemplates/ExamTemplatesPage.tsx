// Imtihon shablonlari
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { activeCol, indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'et', col: 'examTemplates', title: 'Imtihon shablonlar', addLabel: 'Imtihon shablon yaratish',
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'passScore', label: "O'tish bali", type: 'number' },
    { key: 'coins', label: 'Tangalar', type: 'number' },
    { key: 'totalScore', label: 'Umumiy bal', type: 'number' },
    { key: 'active', label: 'Faol', type: 'checkbox', default: true },
  ],
  cols: [indexCol, { label: 'Nomi', key: 'name' }, activeCol, { label: "O'tish bali", key: 'passScore' }, { label: 'Tangalar', key: 'coins' }, { label: 'Umumiy bal', key: 'totalScore' }],
};

export const ExamTemplatesPage = () => <CrudPage cfg={cfg} />;
