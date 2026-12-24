// Student app sozlamalari
import { settingsPage } from '@/components/common/SettingsForm';

export const StudentAppPage = settingsPage('Student app sozlamalari', [
  { key: 'appName', label: 'Ilova nomi' },
  { key: 'appColor', label: 'Asosiy rang', type: 'color' },
  { key: 'appCoins', label: "Tangalar bo'limi yoqilgan", type: 'checkbox' },
  { key: 'appShop', label: "Do'kon yoqilgan", type: 'checkbox' },
  { key: 'appChat', label: 'Chat yoqilgan', type: 'checkbox' },
  { key: 'appRating', label: "Reyting ko'rinsin", type: 'checkbox' },
]);
