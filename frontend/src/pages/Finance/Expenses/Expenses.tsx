// Xarajatlar va xarajat turlari
import { fdate, money, todayISO } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'expenses', title: 'Xarajatlar', search: r => r.reason || '',
  tabs: [
    {
      key: 'exp', label: "Xarajatlar ro'yhati", col: 'expenses', addLabel: "Yangi xarajat qo'shish",
      fields: [
        { key: 'reason', label: 'Sabab', required: true },
        { key: 'categoryId', label: "Bo'lim", type: 'select', ref: 'expenseCategories', required: true },
        { key: 'amount', label: 'Narx', type: 'money', required: true },
        { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes', required: true },
        { key: 'source', label: 'Qayerdan olinganligi', type: 'select', options: ['kassa', 'hisob'] },
        { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
        { key: 'workerId', label: 'Xodim', type: 'select', ref: 'workers', refLabel: 'fullname' },
      ],
      cols: [
        indexCol,
        { label: 'Sabab', key: 'reason', sort: r => r.reason },
        { label: 'Xarajat turlari', render: r => nameOf('expenseCategories', r.categoryId) },
        { label: 'Sana', sort: r => r.date, render: r => fdate(r.date) },
        { label: 'Narx', num: true, sort: r => r.amount, render: r => <b className="text-bad">{money(r.amount)}</b> },
        { label: 'Hodim', render: r => nameOf('workers', r.workerId, 'fullname') },
        { label: "To'lov usuli", render: r => nameOf('paymentTypes', r.methodId) },
        { label: 'Qayerdan', key: 'source' },
      ],
    },
    {
      key: 'cat', label: 'Xarajat turlari', col: 'expenseCategories', addLabel: "Tur qo'shish",
      fields: [{ key: 'name', label: 'Nomi', required: true }],
      cols: [indexCol, { label: 'Nomi', key: 'name' }],
    },
  ],
  defaults: { date: todayISO(), source: 'kassa' },
};

export const Expenses = () => <CrudPage cfg={cfg} />;
