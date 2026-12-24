// Ustama va KPI
import { nameOf } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'kpi', col: 'kpi', title: 'Ustama va KPI', addLabel: "KPI qo'shish", search: r => r.name,
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'roleId', label: 'Lavozim', type: 'select', ref: 'roles' },
    { key: 'kind', label: 'Turi', type: 'select', options: ['Foiz (ustama)', 'Summa (KPI)'] },
    { key: 'value', label: 'Qiymati', type: 'number' },
    { key: 'condition', label: 'Shart', type: 'textarea' },
  ],
  cols: [indexCol, { label: 'Nomi', key: 'name' }, { label: 'Lavozim', render: r => nameOf('roles', r.roleId) }, { label: 'Turi', key: 'kind' }, { label: 'Qiymat', key: 'value' }, { label: 'Shart', key: 'condition' }],
};

export const Kpi = () => <CrudPage cfg={cfg} />;
