// Umumiy konstantalar
export const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
// Date.getDay() tartibida (yakshanbadan)
export const DAYS_JS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
export const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

// Asosiy markaz nomi (Sozlamalarda boshqasi berilmasa)
export const MAIN_BRANCH = 'Tashkent Topexpert Technikum';

// Yo'nalish narxi — YILLIK kontrakt; o'quv yili 10 oy, oylik = yillik / 10
export const STUDY_MONTHS = 10;

// O'quvchi statuslari (foydalanuvchi talabi, 2026-12-14): nom -> [matn rangi, fon]
export const STU_ST: Record<string, [string, string]> = {
  "O'qimoqda": ['#15803d', '#dcfce7'],
  "Akademik ta'til": ['#c2410c', '#ffedd5'],
  Boshqa: ['#475569', '#e2e8f0'],
  'Sinov darsida': ['#0369a1', '#e0f2fe'],
  Chetlashgan: ['#b91c1c', '#fee2e2'],
  'Akademik qarzdor': ['#7e22ce', '#f3e8ff'],
};
// Guruhdagi holat (enrollment.status) nomlari
export const ENR_LABEL: Record<string, string> = { Aktiv: "O'qimoqda", Sinov: 'Sinov darsida', Muzlatilgan: "Akademik ta'til" };

// Davomat vaqti (Toshkent): o'qituvchi bugungi davomatni 08:30–18:00 da belgilaydi
export const ATT_FROM = 8 * 60 + 30;
export const ATT_TO = 18 * 60;
