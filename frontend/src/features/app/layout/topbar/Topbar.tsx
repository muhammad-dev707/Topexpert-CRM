// Yuqori panel: menyu tugmasi (telefonda), qidiruv, filial tugmasi, tezkor havolalar, avatar.
// Diqqat: «hidden» klassi eski style.css da !important — keng ekranda yashirish uchun form:hidden ishlatiladi.
import { useLayoutEffect, type MouseEvent } from 'react';
import { setHeaderAvatar, store } from '@/shared/legacy';
import { Icon } from '@/shared/ui/Icon';
import type { BaseRecord } from '@/shared/types';
import { openBranches } from '../branches/BranchesModal';
import { GlobalSearch } from './GlobalSearch';

const iconBtn = 'relative size-8.5 place-items-center rounded-control border-none bg-transparent text-subtle hover:bg-primary-l hover:text-primary';
const icon = 'size-5 shrink-0 align-[-0.2em]';

interface Props {
  center: string;
  // o'qilmagan xabar bormi (qobiq qurilgan paytdagi holat)
  unread: boolean;
  onMenu: () => void;
  onAvatar: (e: MouseEvent) => void;
}

export function Topbar({ center, unread, onMenu, onAvatar }: Props) {
  // avatar ichini eski setHeaderAvatar() chizadi (profil sahifasi ham shu funksiya bilan yangilaydi)
  useLayoutEffect(() => { setHeaderAvatar(); }, []);
  const u = store.user!;
  const other = !!u.branch?.id;
  return (
    <div className="sticky top-0 z-20 flex h-15 items-center gap-3.5 border-b border-line bg-white px-5 max-form:px-2.5 print:hidden">
      <button id="mnu" className={`${iconBtn} grid form:hidden`} title="Menyu" onClick={onMenu}><Icon name="menu" className={icon} /></button>
      <GlobalSearch />
      <button
        type="button"
        id="brc"
        onClick={openBranches}
        title="Filiallar — boshqa filialga o'tish yoki yangi filial qo'shish"
        className={`cursor-pointer rounded-control border px-3 py-1.5 text-field max-form:hidden ${other ? 'border-branch-chip-line bg-branch-chip-bg text-branch-chip-ink' : 'border-primary bg-white text-primary hover:bg-primary hover:text-white'}`}
      >
        {u.branch?.name || center}
      </button>
      <a className={`${iconBtn} grid`} href="#/schedule" title="Dars jadvali"><Icon name="calDays" className={icon} /></a>
      <a className={`${iconBtn} grid`} href="#/archive/student" title="Arxiv"><Icon name="archive" className={icon} /></a>
      <a className={`${iconBtn} grid`} href="#/notifications" title="Xabarlar"><Icon name="bell" className={icon} />{unread && <i className="absolute top-1.25 right-1.25 size-2 rounded-circle bg-dot" />}</a>
      <a className={`${iconBtn} grid`} href="#/tasks" title="Vazifalar"><Icon name="task" className={icon} /></a>
      <div
        id="av"
        onClick={onAvatar}
        className="grid size-8.5 cursor-pointer place-items-center rounded-circle bg-(image:--avatar-bg) text-body font-semibold text-white [&.has-img]:overflow-hidden [&.has-img]:bg-avatar-img [&.has-img]:bg-none [&.has-img]:p-0 [&_img]:block [&_img]:size-full [&_img]:rounded-circle [&_img]:object-cover"
      />
    </div>
  );
}

export const hasUnread = () => ((store.data.notifications || []) as (BaseRecord & { read?: boolean })[]).some(n => !n.read);
