// Bonus / jarima maydonlari (bo'lim sahifasi va «Yangi bonus qo'shish» oynasi uchun umumiy)
import { todayISO } from '@/shared/legacy';
import type { FieldDef } from '@/shared/ui/form/fields';

export const bonusFields = (): FieldDef[] => [
  { key: 'kind', label: 'Turi', type: 'select', options: ['bonus', 'jarima'], required: true },
  { key: 'workerId', label: 'Xodim', type: 'select', ref: 'workers', refLabel: 'fullname', required: true },
  { key: 'amount', label: 'Summa', type: 'money', required: true },
  { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
  { key: 'note', label: 'Izoh', type: 'textarea' },
];
