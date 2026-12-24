// Kassa oynalari: pul olish / qo'yish va bir kassadan boshqasiga o'tkazish
import { save, store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import type { FieldDef } from '@/components/common/form/fields';
import { formModal } from '@/components/common/form/FormModal';

const userId = () => store.user?.id;

export function cashModal(after: () => unknown) {
  const f: FieldDef[] = [
    { key: 'type', label: 'Amal', type: 'select', options: ["Kassaga qo'yildi", 'Kassadan olindi'], required: true },
    { key: 'methodId', label: 'Kassa', type: 'select', ref: 'paymentTypes', required: true },
    { key: 'amount', label: 'Narx', type: 'money', required: true },
    { key: 'reason', label: 'Sabab', type: 'textarea' },
  ];
  formModal({
    title: "Pul olish yoki qo'yish",
    fields: f,
    rec: { methodId: store.data.paymentTypes[0]?.id },
    onOk: async d => { await save('transfers', { ...d, date: todayISO(), workerId: userId() }); await after(); },
  });
}

export function moveModal(after: () => unknown) {
  const f: FieldDef[] = [
    { key: 'from', label: 'Qaysidan', type: 'select', ref: 'paymentTypes', required: true },
    { key: 'to', label: 'Qayerga', type: 'select', ref: 'paymentTypes', required: true },
    { key: 'amount', label: 'Narx', type: 'money', required: true },
    { key: 'reason', label: 'Sabab', type: 'textarea' },
  ];
  formModal({
    title: "Kassadagi pulni hisobga o'tkazish",
    fields: f,
    onOk: async d => {
      if (d.from === d.to) throw new Error("Kassalar har xil bo'lishi kerak");
      const base = { amount: d.amount, reason: d.reason || "Hisobga o'tkazish", date: todayISO(), workerId: userId() };
      await save('transfers', { ...base, type: 'Kassadan olindi', methodId: d.from });
      await save('transfers', { ...base, type: "Kassaga qo'yildi", methodId: d.to });
      await after();
    },
  });
}
