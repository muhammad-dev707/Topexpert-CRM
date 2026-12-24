// Yo'nalish qo'shish / tahrirlash: 1) nomi, 2) o'qish boshlanish va tugash sanasi, 3) yillik to'lov summasi.
// Sanalar o'zgarsa — yo'nalishga ergashgan guruhlar va ularning fanlari sanasi ham yangilanadi.
import { save, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import type { FieldDef } from '@/components/common/form/fields';
import { formModal } from '../../components/FormModal';
import type { Rec } from '../../lib/core';
import { syncSubjectPeriod } from '../../Groups/components/GroupModal';

const dirFields = (): FieldDef[] => [
  { key: 'name', label: "1. Yo'nalish nomi", required: true, placeholder: 'Masalan: Aniq fanlar', full: true },
  { key: 'startDate', label: "2. O'qish boshlanish sanasi", type: 'date', required: true },
  { key: 'endDate', label: "O'qish tugash sanasi", type: 'date', required: true },
  { key: 'price', label: "3. Yillik to'lov summasi (so'm) — 10 oyga bo'linadi: oylik = yillik / 10", type: 'money', required: true, full: true },
];

export function directionModal(rec: Partial<Rec> = {}, after?: () => unknown) {
  formModal({
    title: rec.id ? "Yo'nalishni tahrirlash" : "Yangi yo'nalish",
    size: 'lg',
    fields: dirFields(),
    rec,
    onOk: async d => {
      if (!d.startDate || !d.endDate) throw new Error("O'qish boshlanish va tugash sanasini kiriting");
      if (d.endDate <= d.startDate) throw new Error("Tugash sanasi boshlanish sanasidan keyin bo'lishi kerak");
      if (!(Number(d.price) > 0)) throw new Error("To'lov summasini kiriting");
      const saved = await save<Rec>('directions', { ...rec, ...d, price: Number(d.price), plan: rec.plan || [] });
      let n = 0;
      if (rec.id && (rec.startDate !== d.startDate || rec.endDate !== d.endDate)) {
        for (const g of (store.data.groups as Rec[]).filter(x => x.directionId === saved.id)) {
          const follows = (!g.startDate || g.startDate === rec.startDate) && (!g.endDate || g.endDate === rec.endDate);
          if (!follows) continue;
          const ng = await save<Rec>('groups', { ...g, startDate: d.startDate, endDate: d.endDate });
          await syncSubjectPeriod(ng); n++;
        }
      }
      toast(n ? `Saqlandi. ${n} ta guruh va ularning fanlari sanasi yangilandi` : 'Saqlandi', 'ok');
      await after?.();
    },
  });
}
