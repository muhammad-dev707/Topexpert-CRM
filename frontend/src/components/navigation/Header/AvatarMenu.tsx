// Profil menyusi (avatar bosilganda): ism, telefon, profil havolalari va «Chiqish»
import { api } from '@/services/api';
import { store } from '@/services/store';

const item = 'block w-full rounded-control border-none bg-transparent px-3 py-2.25 text-left text-control hover:bg-primary-l';

export function AvatarMenu({ onClose }: { onClose: () => void }) {
  const u = store.user!;
  const logout = async () => { await api('/api/logout', 'POST'); store.user = null; location.hash = '#/login'; };
  return (
    <div className="fixed top-14.5 right-4 z-60 max-h-menu-h min-w-50 overflow-auto rounded-pop border border-line bg-white p-1.5 shadow-card">
      <div className="mb-1 border-b border-line px-3 py-2"><b>{u.fullname}</b><br /><small className="text-muted">{u.phone || ''}</small></div>
      <a href="#/profile" className={item} onClick={onClose}>Profil va hisob</a>
      <a href="#/billing" className={item} onClick={onClose}>Tarif va to'lov</a>
      <a href="#/feedback" className={item} onClick={onClose}>Takliflar</a>
      <button id="lo" className={item} onClick={logout}>Chiqish</button>
    </div>
  );
}
