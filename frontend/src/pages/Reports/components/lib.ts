// Hisobotlar uchun umumiy hisob-kitoblar
import { MONTHS } from '@/utils/constants';
import { store } from '@/services/store';
import type { Row } from './ReportPage';

// Kolleksiya (yozuvlar ro'yxati)
export const list = (col: string): Row[] => (store.data[col] || []) as Row[];

// Oxirgi n oy (joriy oy bilan): { key: 'YYYY-MM', label: 'Dek' }
export const monthsBack = (n: number) => {
  const out: { key: string; label: string }[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push({ key: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`, label: MONTHS[x.getMonth()] });
  }
  return out;
};
export const inMonth = (d: unknown, key: string) => String(d || '').slice(0, 7) === key;

// O'quvchining baholari (yangisi birinchi)
export const gradesOf = (sid: number) => list('grades').filter(a => a.studentId === sid && a.grade).sort((a, b) => b.date.localeCompare(a.date));

// Sana-vaqt: «2026-12-20 10:00»
export const dateTime = (d: unknown) => String(d).slice(0, 16).replace('T', ' ');
