// Talaba kartasidan ochiladigan oynalar: guruhdagi holat, akademik qarzdorlik, akademik ta'til
import { by, save } from '@/services/store';
import { toast } from '@/components/common/toast';
import type { FieldDef } from '@/components/common/form/fields';
import { confirmDialog } from '@/components/common/Modal';
import { formModal } from '../../../components/FormModal';
import { op, todayISO, type Rec } from '../../../lib/core';
import { contractModal } from '../../../lib/actions';

type After = () => unknown;

// Guruhdagi holat: Sinov darsidan O'qimoqdaga o'tishda shartnoma so'raladi
export function enrollmentStatusModal(enrId: number, after: After) {
  const en = by<Rec>('enrollments', enrId)!;
  const fields: FieldDef[] = [{ key: 'status', label: 'Holati', type: 'select', options: [{ value: 'Aktiv', label: "O'qimoqda" }, { value: 'Sinov', label: 'Sinov darsida' }] }];
  formModal({
    title: "Holatni o'zgartirish", size: 'sm', fields, rec: en,
    onOk: async nv => {
      if (nv.status === 'Aktiv' && en.status !== 'Aktiv') {
        contractModal({
          studentId: en.studentId, groupId: en.groupId, title: "Sinov darsidan O'qimoqdaga — shartnoma",
          onSave: async c => { await op('activateEnrollment', { enrollmentId: en.id, yearly: c.amount, monthlyPrice: Math.round(Number(c.amount || 0) / 10) }); },
          after,
        });
        return;
      }
      await save('enrollments', { ...en, ...nv });
      after();
    },
  });
}

// Akademik qarzdorlik: fanlar bo'yicha, balansga tegmaydi
export function acadDebtModal(s: Rec, after: After) {
  const F: FieldDef[] = [
    { key: 'courses', label: 'Qarz fanlar', type: 'multi', ref: 'courses', full: true },
    { key: 'note', label: 'Izoh (masalan: qayta topshirish muddati)', type: 'textarea', full: true },
  ];
  formModal({
    title: 'Akademik qarzdorlik', fields: F, rec: s.acadDebt || {},
    intro: <p className="mt-0 text-muted">Fan bo'yicha qarzdorlik. To'lov (balans) bilan bog'liq emas. Hamma fanni olib tashlasangiz, qarzdorlik yopiladi.</p>,
    onOk: async d => { await save('students', { ...s, acadDebt: (d.courses || []).length ? d : null }); toast('Saqlandi', 'ok'); after(); },
  });
}

// Akademik ta'til faqat buyruq asosida
export function leaveModal(s: Rec, after: After) {
  const F: FieldDef[] = [
    { key: 'orderNo', label: 'Buyruq raqami', required: true },
    { key: 'orderDate', label: 'Buyruq sanasi', type: 'date', required: true, default: todayISO() },
    { key: 'until', label: "Ta'til tugash sanasi", type: 'date' },
    { key: 'reason', label: 'Sabab', type: 'textarea', full: true },
  ];
  formModal({
    title: "Akademik ta'til (buyruq)", fields: F, rec: { orderDate: todayISO() },
    onOk: async d => { await save('students', { ...s, leave: d }); toast("Akademik ta'tilga o'tkazildi", 'ok'); after(); },
  });
}

export function leaveEndConfirm(s: Rec, after: After) {
  confirmDialog("O'quvchi akademik ta'tildan qaytariladi", async () => { await save('students', { ...s, leave: null }); toast("Ta'tildan qaytarildi", 'ok'); after(); }, 'Qaytarish');
}
