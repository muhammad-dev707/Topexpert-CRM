// Avtomatik SMS
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { activeCol, indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'asms', col: 'autoSms', title: 'Avto SMS', addLabel: "Yangi avto sms qo'shish",
  fields: [
    { key: 'type', label: 'Turi', type: 'select', options: ["To'lov kuni", "Tug'ilgan kun", 'Dars eslatmasi', 'Qarzdorlik'] },
    { key: 'sendDay', label: "Jo'natilish sanasi (oyning kuni)", type: 'number' },
    { key: 'text', label: 'SMS xabarnoma', type: 'textarea', required: true },
    { key: 'active', label: 'Faol', type: 'checkbox', default: true },
  ],
  cols: [indexCol, { label: 'Turi', key: 'type' }, { label: 'Kun', key: 'sendDay' }, { label: 'Xabar', key: 'text' }, activeCol],
};

export const AutoSmsPage = () => <CrudPage cfg={cfg} />;
