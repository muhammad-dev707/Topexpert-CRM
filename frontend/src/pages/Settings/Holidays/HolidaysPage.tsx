// Bayram va dam olish kunlari
import { fdate } from '@/utils/formatters';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol, yesNo } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'holidays', col: 'holidays', title: 'Bayram va dam olish kunlari', addLabel: "Dam olish qo'shish", search: r => r.name,
  headExtra: () => <span className="text-small text-muted">Eslatma: bu kunlarda dars bo'lmaydi — dars jadvali va davomatga kirmaydi</span>,
  fields: [
    { key: 'name', label: 'Nomi', required: true },
    { key: 'date', label: 'Boshlanish sanasi', type: 'date', required: true },
    { key: 'to', label: "Tugash sanasi (bir kun bo'lsa bo'sh qoldiring)", type: 'date' },
    { key: 'affectBalance', label: "Balansga ta'sir qilsinmi", type: 'checkbox' },
  ],
  cols: [
    indexCol,
    { label: 'Nomi', key: 'name' },
    { label: 'Sana', sort: r => r.date, render: r => (r.to && r.to !== r.date ? `${fdate(r.date)} — ${fdate(r.to)}` : fdate(r.date)) },
    { label: "Balansga ta'siri", render: r => yesNo(r.affectBalance) },
  ],
};

export const HolidaysPage = () => <CrudPage cfg={cfg} />;
