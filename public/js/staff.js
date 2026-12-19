// Xodim va o'qituvchi formasi (umumiy): Shaxsiy ma'lumotlar + Xodim ma'lumotlari
export const REGIONS = ['Toshkent shahri', 'Toshkent viloyati', "Andijon viloyati", "Buxoro viloyati", "Farg'ona viloyati", "Jizzax viloyati", "Xorazm viloyati", "Namangan viloyati", "Navoiy viloyati", "Qashqadaryo viloyati", "Samarqand viloyati", "Sirdaryo viloyati", "Surxondaryo viloyati", "Qoraqalpog'iston Respublikasi"];
export const NATIONS = ["O'zbek", 'Rus', 'Qozoq', 'Tojik', "Qoraqalpoq", 'Qirg\'iz', 'Turkman', 'Tatar', 'Koreys', 'Boshqa'];
export const CITIZENSHIP = ["O'zbekiston Respublikasi", 'Fuqaroligi yo\'q', 'Boshqa davlat'];
export const DEPARTMENTS = ['Boshqaruv', 'Moliya', "Sotuv bo'limi", "Marketing bo'limi", "O'quv bo'limi", "HR bo'limi", "Texnik bo'lim"];
export const POSITIONS = ['Direktor', "Direktor o'rinbosari", "O'qituvchi", 'Metodist', 'Kurator', 'Bosh buxgalter', 'Buxgalter', 'Kassir', 'Menejer', 'Administrator', 'HR mutaxassisi', 'Marketolog', 'Texnik xodim', 'Boshqa'];
export const WORK_FORMS = ['Asosiy ish joyi', "O'rindoshlik (ichki)", "O'rindoshlik (tashqi)", 'Soatbay'];
export const RATES = ['0.25', '0.5', '0.75', '1', '1.25', '1.5'];

export const staffFields = kind => [
  { type: 'section', key: '_s1', label: "Shaxsiy ma'lumotlar" },
  { key: 'pinfl', label: 'PINFL (JSHSHIR)', placeholder: '14 ta raqam' },
  { key: 'passport', label: 'Passport seriya va raqami', placeholder: 'AA1234567' },
  { key: 'birth', label: "Tug'ilgan sana", type: 'date' },
  { key: 'lastName', label: 'Familiya', required: true },
  { key: 'firstName', label: 'Ism', required: true },
  { key: 'middleName', label: 'Otasining ismi' },
  { key: 'nation', label: 'Millati', type: 'select', options: NATIONS, placeholder: 'Millatni tanlang' },
  { key: 'citizenship', label: 'Fuqarolik', type: 'select', options: CITIZENSHIP, placeholder: 'Fuqarolikni tanlang' },
  { key: 'region', label: 'Viloyat', type: 'select', options: REGIONS, placeholder: 'Viloyatni tanlang' },
  { key: 'district', label: 'Tuman' },
  { key: 'mahalla', label: 'Mahalla' },
  { key: 'gender', label: 'Jinsi', type: 'select', options: ['Erkak', 'Ayol'] },
  { key: 'address', label: 'Manzil', full: true },
  { type: 'section', key: '_s2', label: "Xodim ma'lumotlari" },
  { key: 'phone', label: 'Telefon raqami', type: 'tel', required: true, placeholder: '+998 (__) ___ __ __' },
  { key: 'department', label: "Bo'limi", type: 'select', options: DEPARTMENTS, required: true, placeholder: "Bo'limni tanlang" },
  { key: 'position', label: 'Lavozimi', type: 'select', options: POSITIONS, required: true },
  { key: 'workForm', label: 'Mehnat shakli', type: 'select', options: WORK_FORMS, required: true, placeholder: 'Mehnat shaklini tanlang' },
  { key: 'rate', label: 'Mehnat stavkasi', type: 'select', options: RATES, required: true, placeholder: 'Mehnat stavkasini tanlang' },
  { key: 'roleIds', label: 'Rollar (tizimdagi ruxsatlar)', type: 'multi', ref: 'roles', required: kind === 'worker' },
  { type: 'section', key: '_s3', label: 'Tizim va ish haqi' },
  { key: 'password', label: 'Parol (yangi)', type: 'password', placeholder: "Bo'sh qoldirsangiz o'zgarmaydi" },
  { key: 'salary', label: kind === 'teacher' ? 'Ish haqi (foiz yoki summa)' : 'Ish haqi', type: 'number' },
  { key: 'salaryType', label: 'Maosh turi', type: 'select', options: kind === 'teacher' ? ['Foiz', 'Oylik', 'Har dars uchun'] : ['Oylik', 'Foiz', 'Soatbay'] },
  ...(kind === 'teacher' ? [{ key: 'tgChatId', label: 'Telegram chat ID' }] : []),
  { key: 'note', label: 'Izoh', type: 'textarea' },
];

// eski yozuvlar: fullname bo'lsa, familiya/ism/otasining ismi ga bo'lib ko'rsatamiz
export function staffPrefill(rec = {}, kind) {
  const r = { ...rec };
  if (!r.firstName && r.fullname) { const [l = '', f = '', ...m] = String(r.fullname).trim().split(/\s+/); Object.assign(r, { lastName: l, firstName: f, middleName: m.join(' ') }); }
  if (!r.roleIds && r.roleId) r.roleIds = [r.roleId];
  if (!r.position && kind === 'teacher') r.position = "O'qituvchi";
  if (!r.department && kind === 'teacher') r.department = "O'quv bo'limi";
  return r;
}
export function staffTransform(d) {
  if (d.pinfl && !/^\d{14}$/.test(String(d.pinfl).trim())) throw new Error('PINFL 14 ta raqamdan iborat bo\'lishi kerak');
  d.fullname = [d.lastName, d.firstName, d.middleName].map(x => String(x || '').trim()).filter(Boolean).join(' ');
  d.roleId = (d.roleIds || [])[0] || null; // ruxsatlar uchun asosiy rol
  return d;
}
