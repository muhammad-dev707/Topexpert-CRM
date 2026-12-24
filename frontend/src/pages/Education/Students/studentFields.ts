// Talaba formasi maydonlari va saqlashdan oldingi tekshiruv (Lidlar va boshqa bo'limlar ham ishlatadi)
import { REGIONS } from '@/pages/HR/Staff/staff';
import { store } from '@/services/store';
import type { FieldDef } from '@/components/common/form/fields';

const NATIONS = ["O'zbek", 'Qoraqalpoq', 'Qozoq', 'Tojik', "Qirg'iz", 'Turkman', 'Rus', 'Tatar', 'Koreys', 'Boshqa'];

export const studentFields = (): FieldDef[] => [
  // Tartib foydalanuvchi belgilagan (2026-12-14)
  { key: 'fullname', label: 'F.I.O', required: true },
  { key: 'pinfl', label: 'PNFL (JSHSHIR)', placeholder: '14 ta raqam', required: true },
  { key: 'phone', label: "Telefon raqam (o'quvchiniki)", type: 'tel', required: true },
  { key: 'passport', label: 'Passport / Metrika seriya va raqami', placeholder: 'AA1234567 yoki I-TN1234567', required: true },
  { key: 'birth', label: "Tug'ilgan sana", type: 'date', required: true },
  { key: 'gender', label: 'Jinsi', type: 'select', options: ['Erkak', 'Ayol'] },
  { key: 'father', label: 'Ota F.I.O' },
  { key: 'parentPhone', label: 'Ota telefon raqami', type: 'tel', required: true },
  { key: 'mother', label: 'Ona F.I.O' },
  { key: 'motherPhone', label: 'Ona telefon raqami', type: 'tel', required: true },
  { key: 'telegram', label: "O'quvchining Telegrami", placeholder: '@username' },
  { type: 'section', key: '_sdoc', label: "Hujjat bo'yicha (doimiy ro'yxatdagi manzil)" },
  { key: 'nation', label: 'Millati', type: 'select', options: NATIONS, placeholder: 'Millatini tanlang' },
  { key: 'region', label: 'Viloyat', type: 'select', options: REGIONS, placeholder: 'Viloyatni tanlang' },
  { key: 'district', label: 'Tuman', type: 'district', regionKey: 'region', placeholder: 'Avval viloyatni tanlang' },
  { key: 'mahalla', label: 'Mahalla', placeholder: 'Mahalla nomi' },
  { key: 'address', label: 'Manzil', full: true, placeholder: "Ko'cha, uy raqami" },
  { type: 'section', key: '_scur', label: 'Hozirgi yashash joyi' },
  { key: 'curRegion', label: 'Hozirgi viloyat', type: 'select', options: REGIONS, placeholder: 'Viloyatni tanlang' },
  { key: 'curDistrict', label: 'Hozirgi tuman', type: 'district', regionKey: 'curRegion', placeholder: 'Avval viloyatni tanlang' },
  { key: 'curAddress', label: 'Hozirgi yashash manzili', full: true, placeholder: "Ko'cha, uy raqami" },
  { key: 'school', label: 'Bitirgan maktabi', full: true, placeholder: 'Masalan: Chilonzor tumani 45-maktab' },
  { type: 'section', key: '_soth', label: 'Boshqa' },
  { key: 'note', label: 'Izoh', type: 'textarea' },
  { key: 'tags', label: "Teg (Texnik bo'lim → Teglar)", type: 'multi', ref: 'tags', filter: t => t.type === 'Talaba' },
];

// JSHSHIR va passportni tekshirish va tozalash
export const studentTransform = (d: Record<string, unknown>): Record<string, unknown> => {
  const pinfl = String(d.pinfl || '').replace(/\D/g, '');
  if (pinfl && pinfl.length !== 14) throw new Error("JSHSHIR 14 ta raqamdan iborat bo'lishi kerak");
  const passport = String(d.passport || '').replace(/\s/g, '').toUpperCase();
  // Passport: AA1234567; Metrika: I-TN1234567 (rim raqami - 2 harf + 7 raqam)
  if (passport && !/^[A-Z]{2}\d{7}$/.test(passport) && !/^[IVX]{1,4}-?[A-Z]{2}\d{7}$/.test(passport)) throw new Error('Passport (AA1234567) yoki metrika (I-TN1234567) formatida yozing');
  if (pinfl && (store.data.students || []).some(s => s.pinfl === pinfl && s.id !== d.id)) throw new Error('Bu JSHSHIR bilan talaba allaqachon bor');
  return { ...d, pinfl, passport };
};
