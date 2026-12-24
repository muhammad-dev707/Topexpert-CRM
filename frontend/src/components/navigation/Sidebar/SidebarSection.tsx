// Yon menyu bo'limi: ikonka + nom + o'q (chevron); bosilganda shu joyda pastga ochiladi (akkordeon),
// ichida sahifalar «—» belgisi bilan. Dashboard kabi bitta havolali bo'lim — DashLink.
import type { DragEvent, MouseEvent } from 'react';
import { Icon } from '@/components/common/Icon';
import type { NavSection } from '../../../routes/routeTable';
import { isMany, itemBox } from './menu';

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

const ease = 'transition-colors duration-150';
const draggingLook = 'opacity-45';

// Bo'lim / Dashboard qatori
const rowClass = (on: boolean) =>
  `flex w-full items-center gap-3 rounded-xl border-none px-3 py-2.5 text-left text-tab no-underline ${ease} ${on ? 'bg-primary-l font-semibold text-primary' : 'bg-transparent font-medium text-control hover:bg-soft'}`;

function Chev({ open }: { open: boolean }) {
  return (
    <svg className={`ml-auto size-4 shrink-0 text-faint transition-transform duration-200 ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function DashLink({ n, active, drag, onLink }: { n: NavSection; active: boolean; drag: DragApi; onLink: () => void }) {
  return (
    <a
      className={`${rowClass(active)} ${drag.draggingId === 'sec:' + n.key ? draggingLook : ''} ${drag.editable ? 'cursor-grab' : 'cursor-pointer'}`}
      href={'#' + n.href}
      data-top={n.key}
      onClick={onLink}
      {...drag.props('sec:' + n.key, n.key, { kind: 'sec' })}
    >
      <Icon name={n.icon} className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{n.label}</span>
    </a>
  );
}

interface SectionProps {
  n: NavSection;
  open: boolean;
  active: { box: string; href: string } | null;
  drag: DragApi;
  onToggle: (e: MouseEvent) => void;
  onLink: () => void;
}

export function SidebarSection({ n, open, active, drag, onToggle, onLink }: SectionProps) {
  const groups = n.groups || [];
  const many = isMany(n);
  const hasActive = !!active && groups.some(g => itemBox(n, g.title) === active.box);
  const secId = 'sec:' + n.key;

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
              className={`flex items-center gap-3 rounded-lg py-2 pr-2 pl-4 text-body no-underline ${ease} ${on ? 'bg-primary-l font-semibold text-primary' : 'text-control hover:bg-soft hover:text-head'} ${drag.draggingId === id ? draggingLook : ''} ${drag.editable ? 'cursor-grab' : ''}`}
              {...drag.props(id, href, { kind: 'item', box })}
            >
              <span className={`h-px w-3 shrink-0 ${on ? 'bg-primary' : 'bg-faint'}`} />
              <span className="min-w-0 flex-1 leading-tight">{label}</span>
            </a>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={`w-full ${drag.draggingId === secId ? draggingLook : ''} ${drag.editable ? 'cursor-grab' : ''}`}
      data-sec={n.key}
      {...drag.props(secId, n.key, { kind: 'sec' })}
    >
      <button type="button" aria-expanded={open} onClick={onToggle} className={`${rowClass(hasActive && !open)} cursor-pointer ${open ? 'text-head' : ''}`}>
        <Icon name={n.icon} className="size-5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{n.label}</span>
        <Chev open={open} />
      </button>
      {open && (
        <div className="mt-0.5 mb-1.5 pl-3" data-gbox={n.key}>
          {groups.map(g => {
            const t = g.title || '';
            if (!(many && g.title)) return links(t);
            const box = itemBox(n, t);
            const id = 'grp:' + box;
            return (
              <div key={t} className={`pb-1 ${drag.draggingId === id ? draggingLook : ''} ${drag.editable ? 'cursor-grab' : ''}`} {...drag.props(id, t, { kind: 'grp', sec: n.key })}>
                <div className={`px-4 pt-2.5 pb-1 text-caption font-bold tracking-wider uppercase ${active?.box === box ? 'text-primary' : 'text-faint'}`}>{g.title}</div>
                {links(t)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
