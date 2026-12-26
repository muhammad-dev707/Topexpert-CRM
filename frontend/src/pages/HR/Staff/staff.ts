import { branchList } from '@/utils/helpers';
import { store } from '@/services/store';
import type { FieldDef } from '@/components/common/form/fields';
// Xodim va o'qituvchi formasi (umumiy): Shaxsiy ma'lumotlar + Xodim ma'lumotlari
export const REGIONS = ['Toshkent shahri', 'Toshkent viloyati', "Andijon viloyati", "Buxoro viloyati", "Farg'ona viloyati", "Jizzax viloyati", "Xorazm viloyati", "Namangan viloyati", "Navoiy viloyati", "Qashqadaryo viloyati", "Samarqand viloyati", "Sirdaryo viloyati", "Surxondaryo viloyati", "Qoraqalpog'iston Respublikasi"];
export const NATIONS = ["O'zbek", 'Rus', 'Qozoq', 'Tojik', "Qoraqalpoq", 'Qirg\'iz', 'Turkman', 'Tatar', 'Koreys', 'Boshqa'];
export const CITIZENSHIP = ["O'zbekiston Respublikasi", 'Fuqaroligi yo\'q', 'Boshqa davlat'];
export const DEPARTMENTS = ['Boshqaruv', 'Moliya', "Sotuv bo'limi", "Marketing bo'limi", "O'quv bo'limi", "HR bo'limi", "Texnik bo'lim"];
export const POSITIONS = ['Super admin', 'Direktor', "Direktor o'rinbosari", "O'qituvchi", 'Metodist', 'Kurator', 'Bosh buxgalter', 'Buxgalter', 'Kassir', 'Menejer', 'Administrator', 'HR mutaxassisi', 'Marketolog', 'Texnik xodim', 'Boshqa'];
// Bo'lim → shu bo'limga mos lavozimlar («Lavozimlar» sahifasida bo'limi ko'rsatilgan lavozimlar ham qo'shiladi)
export const DEPT_POSITIONS: Record<string, string[]> = {
  'Boshqaruv': ['Super admin', 'Direktor', "Direktor o'rinbosari", 'Administrator'],
  'Moliya': ['Bosh buxgalter', 'Buxgalter', 'Kassir'],
  "Sotuv bo'limi": ['Menejer', 'Administrator'],
  "Marketing bo'limi": ['Marketolog', 'Menejer'],
  "O'quv bo'limi": ["O'qituvchi", 'Metodist', 'Kurator'],
  "HR bo'limi": ['HR mutaxassisi'],
  "Texnik bo'lim": ['Texnik xodim'],
};
export const positionsOf = (dept: string): string[] => {
  if (!dept) return [];
  const custom = (store.data.roles || []).filter(r => r.department === dept).map(r => r.name);
  return [...new Set([...(DEPT_POSITIONS[dept] || []), ...custom, 'Boshqa'])];
};
export const WORK_FORMS = ['Asosiy ish joyi', "O'rindoshlik (ichki)", "O'rindoshlik (tashqi)", 'Soatbay'];
export const RATES = ['0.25', '0.5', '0.75', '1', '1.25', '1.5'];
export const DISTRICTS: Record<string, string[]> = {
  'Toshkent shahri': ['Bektemir tumani', 'Chilonzor tumani', 'Mirobod tumani', 'Mirzo Ulug‘bek tumani', 'Olmazor tumani', 'Sergeli tumani', 'Shayxontohur tumani', 'Uchtepa tumani', 'Yakkasaroy tumani', 'Yangihayot tumani', 'Yashnobod tumani', 'Yunusobod tumani'],
  'Toshkent viloyati': ['Angren shahri', 'Bekobod tumani', 'Bo‘ka tumani', 'Chinoz tumani', 'Ohangaron tumani', 'Oqqo‘rg‘on tumani', 'Parkent tumani', 'Piskent tumani', 'Qibray tumani', 'Quyichirchiq tumani', 'O‘rtachirchiq tumani', 'Zangiota tumani', 'Yuqorichirchiq tumani'],
  "Andijon viloyati": ['Andijon tumani', 'Asaka tumani', 'Baliqchi tumani', 'Bo‘z tumani', 'Buloqboshi tumani', 'Izboskan tumani', 'Jalaquduq tumani', 'Marhamat tumani', 'Oltinko‘l tumani', 'Paxtaobod tumani', 'Shahrixon tumani', 'Ulug‘nor tumani', 'Xo‘jaobod tumani'],
  "Buxoro viloyati": ['Buxoro tumani', 'G‘ijduvon tumani', 'Jondor tumani', 'Kogon tumani', 'Olot tumani', 'Peshku tumani', 'Qorako‘l tumani', 'Qorovulbozor tumani', 'Romitan tumani', 'Shofirkon tumani', 'Vobkent tumani'],
  "Farg'ona viloyati": ['Beshariq tumani', 'Bog‘dod tumani', 'Buvayda tumani', 'Dang‘ara tumani', 'Farg‘ona tumani', 'Furqat tumani', 'Qo‘shtepa tumani', 'Quva tumani', 'Rishton tumani', 'So‘x tumani', 'Toshloq tumani', 'Uchko‘prik tumani', 'Yozyovon tumani'],
  "Jizzax viloyati": ['Arnasoy tumani', 'Baxmal tumani', 'Do‘stlik tumani', 'Forish tumani', 'G‘allaorol tumani', 'Jizzax tumani', 'Mirzacho‘l tumani', 'Paxtakor tumani', 'Sharof Rashidov tumani', 'Yangiobod tumani', 'Zarbdor tumani', 'Zafarobod tumani'],
  "Xorazm viloyati": ['Bog‘ot tumani', 'Gurlan tumani', 'Qo‘shko‘pir tumani', 'Shovot tumani', 'Urganch tumani', 'Xazorasp tumani', 'Xiva tumani', 'Xonqa tumani', 'Yangiariq tumani', 'Yangibozor tumani'],
  "Namangan viloyati": ['Chortoq tumani', 'Chust tumani', 'Kosonsoy tumani', 'Mingbuloq tumani', 'Namangan tumani', 'Norin tumani', 'Pop tumani', 'To‘raqo‘rg‘on tumani', 'Uchqo‘rg‘on tumani', 'Uychi tumani', 'Yangiqo‘rg‘on tumani'],
  "Navoiy viloyati": ['Karmana tumani', 'Konimex tumani', 'Navbahor tumani', 'Navoiy tumani', 'Nurota tumani', 'Qiziltepa tumani', 'Tomdi tumani', 'Uchquduq tumani', 'Xatirchi tumani'],
  "Qashqadaryo viloyati": ['Chiroqchi tumani', 'Dehqonobod tumani', 'G‘uzor tumani', 'Kasbi tumani', 'Kitob tumani', 'Koson tumani', 'Mirishkor tumani', 'Muborak tumani', 'Nishon tumani', 'Qamashi tumani', 'Qarshi tumani', 'Shahrisabz tumani', 'Yakkabog‘ tumani'],
  "Samarqand viloyati": ['Bulung‘ur tumani', 'Ishtixon tumani', 'Jomboy tumani', 'Kattaqo‘rg‘on tumani', 'Narpay tumani', 'Nurobod tumani', 'Pastdarg‘om tumani', 'Paxtachi tumani', 'Payariq tumani', 'Qo‘shrabot tumani', 'Samarqand tumani', 'Toyloq tumani', 'Urgut tumani'],
  "Sirdaryo viloyati": ['Boyovut tumani', 'Guliston tumani', 'Mirzaobod tumani', 'Oqoltin tumani', 'Sardoba tumani', 'Sayxunobod tumani', 'Sirdaryo tumani', 'Xovos tumani'],
  "Surxondaryo viloyati": ['Angor tumani', 'Boysun tumani', 'Denov tumani', 'Jarqo‘rg‘on tumani', 'Muzrabot tumani', 'Oltinsoy tumani', 'Qiziriq tumani', 'Qumqo‘rg‘on tumani', 'Sariosiyo tumani', 'Sherobod tumani', 'Sho‘rchi tumani', 'Termiz tumani', 'Uzun tumani'],
  "Qoraqalpog‘iston Respublikasi": ['Amudaryo tumani', 'Beruniy tumani', 'Chimboy tumani', 'Ellikqala tumani', 'Kegeyli tumani', 'Mo‘ynoq tumani', 'Nukus tumani', 'Qonliko‘l tumani', 'Qo‘ng‘irot tumani', 'Shumanay tumani', 'Taxtako‘pir tumani', 'To‘rtko‘l tumani', 'Xo‘jayli tumani']
};
(globalThis as { DISTRICT_OPTIONS?: Record<string, string[]> }).DISTRICT_OPTIONS = DISTRICTS;

export type StaffKind = 'teacher' | 'worker';
export const staffFields = (kind: StaffKind): FieldDef[] => [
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
  { key: 'district', label: 'Tuman', type: 'district', regionKey: 'region', options: [], placeholder: 'Avval viloyatni tanlang' },
  { key: 'mahalla', label: 'Mahalla' },
  { key: 'gender', label: 'Jinsi', type: 'select', options: ['Erkak', 'Ayol'] },
  { key: 'address', label: 'Doimiy yashash manzili', full: true },
  { key: 'currentAddress', label: 'Hozirgi yashash manzili', full: true },
  { key: 'diplomaStatus', label: 'Diplom bormi?', type: 'select', options: ['Bor', 'Yo\'q'], full: true },
  { key: 'diplomaFile', label: 'Diplom fayli', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', dependsOn: 'diplomaStatus', dependsValue: 'Bor', full: true },
  { key: 'certificateStatus', label: 'Sertifikat bormi?', type: 'select', options: ["Bor", "Yo'q"], full: true },
  { key: 'certificateFile', label: 'Sertifikat fayli', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', dependsOn: 'certificateStatus', dependsValue: 'Bor', full: true },
  { type: 'section', key: '_s2', label: "Xodim ma'lumotlari" },
  { key: 'phone', label: 'Telefon raqami', type: 'tel', required: true, placeholder: '90 123-45-67' },
  { key: 'phone2', label: 'Qo‘shimcha telefon raqami', type: 'tel', placeholder: '90 123-45-67' },
  { key: 'branch', label: 'Filial', type: 'select', get options() { return branchList(); }, required: true, placeholder: 'Filialni tanlang' }, // getter: navbarda qo'shilgan yangi filial formada darhol chiqadi
  { key: 'department', label: "Bo'limi", type: 'select', options: DEPARTMENTS, required: true, placeholder: "Bo'limni tanlang" },
  { key: 'position', label: 'Lavozimi', type: 'select', options: POSITIONS, required: true, placeholder: 'Lavozimni tanlang', optionsBy: { key: 'department', label: "Bo'lim", fn: positionsOf } },
  { key: 'workForm', label: 'Mehnat shakli', type: 'select', options: WORK_FORMS, required: true, placeholder: 'Mehnat shaklini tanlang' },
  { key: 'rate', label: 'Mehnat stavkasi', type: 'select', options: RATES, required: true, placeholder: 'Mehnat stavkasini tanlang' },
  ...(kind === 'teacher' ? [{ key: 'tgChatId', label: 'Telegram chat ID', placeholder: 'Masalan: 123456789', hint: 'Chatdagi bildirishnomalar shu Telegram chatiga yuboriladi', full: true }] : []),
  { key: 'note', label: 'Izoh', type: 'textarea' },
];

// eski yozuvlar: fullname bo'lsa, familiya/ism/otasining ismi ga bo'lib ko'rsatamiz
export function staffPrefill(rec: Record<string, any> = {}, kind?: StaffKind): Record<string, any> {
  const r: Record<string, any> = { ...rec };
  if (!r.firstName && r.fullname) { const [l = '', f = '', ...m] = String(r.fullname).trim().split(/\s+/); Object.assign(r, { lastName: l, firstName: f, middleName: m.join(' ') }); }
  if (!r.roleIds && r.roleId) r.roleIds = [r.roleId];
  if (!r.branch) r.branch = branchList()[0];
  if (!r.position && kind === 'teacher') r.position = "O'qituvchi";
  if (!r.department && kind === 'teacher') r.department = "O'quv bo'limi";
  return r;
}
export function staffTransform(d: Record<string, any>): Record<string, any> {
  if (d.pinfl && !/^\d{14}$/.test(String(d.pinfl).trim())) throw new Error('PINFL 14 ta raqamdan iborat bo\'lishi kerak');
  d.fullname = [d.lastName, d.firstName, d.middleName].map(x => String(x || '').trim()).filter(Boolean).join(' ');
  d.roleId = (d.roleIds || [])[0] || null; // ruxsatlar uchun asosiy rol
  return d;
}
