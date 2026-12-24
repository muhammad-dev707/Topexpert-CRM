// SMS shablonlari
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { activeCol, indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'smst', col: 'smsTemplates', title: 'SMS shablonlar', addLabel: 'Shablon yaratish', search: r => r.name,
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'text', label: 'SMS', type: 'textarea', required: true },
    { key: 'active', label: 'Faol', type: 'checkbox', default: true },
  ],
  cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Izoh', key: 'text' }, activeCol],
};

export const SmsTemplatesPage = () => <CrudPage cfg={cfg} />;
