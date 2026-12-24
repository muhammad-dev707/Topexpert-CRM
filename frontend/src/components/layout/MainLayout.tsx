// Ilova qobig'i: yon menyu, yuqori panel, sahifa joyi (#view) va pastki qator.
// Sahifalar (eski (root, params) funksiyalar yoki reactPage) #view ichiga router tomonidan chiziladi — React uning ichiga tegmaydi.
import { useEffect, useState, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { store } from '@/services/store';
import { Footer } from './Footer/Footer';
import { menuSet } from '../navigation/Sidebar/menu';
import { Sidebar } from '../navigation/Sidebar/Sidebar';
import { AvatarMenu } from '../navigation/Header/AvatarMenu';
import { hasUnread, Topbar } from '../navigation/Header/Topbar';

const MAIN = 'Tashkent Topexpert Technikum';

interface Props {
  viewRef: Ref<HTMLDivElement>;
  activePath: string;
  rebuild: () => void;
}

export function Shell({ viewRef, activePath, rebuild }: Props) {
  // qobiq qurilgan paytdagi holat (eski shell() kabi — keyingi yangilanishlar faqat qayta qurilganda ko'rinadi)
  const [snap] = useState(() => ({ center: menuSet().center || MAIN, unread: hasUnread() }));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // bosilgan zahoti chiziladi (eski kod kabi — o'tish animatsiyasi shu kadrda boshlanadi)
  const now = (f: () => void) => flushSync(f);

  // istalgan joy bosilsa profil menyusi yopiladi
  useEffect(() => {
    const close = () => setMenuOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  if (!store.user) return null;
  return (
    <div id="app" className="flex min-h-screen">
      <Sidebar center={snap.center} activePath={activePath} mobileOpen={mobileOpen} closeMobile={() => now(() => setMobileOpen(false))} rebuild={rebuild} />
      <div id="sbb" onClick={() => now(() => setMobileOpen(false))} className={mobileOpen ? 'fixed inset-0 z-29 block bg-sb-back form:hidden' : 'hidden'} />
      <div className="ml-65 flex min-w-0 flex-1 flex-col max-form:ml-0 print:m-0">
        <Topbar center={snap.center} unread={snap.unread} onMenu={() => now(() => setMobileOpen(o => !o))} onAvatar={e => { e.stopPropagation(); now(() => setMenuOpen(o => !o)); }} />
        <div className="flex-1 p-5" id="view" ref={viewRef} />
        <Footer />
        {menuOpen && <AvatarMenu onClose={() => setMenuOpen(false)} />}
      </div>
    </div>
  );
}
