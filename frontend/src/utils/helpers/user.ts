// Joriy foydalanuvchi: filiallar ro'yxati va yuqori paneldagi avatar
import { store } from '@/services/store';
import { MAIN_BRANCH } from '../constants';
import { esc } from '../formatters';

type Rec = Record<string, any>;

// Filiallar: asosiy markaz nomi (Sozlamalar) + navbardagi tugma orqali qo'shilgan filiallar
export const branchList = (): string[] => {
  if (store.user?.branches) return store.user.branches.map(b => b.name);
  const st: Rec = (store.data.settings || [])[0] || {};
  return [...new Set([st.center || MAIN_BRANCH, ...(st.branches || [])].map(x => String(x || '').trim()).filter(Boolean))];
};

// Joriy foydalanuvchining profil rasmi (yo'q bo'lsa — bo'sh)
export const myAvatar = (): string => {
  const u = store.user;
  if (!u) return '';
  if (u.avatar !== undefined) return u.avatar || '';
  const r: Rec | undefined = (store.data[u.isTeacher ? 'teachers' : 'workers'] || []).find(x => x.id === u.id);
  return (r && r.avatar) || '';
};
// Yuqori paneldagi avatarni yangilash (rasm yoki ism bosh harflari)
export const setHeaderAvatar = (): void => {
  const av = document.getElementById('av');
  if (!av) return;
  const a = myAvatar();
  const ini = (store.user?.fullname || 'A').split(' ').map(w => w[0]).slice(0, 2).join('');
  av.classList.toggle('has-img', !!a);
  av.innerHTML = a ? `<img src="${esc(a)}" alt="">` : esc(ini);
};
