// Xonalar va ularning haftalik dars jadvalidagi bandligi
import { store } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'rooms', col: 'rooms', title: 'Xonalar', addLabel: "Xona qo'shish", search: r => r.name,
  fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'capacity', label: "Xona sig'imi", type: 'number', required: true }],
  cols: [
    indexCol,
    { label: 'Nomi', key: 'name' },
    { label: "Sig'im", key: 'capacity' },
    {
      label: 'Dars jadvalida (haftalik)',
      render: r => {
        const n = ((store.data.timetable || []) as Record<string, any>[]).filter(t => !t.date && !t.to && t.roomId === r.id).length;
        return n ? `${n} ta dars` : <span className="text-muted">—</span>;
      },
    },
  ],
};

export const RoomsPage = () => <CrudPage cfg={cfg} />;
