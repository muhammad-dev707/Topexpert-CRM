// O'qituvchi kabineti qobig'i: chapda yorug' menyu (kompyuterda), pastda tugmalar qatori (telefonda).
// Sahifalar #view ichiga router tomonidan chiziladi (asosiy Shell bilan bir xil shartnoma).
import { useState, type Ref } from 'react';
import { api } from '@/services/api';
import { store } from '@/services/store';
import { Icon } from '@/components/common/Icon';
import { initials, subjectNames } from '@/pages/TeacherPortal/teacher.logic';
import { unreadCount } from '@/pages/TeacherPortal/notifications.logic';

export const TEACHER_MENU: [string, string, string][] = [
  ['/teacher', 'Bosh sahifa', 'home'],
  ['/teacher/schedule', 'Dars jadvali', 'cal'],
  ['/teacher/journal', 'Elektron jurnal', 'book'],
  ['/teacher/groups', 'Guruhlarim', 'users'],
  ['/teacher/absences', "NB ro'yxati", 'alert'],
  ['/teacher/reports', 'Hisobotlar', 'chart'],
  ['/teacher/salary', 'Oyligim', 'money'],
  ['/teacher/notifications', 'Bildirishnomalar', 'bell'],
];
// Telefonda pastki qator
const BOTTOM: [string, string, string][] = [
  ['/teacher', 'Bugun', 'home'],
  ['/teacher/schedule', 'Jadval', 'cal'],
  ['/teacher/journal', 'Jurnal', 'book'],
  ['/teacher/groups', 'Guruhlar', 'users'],
];

const isActive = (href: string, path: string) => (href === '/teacher' ? path === '/teacher' : path === href || path.startsWith(href + '/'));

interface Props { viewRef: Ref<HTMLDivElement>; activePath: string }

export function TeacherLayout({ viewRef, activePath }: Props) {
  const [open, setOpen] = useState(false);
  const u = store.user!;
  const subj = subjectNames().join(', ') || "O'qituvchi";
  const unread = unreadCount();
  const logout = async () => { await api('/api/logout', 'POST'); store.user = null; location.hash = '#/login'; };
  const item = (href: string, label: string, icon: string) => (
    <a
      key={href} href={`#${href}`} onClick={() => setOpen(false)}
      className={`flex items-center gap-3 rounded-control px-3 py-2.5 text-body no-underline ${isActive(href, activePath) ? 'bg-primary-l font-semibold text-primary' : 'text-control hover:bg-soft'}`}
    >
      <Icon name={icon} className="size-4.5 shrink-0" />
      <span className="flex-1">{label}</span>
      {href === '/teacher/notifications' && unread > 0 && <span className="rounded-full bg-bad px-1.75 text-label font-semibold text-white">{unread}</span>}
    </a>
  );

  return (
    <div id="app" className="flex min-h-screen bg-bg">
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-line bg-card px-3 py-4 transition-transform ${open ? 'max-form:shadow-modal' : 'max-form:-translate-x-full'}`}>
        <a href="#/teacher" className="mb-5 flex items-center gap-2.5 px-1 no-underline">
          <img src="/img/tt-logo.jpg" alt="" draggable="false" className="size-10 rounded-control object-cover" />
          <span className="leading-tight">
            <b className="block text-small text-head">Tashkent Topexpert Technikum</b>
            <small className="text-label text-muted">O'qituvchi</small>
          </span>
        </a>
        <nav className="flex flex-1 flex-col gap-0.5">{TEACHER_MENU.map(m => item(...m))}</nav>
        <div className="mt-3 border-t border-line pt-3">
          <a href="#/teacher/profile" onClick={() => setOpen(false)} className={`flex items-center gap-2.5 rounded-control p-2 no-underline ${isActive('/teacher/profile', activePath) ? 'bg-primary-l' : 'hover:bg-soft'}`}>
            {u.avatar
              ? <img src={u.avatar} alt="" className="size-9 rounded-full object-cover" />
              : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-l text-small font-semibold text-primary">{initials(u.fullname)}</span>}
            <span className="min-w-0 leading-tight">
              <b className="block truncate text-small text-head">{u.fullname}</b>
              <small className="block truncate text-label text-muted">{subj}</small>
            </span>
          </a>
          <button type="button" onClick={logout} className="mt-1 flex w-full cursor-pointer items-center gap-3 rounded-control border-0 bg-transparent px-3 py-2 text-body text-bad hover:bg-bad-l">
            <Icon name="logout" className="size-4.5 shrink-0" />Chiqish
          </button>
        </div>
      </aside>
      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-29 bg-overlay form:hidden" />}
      <main className="ml-60 min-w-0 flex-1 p-6 max-form:ml-0 max-form:px-3.5 max-form:pt-0 max-form:pb-24 print:m-0">
        {/* Telefonda yuqori panel */}
        <header className="sticky top-0 z-10 -mx-3.5 mb-3 flex items-center gap-3 border-b border-line bg-card/95 px-3.5 py-2.5 backdrop-blur form:hidden print:hidden">
          <a href="#/teacher/profile" className="flex min-w-0 flex-1 items-center gap-2.5 no-underline">
            {u.avatar
              ? <img src={u.avatar} alt="" className="size-9 shrink-0 rounded-full object-cover" />
              : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-l text-small font-semibold text-primary">{initials(u.fullname)}</span>}
            <span className="min-w-0 leading-tight">
              <small className="block text-label text-muted">Assalomu alaykum,</small>
              <b className="block truncate text-body text-head">{String(u.fullname || '').split(/\s+/)[0]}</b>
            </span>
          </a>
          <a href="#/teacher/notifications" className="relative grid size-10 place-items-center rounded-full bg-soft text-control no-underline" aria-label="Bildirishnomalar">
            <Icon name="bell" className="size-5" />
            {unread > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full border-2 border-card bg-bad px-1 text-micro font-bold text-white">{unread}</span>}
          </a>
        </header>
        <div id="view" ref={viewRef} />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] form:hidden print:hidden">
        {BOTTOM.map(([href, label, icon]) => (
          <a key={href} href={`#${href}`} className={`flex flex-col items-center gap-0.5 pt-1.5 pb-2 text-label no-underline ${isActive(href, activePath) ? 'font-semibold text-primary' : 'text-muted'}`}>
            <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${isActive(href, activePath) ? 'bg-primary-l' : ''}`}><Icon name={icon} className="size-5" /></span>{label}
          </a>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="relative flex cursor-pointer flex-col items-center gap-0.5 border-0 bg-transparent pt-1.5 pb-2 text-label text-muted">
          <span className="grid h-7 w-12 place-items-center"><Icon name="menu" className="size-5" /></span>Menyu
        </button>
      </nav>
    </div>
  );
}
