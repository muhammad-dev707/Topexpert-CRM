// Takliflar: xodimlar taklif yuboradi (yuboruvchi ismi avtomatik yoziladi)
import { store } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'fb', col: 'feedback', title: 'Takliflar', addLabel: 'Taklif yuborish',
  fields: [{ key: 'message', label: 'Xabar', type: 'textarea', required: true }],
  transform: d => ({ ...d, user: store.user?.fullname }),
  cols: [indexCol, { label: 'Yaratgan foydalanuvchi', key: 'user' }, { label: 'Xabar', key: 'message' }],
};

export const FeedbackPage = () => <CrudPage cfg={cfg} />;
