// Chegirma muddatlari, oy nomi va chegirmani bekor qilish (talaba va guruh sahifalari uchun umumiy)
import { MONTHS } from '@/utils/constants';
import { op } from '@/services/store';
import { toast } from '@/components/common/toast';
import { confirmDialog } from '@/components/common/Modal';

export type Period = 'month' | 'semester' | 'year';
export const PERIODS: Record<Period, string> = { month: 'Oylik (bir oy)', semester: 'Semestr tugaguncha', year: "Yillik (o'quv yili oxirigacha)" };

// «2026-09» → «Sen 2026»
export const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;

// Chegirmani bekor qilish: tasdiqlangach server balansni tuzatadi
export function removeDiscount(id: number, after?: () => unknown) {
  confirmDialog(
    "Chegirma bekor qilinadi: o'tgan oylar uchun berilgan summa balansdan qaytarib olinadi, keyingi oylar to'liq narxda yechiladi",
    async () => {
      await op('removeDiscount', { id });
      toast('Chegirma bekor qilindi', 'ok');
      await after?.();
    },
  );
}
