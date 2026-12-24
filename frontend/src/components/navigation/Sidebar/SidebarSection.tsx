// Yon menyu bo'limi: ikonali sarlavha va yonida ochiladigan menyu (1–3 ustun, guruhlar bilan).
// Dashboard kabi bitta havolali bo'lim — DashLink.
import { useLayoutEffect, useRef, type DragEvent, type MouseEvent } from 'react';
import { Icon } from '@/components/common/Icon';
import type { NavSection } from '../../../routes/routeTable';
import { isMany, itemBox, itemIcon } from './menu';

// Sudralayotgan element qaysi ro'yxatda: bo'limlar, bo'lim guruhlari yoki guruh sahifalari
export type DragList = { kind: 'sec' } | { kind: 'grp'; sec: string } | { kind: 'item'; box: string };

// Sudrash uchun xususiyatlar (Sidebar beradi): kalit, sudralayotganmi, tartib o'zgartirish yoqilganmi
export interface DragApi {
  editable: boolean;
  draggingId: string | null;
  props(id: string, dk: string, list: DragList): {
    'data-dk': string;
    draggable?: boolean;
    onDragStart?: (e: DragEvent<HTMLElement>) => void;
    onDragEnd?: (e: DragEvent<HTMLElement>) => void;
  };
}

const ease = 'transition-all duration-200 ease-side';
// sudralayotgan element ko'rinishi (eski .sidebar.editable .dragging)
const draggingLook = 'rounded-xl bg-side-active-bg opacity-45';

const headClass = (on: boolean) =>
  `group/head relative flex min-h-17.5 w-full select-none flex-col items-center justify-center gap-1.5 border-none px-1 py-2.5 no-underline ${ease} hover:-translate-y-px hover:bg-side-active-bg hover:text-side-active ${on ? 'bg-side-active-bg text-side-active' : 'bg-transparent text-hint'}`;

function Chev({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function DashLink({ n, active, drag, onLink }: { n: NavSection; active: boolean; drag: DragApi; onLink: () => void }) {
  const dragging = drag.draggingId === 'sec:' + n.key;
  return (
    <a
      className={`${headClass(active)} ${dragging ? draggingLook : 'rounded-side'} ${drag.editable ? 'cursor-grab' : 'cursor-pointer'}`}
      href={'#' + n.href}
      data-top={n.key}
      title={n.label}
      onClick={onLink}
      {...drag.props('sec:' + n.key, n.key, { kind: 'sec' })}
    >
      <Icon name={n.icon} className="size-5.75 shrink-0 align-[-0.2em]" />
      <span className="text-center text-tiny leading-tight font-medium">{n.label}</span>
    </a>
  );
}

// Ochiladigan menyuni joylashtirish: panel o'ng chetidan 12px, sarlavha balandligida (ekrandan chiqmasdan)
export function placeFly(sec: HTMLElement) {
  const fly = sec.querySelector<HTMLElement>('[data-fly]'), head = sec.querySelector<HTMLElement>('[data-head]');
  const sb = sec.closest<HTMLElement>('aside');
  if (!fly || !head || !sb) return;
  const r = head.getBoundingClientRect();
  fly.style.left = (sb.offsetWidth + 12) + 'px';
  const h = fly.offsetHeight, vh = window.innerHeight;
  fly.style.top = Math.max(12, Math.min(r.top, vh - h - 12)) + 'px';
}

interface SectionProps {
  n: NavSection;
  open: boolean;
  active: { box: string; href: string } | null;
  drag: DragApi;
  onToggle: (e: MouseEvent) => void;
  onEnter: () => void;
  onLeave: () => void;
  onLink: () => void;
}

export function SidebarSection({ n, open, active, drag, onToggle, onEnter, onLeave, onLink }: SectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (open && ref.current) placeFly(ref.current); }, [open]);

  const groups = n.groups || [];
  const many = isMany(n);
  const count = groups.reduce((t, g) => t + g.items.length, 0);
  const cols = many ? (count > 24 ? 3 : count > 10 ? 2 : 1) : 1;
  const compact = cols > 1;
  const hasActive = !!active && groups.some(g => itemBox(n, g.title) === active.box);
  const secId = 'sec:' + n.key;

  const width = cols === 3 ? 'w-180 max-fly3:w-120 max-fly1:w-60' : cols === 2 ? 'w-120 max-fly1:w-60' : 'w-60';
  // 900px dan torda uch ustunli menyu 480px ga tushadi, lekin ustunlar soni 3 qoladi (eski uslubdagidek)
  const bodyCols = cols === 3 ? 'columns-3 gap-x-3 max-fly1:columns-1' : cols === 2 ? 'columns-2 gap-x-3 max-fly1:columns-1' : '';

  const links = (title?: string) => {
    const box = itemBox(n, title);
    const g = groups.find(x => (x.title || '') === (title || ''))!;
    return (
      <div key={box} data-ibox={box}>
        {g.items.map(([label, href]) => {
          const on = active?.box === box && active.href === href;
          const id = 'item:' + box + ':' + href;
          return (
            <a
              key={href}
              href={'#' + href}
              onClick={onLink}
              className={`group/item mt-0.75 flex items-center gap-2.5 font-medium no-underline break-inside-avoid ${ease} hover:bg-side-active-bg hover:text-side-active ${compact ? 'min-h-9.5 px-2 py-1 text-field' : 'min-h-10.5 px-2.25 py-1.5 text-body'} ${on ? 'bg-side-active-bg text-side-active' : 'text-subtle'} ${drag.draggingId === id ? draggingLook : 'rounded-fly-item'} ${drag.editable ? 'cursor-grab' : ''}`}
              {...drag.props(id, href, { kind: 'item', box })}
            >
              <span className={`flex size-7.5 shrink-0 items-center justify-center rounded-icon ${ease} ${on ? 'bg-fly-ico-to text-side-active' : 'bg-sl-ico text-hint group-hover/item:bg-fly-ico-to group-hover/item:text-side-active'}`}>
                <Icon name={itemIcon(href, n.icon)} className="size-4.25 shrink-0 align-[-0.2em]" />
              </span>
              <span className="min-w-0 flex-1 leading-tight">{label}</span>
              <Chev className={`ml-auto shrink-0 text-fly-accent ${ease} ${on ? 'opacity-100' : 'opacity-0 group-hover/item:opacity-100'}`} />
            </a>
          );
        })}
      </div>
    );
  };

  return (
    <div
      ref={ref}
      className={`relative w-full ${drag.draggingId === secId ? draggingLook : ''} ${drag.editable ? 'cursor-grab' : ''}`}
      data-sec={n.key}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      {...drag.props(secId, n.key, { kind: 'sec' })}
    >
      <button type="button" data-head aria-haspopup="menu" title={n.label} onClick={onToggle} className={`${headClass(open || hasActive)} cursor-pointer rounded-side`}>
        <Icon name={n.icon} className="size-5.75 shrink-0 align-[-0.2em]" />
        <span className="text-center text-tiny leading-tight font-medium">{n.label}</span>
        <Chev className={`absolute top-1/2 right-0.75 size-3.5 shrink-0 -translate-y-1/2 ${ease} ${open || hasActive ? 'opacity-100' : 'opacity-0 group-hover/head:opacity-100'} ${open ? 'rotate-90' : ''}`} />
      </button>
      <div data-fly role="menu" className={`fixed top-3 left-28 z-300 max-h-fly-h max-w-fly cursor-default overflow-y-auto rounded-fly border border-fly-line bg-white p-3.25 shadow-fly animate-fly ${width} ${open ? 'block' : 'hidden'}`}>
        <div className="flex items-center gap-2.75 px-1.25 pt-1.25 pb-2.75">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-fly-ico bg-(image:--fly-ico-bg) text-fly-accent">
            <Icon name={n.icon} className="size-5.25 shrink-0 align-[-0.2em]" />
          </div>
          <div>
            <h3 className="m-0 text-body font-fly text-fly-title">{n.label}</h3>
            <p className="mx-0 mt-1 mb-0 text-tiny text-faint">Bo'limni tanlang</p>
          </div>
        </div>
        <div className="mt-0.5 mb-2 h-px bg-side-line" />
        <div className={bodyCols} data-gbox={n.key}>
          {groups.map(g => {
            const t = g.title || '';
            if (!(many && g.title)) return links(t);
            const box = itemBox(n, t);
            const id = 'grp:' + box;
            const gActive = active?.box === box;
            return (
              <div key={t} className={`break-inside-avoid pb-1.5 ${drag.draggingId === id ? draggingLook : ''} ${drag.editable ? 'cursor-grab' : ''}`} {...drag.props(id, t, { kind: 'grp', sec: n.key })}>
                <div className={`px-2.25 pt-2 pb-0.75 text-caption font-bold uppercase tracking-wider ${gActive ? 'text-fly-accent' : 'text-faint'}`}>{g.title}</div>
                <div>{links(t)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
