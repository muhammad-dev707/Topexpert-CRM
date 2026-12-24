// To'lov turlari
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { activeCol, indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'pt', col: 'paymentTypes', title: "To'lov turlari", addLabel: "To'lov turi qo'shish",
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'type', label: 'Turi', type: 'select', options: ['Naqd', 'Naqdsiz'] },
    { key: 'active', label: 'Faol', type: 'checkbox', default: true },
  ],
  cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Turi', key: 'type' }, activeCol],
};

export const PaymentTypesPage = () => <CrudPage cfg={cfg} />;
