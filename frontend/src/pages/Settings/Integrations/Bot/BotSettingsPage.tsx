// Ota-ona boti sozlamalari
import { settingsPage } from '@/components/common/SettingsForm';

export const BotSettingsPage = settingsPage('Ota-ona bot sozlamalari', [
  { key: 'botToken', label: 'Telegram bot token', full: true },
  { key: 'botWelcome', label: 'Xush kelibsiz xabari', type: 'textarea' },
  { key: 'botMust', label: 'Kanal majburiy', type: 'checkbox' },
  { key: 'botGrade1', label: '1 baho uchun xabarnoma' },
  { key: 'botGrade2', label: '2 baho uchun xabarnoma' },
  { key: 'botGrade3', label: '3 baho uchun xabarnoma' },
  { key: 'botGrade4', label: '4 baho uchun xabarnoma' },
  { key: 'botGrade5', label: '5 baho uchun xabarnoma' },
  { key: 'botPresent', label: 'Davomat (Keldi) uchun xabarnoma' },
  { key: 'botAbsent', label: 'Davomat (Kelmadi) uchun xabarnoma' },
]);
