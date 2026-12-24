// Teglar
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { Tag } from '@/components/common/Badge';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'tags', col: 'tags', title: 'Teglar', addLabel: "Teg qo'shish", search: r => r.name,
  fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'type', label: "Bo'limni tanlang", type: 'select', options: ['Talaba', 'Lid', "O'qituvchi"] }],
  cols: [indexCol, { label: 'Nomi', render: r => <Tag>{r.name}</Tag> }, { label: 'Turi', key: 'type' }],
};

export const TagsPage = () => <CrudPage cfg={cfg} />;
