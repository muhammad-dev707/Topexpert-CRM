// Takliflar: xodimlar taklif yuboradi (yuboruvchi ismi avtomatik yoziladi)
import { store } from '@/shared/legacy';
import { CrudPage, type CrudConfig } from '@/shared/ui/CrudPage';
import { indexCol } from '@/shared/ui/cells';

const cfg: CrudConfig = {
  id: 'fb', col: 'feedback', title: 'Takliflar', addLabel: 'Taklif yuborish',
  fields: [{ key: 'message', label: 'Xabar', type: 'textarea', required: true }],
  transform: d => ({ ...d, user: store.user?.fullname }),
  cols: [indexCol, { label: 'Yaratgan foydalanuvchi', key: 'user' }, { label: 'Xabar', key: 'message' }],
};

export const FeedbackPage = () => <CrudPage cfg={cfg} />;
