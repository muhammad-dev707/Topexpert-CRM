// Qo'shimcha daromadlar va mahsulotlar
import { fdate, money, todayISO } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'incomes', col: 'incomes', title: "Qo'shimcha daromadlar", addLabel: "Yangi daromad qo'shish", search: r => (r.product || '') + (r.buyer || ''),
  tabs: [
    {
      key: 'inc', label: 'Daromadlar', col: 'incomes', title: "Qo'shimcha daromadlar", addLabel: "Yangi daromad qo'shish",
      fields: [
        { key: 'product', label: 'Mahsulot / xizmat', required: true },
        { key: 'amount', label: 'Narx', type: 'money', required: true },
        { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes' },
        { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
        { key: 'buyer', label: 'Xaridor FISH' },
        { key: 'note', label: 'Izoh', type: 'textarea' },
      ],
      cols: [
        indexCol,
        { label: 'Mahsulot', key: 'product', sort: r => r.product },
        { label: 'Narx', num: true, sort: r => r.amount, render: r => money(r.amount) },
        { label: 'Sana', sort: r => r.date, render: r => fdate(r.date) },
        { label: "To'lov usuli", render: r => nameOf('paymentTypes', r.methodId) },
        { label: 'Xaridor', key: 'buyer' },
        { label: 'Izoh', key: 'note' },
      ],
    },
    {
      key: 'prod', label: 'Mahsulotlar', col: 'products', title: 'Mahsulotlar', addLabel: "Yangi mahsulot qo'shish",
      fields: [
        { key: 'name', label: 'Nomi', required: true },
        { key: 'price', label: 'Narx', type: 'money', required: true },
        { key: 'coins', label: 'Tanga narxi', type: 'number' },
      ],
      cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Narx', num: true, render: r => money(r.price) }, { label: 'Tanga', key: 'coins' }],
    },
  ],
  defaults: { date: todayISO() },
};

export const Incomes = () => <CrudPage cfg={cfg} />;
