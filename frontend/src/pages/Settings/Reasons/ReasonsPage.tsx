// Sabablar: davomat, lidni yo'qotish va guruhdan chiqish sabablari (tablar)
import { CrudPage, type CrudColumn, type CrudConfig } from '@/components/common/CrudPage';
import { ColorDot, indexCol, yesNo } from '@/components/common/cells';
import type { FieldDef } from '@/components/common/form/fields';

const nameColor: FieldDef[] = [{ key: 'name', label: 'Sabab', required: true }, { key: 'color', label: 'Rang', type: 'color' }];
const baseCols: CrudColumn[] = [indexCol, { label: 'Sabab', key: 'name' }, { label: 'Rang', render: r => <ColorDot color={r.color} /> }];

const cfg: CrudConfig = {
  id: 'reasons', title: 'Sabab sozlamalari',
  tabs: [
    {
      key: 'att', label: 'Davomat sabablari', col: 'reasons', rowFilter: r => r.kind === 'attendance', defaults: { kind: 'attendance', color: '#3b82f6' }, addLabel: 'Yangi sabab kiritish',
      fields: [...nameColor, { key: 'affectBalance', label: "Talaba balansiga ta'sir qilsinmi?", type: 'checkbox' }, { key: 'limitTeacherShare', label: "O'qituvchi ulushini cheklash", type: 'checkbox' }],
      cols: [...baseCols, { label: "Balansga ta'sir", render: r => yesNo(r.affectBalance) }, { label: 'Ustoz ulushini cheklash', render: r => yesNo(r.limitTeacherShare) }],
    },
    { key: 'lost', label: "Lidni yo'qotish sabablari", col: 'reasons', rowFilter: r => r.kind === 'lost', defaults: { kind: 'lost', color: '#8b5cf6' }, addLabel: 'Yangi sabab kiritish', fields: nameColor, cols: baseCols },
    { key: 'removal', label: 'Guruhdan chiqish sabablari', col: 'reasons', rowFilter: r => r.kind === 'removal', defaults: { kind: 'removal', color: '#10b981' }, addLabel: 'Yangi sabab kiritish', fields: nameColor, cols: baseCols },
  ],
};

export const ReasonsPage = () => <CrudPage cfg={cfg} />;
