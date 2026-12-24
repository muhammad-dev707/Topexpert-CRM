// Chat sozlamalari
import { settingsPage } from '@/components/common/SettingsForm';

export const ChatSettingsPage = settingsPage('Chat sozlamalari', [
  { key: 'chatOn', label: 'Talaba–ustoz chati yoqilgan', type: 'checkbox' },
  { key: 'chatFrom', label: 'Chat boshlanish vaqti', type: 'time' },
  { key: 'chatTo', label: 'Chat tugash vaqti', type: 'time' },
  { key: 'chatBan', label: "Taqiqlangan so'zlar", type: 'textarea' },
]);
