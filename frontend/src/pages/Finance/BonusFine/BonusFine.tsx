// Bonus va jarimalar, bonus turlari
import { fdate, money, todayISO } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';
import { bonusFields } from './bonusFields';

const cfg: CrudConfig = {
  id: 'bonusfine', title: 'Bonus va jarimalar', search: r => r.note || r.name || '',
  tabs: [
    {
      key: 'b', label: 'Bonus va jarimalar', col: 'bonuses', addLabel: "Yangi qo'shish", noEdit: false,
      fields: bonusFields(),
      cols: [
        indexCol,
        { label: 'Sana', render: r => fdate(r.date) },
        { label: 'Turi', render: r => <Badge tone={r.kind === 'jarima' ? 'bad' : 'ok'}>{r.kind || ''}</Badge> },
        { label: 'Xodim', render: r => (r.teacherId ? `${nameOf('teachers', r.teacherId, 'fullname')} (o'qituvchi)` : nameOf('workers', r.workerId, 'fullname')) },
        { label: 'Summa', num: true, render: r => money(r.amount) },
        { label: 'Izoh', key: 'note' },
      ],
    },
    {
      key: 't', label: 'Turlar', col: 'bonusTypes', addLabel: "Tur qo'shish",
      fields: [
        { key: 'name', label: 'Nomi', required: true },
        { key: 'valueType', label: 'Qiymat turi', type: 'select', options: ['Summa', 'Foiz'] },
        { key: 'value', label: "Summa (so'm)", type: 'number' },
      ],
      cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Qiymat turi', key: 'valueType' }, { label: 'Qiymat', render: r => money(r.value) }],
    },
  ],
  defaults: { date: todayISO() },
};

export const BonusFine = () => <CrudPage cfg={cfg} />;
