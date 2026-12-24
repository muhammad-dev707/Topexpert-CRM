// «Yangi qo'shish» (bonus yoki jarima) oynasi — Ish haqi sahifasidan ochiladi. Jarima summasi manfiy saqlanadi.
import { save, todayISO } from '@/shared/legacy';
import { formModal } from '@/shared/ui/form/FormModal';
import { bonusFields } from '../bonusFields';

export function bonusModal(after?: () => unknown) {
  formModal({
    title: "Yangi qo'shish",
    fields: bonusFields(),
    rec: { date: todayISO() },
    onOk: async d => {
      const amount = Number(d.amount);
      await save('bonuses', { ...d, amount: d.kind === 'jarima' ? -Math.abs(amount) : Math.abs(amount) });
      await after?.();
    },
  });
}
