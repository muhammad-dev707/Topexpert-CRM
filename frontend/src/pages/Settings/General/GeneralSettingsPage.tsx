// Umumiy sozlamalar: markaz ma'lumotlari
import { settingsPage } from '@/components/common/SettingsForm';

const REGIONS = ['Toshkent', 'Samarqand', 'Buxoro', 'Andijon', "Farg'ona", 'Namangan', 'Xorazm', 'Qashqadaryo', 'Surxondaryo', 'Jizzax', 'Sirdaryo', 'Navoiy', "Qoraqalpog'iston"];

export const GeneralSettingsPage = settingsPage("Markaz ma'lumotlari", [
  { key: 'center', label: 'Markaz nomi', required: true },
  { key: 'adminTg', label: 'Administrator telegram username' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'phoneOp', label: 'Operator raqami' },
  { key: 'supportTg', label: 'Support Telegram username' },
  { key: 'channel', label: 'Telegram kanal' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'region', label: 'Viloyat', type: 'select', options: REGIONS },
  { key: 'district', label: 'Tuman' },
  { key: 'lat', label: 'Latitude (davomat uchun)' },
  { key: 'lng', label: 'Longitude' },
]);
