// Chek sozlamasi
import { settingsPage } from '@/shared/ui/SettingsForm';

export const PrintSettingsPage = settingsPage('Chek sozlamasi', [
  { key: 'printHeader', label: 'Chek sarlavhasi' },
  { key: 'printFooter', label: 'Chek pastki yozuvi' },
  { key: 'printWidth', label: 'Chek kengligi (mm)', type: 'number', default: 58 },
  { key: 'printShowBalance', label: "Balansni chekda ko'rsatish", type: 'checkbox' },
]);
