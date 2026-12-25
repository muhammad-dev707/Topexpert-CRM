// «Yangi qo'shish» (bonus yoki jarima) oynasi — Ish haqi sahifasidan ochiladi. Jarima summasi manfiy saqlanadi.
import { save } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import { formModal } from '@/components/common/form/FormModal';
import { bonusFields } from '../bonusFields';

export function bonusModal(after?: () => unknown) {
  formModal({
    title: "Yangi qo'shish",
    fields: bonusFields(),
    rec: { date: todayISO() },
    onOk: async d => {
      if (!d.workerId && !d.teacherId) throw new Error("Xodim yoki o'qituvchini tanlang");
      const amount = Number(d.amount);
      await save('bonuses', { ...d, amount: d.kind === 'jarima' ? -Math.abs(amount) : Math.abs(amount) });
      await after?.();
    },
  });
}
