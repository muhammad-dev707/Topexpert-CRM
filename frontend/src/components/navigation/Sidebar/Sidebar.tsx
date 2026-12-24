// Yon panel: ingichka ikonali panel; bo'lim ustiga borilganda (yoki bosilganda) yonida menyu ochiladi.
// Bir vaqtda faqat bitta bo'lim menyusi ochiq turadi. Menyu tartibi sichqoncha bilan sudrab o'zgartiriladi,
// sozlamalarda (serverda) saqlanadi, «Qulflash» bilan muzlatiladi. Telefonda (760px dan tor) chapdan chiqib keladi.
import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Icon } from '@/components/common/Icon';
import type { NavSection } from '../../../routes/routeTable';
import { activeItem, collectOrder, itemBox, menuSet, orderedNav } from './menu';
import { DashLink, placeFly, SidebarSection, type DragApi, type DragList } from './SidebarSection';

interface Props {
  center: string;
  activePath: string;
  mobileOpen: boolean;
  closeMobile: () => void;
  // qulf holati saqlangach qobiq qayta quriladi
  rebuild: () => void;
}

// Ro'yxatda kalitni nishon oldiga/ortiga ko'chirish
function moveIn<T>(arr: T[], keyOf: (x: T) => string, key: string, target: string, after: boolean): T[] {
  const item = arr.find(x => keyOf(x) === key);
  const rest = arr.filter(x => keyOf(x) !== key);
  const i = rest.findIndex(x => keyOf(x) === target);
  if (!item || i < 0) return arr;
  rest.splice(after ? i + 1 : i, 0, item);
  return rest;
}


function reorder(nav: NavSection[], list: DragList, key: string, target: string, after: boolean): NavSection[] {
  if (list.kind === 'sec') return moveIn(nav, n => n.key, key, target, after);
  if (list.kind === 'grp') return nav.map(n => n.key === list.sec ? { ...n, groups: moveIn(n.groups || [], g => g.title || '', key, target, after) } : n);
  return nav.map(n => ({ ...n, groups: n.groups?.map(g => itemBox(n, g.title) === list.box ? { ...g, items: moveIn(g.items, it => it[1], key, target, after) } : g) }));
}

const same = (a: NavSection[], b: NavSection[]) => JSON.stringify(a) === JSON.stringify(b);

export function Sidebar({ center, activePath, mobileOpen, closeMobile, rebuild }: Props) {
  const [nav, setNav] = useState(orderedNav);
  const navRef = useRef(nav);
  const [locked] = useState(() => !!menuSet().menuLocked);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openRef = useRef(openKey);
  openRef.current = openKey;
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const sbRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const drag = useRef<{ el: HTMLElement; list: DragList; key: string } | null>(null);

  const placeOpen = () => sbRef.current?.querySelectorAll<HTMLElement>('[data-sec]').forEach(s => { if (s.dataset.sec === openRef.current) placeFly(s); });
  const openSec = (key: string) => {
    clearTimeout(closeTimer.current);
    // darhol chiziladi (eski kod kabi — menyu shu hodisaning o'zida ochiladi)
    if (openRef.current === key) placeOpen(); else flushSync(() => setOpenKey(key));
  };
  const closeSec = (key: string) => setOpenKey(k => (k === key ? null : k));
  const closeAll = () => setOpenKey(null);

  useEffect(() => {
    const onResize = () => placeOpen();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeAll(); };
    const onClick = (e: globalThis.MouseEvent) => { if (!(e.target as Element)?.closest?.('[data-sec]')) closeAll(); };
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { window.removeEventListener('resize', onResize); document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);

  // Havola bosilganda: menyu yopiladi, telefonda panel ham yopiladi
  const onLink = () => { closeAll(); setTimeout(closeMobile, 50); };

  // Sudrab tashlash: faqat bir xil ota konteyner ichida (bo'limlar, guruhlar, sahifalar)
  const dragApi: DragApi = {
    editable: !locked,
    draggingId,
    props: (id, dk, list) => {
      if (locked) return { 'data-dk': dk };
      return {
        'data-dk': dk,
        draggable: true,
        onDragStart: (e: DragEvent<HTMLElement>) => {
          e.stopPropagation();
          drag.current = { el: e.currentTarget, list, key: dk };
          setDraggingId(id);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', dk);
        },
        onDragEnd: async (e: DragEvent<HTMLElement>) => {
          e.stopPropagation();
          setDraggingId(null);
          if (!drag.current) return;
          drag.current = null;
          const set = menuSet();
          await save('settings', { ...set, menuOrder: collectOrder(navRef.current) });
          toast('Menyu tartibi saqlandi', 'ok');
        },
      };
    },
  };
  const onDragOver = (e: DragEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const over = (e.target as Element).closest<HTMLElement>('[data-dk]');
    if (!over || over === d.el) return;
    let t: HTMLElement | null = over;
    while (t && t.parentElement !== d.el.parentElement) t = t.parentElement?.closest<HTMLElement>('[data-dk]') ?? null;
    if (!t || t === d.el) return;
    e.preventDefault();
    const r = t.getBoundingClientRect();
    const next = reorder(navRef.current, d.list, d.key, t.dataset.dk || '', e.clientY > r.top + r.height / 2);
    if (same(next, navRef.current)) return;
    navRef.current = next;
    setNav(next);
  };

  // Qulflash / ochish: sozlamaga yoziladi, qobiq qayta quriladi
  const relock = async (v: boolean) => {
    await save('settings', { ...menuSet(), menuLocked: v });
    toast(v ? 'Menyu tartibi qulflandi' : "Menyu tartibini o'zgartirish yoqildi", 'ok');
    rebuild();
  };

  const active = useMemo(() => activeItem(nav, activePath), [nav, activePath]);

  return (
    <aside
      id="sb"
      ref={sbRef}
      onScroll={placeOpen}
      onDragOver={onDragOver}
      onDrop={e => e.preventDefault()}
      className={`fixed inset-y-0 left-0 z-30 flex w-25 flex-col items-center overflow-x-hidden overflow-y-auto border-r border-side-line bg-white px-2.5 pt-4 pb-3 [scrollbar-width:none] max-form:shadow-card max-form:transition-transform max-form:duration-200 max-form:ease-side print:hidden [&::-webkit-scrollbar]:hidden ${mobileOpen ? '' : 'max-form:-translate-x-full'}`}
    >
      <a className="mb-5.5 block shrink-0" href="#/" title={center} onClick={onLink}>
        <img src="/img/tt-logo.jpg" alt={center} draggable="false" className="block size-13.5 rounded-logo object-cover shadow-logo" />
      </a>
      <nav className="flex w-full flex-col gap-2">
        {nav.map(n => n.href
          ? <DashLink key={n.key} n={n} active={activePath === '/' && n.key === 'dash'} drag={dragApi} onLink={onLink} />
          : (
            <SidebarSection
              key={n.key}
              n={n}
              open={openKey === n.key}
              active={active}
              drag={dragApi}
              onLink={onLink}
              onToggle={(e: MouseEvent) => { e.stopPropagation(); if (openRef.current === n.key) closeSec(n.key); else openSec(n.key); }}
              onEnter={() => { if (window.matchMedia('(hover:hover)').matches) openSec(n.key); }}
              onLeave={() => { clearTimeout(closeTimer.current); closeTimer.current = window.setTimeout(() => closeSec(n.key), 160); }}
            />
          ))}
      </nav>
      <div id="slock" className="mt-auto w-full pt-3">
        <button
          type="button"
          onClick={() => relock(!locked)}
          title={locked ? "Menyu tartibi qulflangan. Bosing — tartibni o'zgartirishni yoqish" : "Bo'lim va sahifalarni sichqoncha bilan sudrab joyini o'zgartiring. Bosing — tartibni qulflash"}
          className="flex w-full cursor-pointer flex-col items-center gap-0.75 rounded-xl border border-dashed border-lock-line bg-white px-1 py-2 text-lock text-hint hover:border-lock-hover-line hover:bg-side-active-bg hover:text-side-active"
        >
          <Icon name={locked ? 'lock' : 'move'} className="size-4.5 shrink-0 align-[-0.2em]" />
          <span className="text-caption">{locked ? 'Ochish' : 'Qulflash'}</span>
        </button>
      </div>
    </aside>
  );
}
