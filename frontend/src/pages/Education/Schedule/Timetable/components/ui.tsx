// Dars jadvali uchun umumiy kichik qismlar: ikonkalar, tugma klasslari, so'rov oynasi (dlg) va o'ng panel (drawer)
import { useEffect, useRef, type ReactNode } from 'react';
import { toast } from '@/components/common/toast';
import { buttonClass } from '@/components/common/Button';
import { openDialog } from '@/components/common/Modal';

const IC: Record<string, string> = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  dl: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  sl: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  warn: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  door: '<path d="M11 20H2"/><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z"/><path d="M11 4H8a2 2 0 0 0-2 2v14"/><path d="M14 12h.01"/><path d="M22 20h-3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  l: '<path d="m15 18-6-6 6-6"/>', r: '<path d="m9 18 6-6-6-6"/>',
};
// Ikonka: odatda 16px; tugma ichida 15px (eski .btn svg qoidasi)
export function Ic({ n, className = 'size-4 flex-none' }: { n: string; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC[n] }} />;
}
export const BTN_IC = 'size-btn-icon flex-none';

// Oddiy tugma (brauzer chegarasi va foni olib tashlangan) — eski «button{font:inherit;cursor:pointer}»
export const RAW = 'cursor-pointer font-[inherit]';
// .btn ko'rinishi (chop etishda yashiriladi, eski @media print .btn qoidasi kabi)
export const btn = (v: 'default' | 'primary' | 'danger' | 'ok' = 'default', s: 'md' | 'sm' = 'md', extra = '') => buttonClass(v, s, `print:hidden ${extra}`);
// Eski .btn:disabled uslubsiz edi — o'chirilgan tugma ham odatdagidek ko'rinadi
export const btnPlain = (v: 'default' | 'primary' = 'default') => btn(v).replace(' disabled:cursor-default disabled:opacity-60', '');
// Maydon ko'rinishi (eski input/select/textarea qoidasi), ichki bo'shliqsiz
export const FRAME = 'rounded-control border border-input-line bg-white font-[inherit] text-control outline-none focus:border-primary focus:shadow-focus';
export const INP = `${FRAME} max-w-full px-2.5 py-2`;
export const CHK = 'size-4 p-0 accent-primary';
export const MUTED = 'text-muted';

// Ochiq oyna bormi (tahrir paytida yangilanmasin, Ctrl+Z ishlamasin)
export const anyOverlay = () => !!document.querySelector('.overlay, [aria-modal="true"]');
// Esc faqat eng oxirgi oynani yopadi (eski: body'dagi oxirgi div shu oyna bo'lsa)
const isLastDiv = (host: HTMLElement) => { const divs = document.body.querySelectorAll(':scope > div'); return divs[divs.length - 1] === host; };

// Oyna qobig'i (eski .overlay > .modal)
export const OVERLAY = 'fixed inset-0 z-100 flex items-start justify-center overflow-y-auto bg-overlay px-4 py-10';
const WIDTH = { sm: 'max-w-modal-sm', '': 'max-w-modal', lg: 'max-w-modal-lg' };
export function Shell({ title, size = '', onX, children, footer }: { title: ReactNode; size?: 'sm' | '' | 'lg'; onX: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className={OVERLAY} onMouseDown={e => { if (e.target === e.currentTarget) onX(); }}>
      <div className={`w-full rounded-modal bg-white shadow-modal ${WIDTH[size]}`} role="dialog" aria-modal="true">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="m-0 text-heading text-head">{title}</h3>
          <button type="button" onClick={onX} className={`${RAW} border-none bg-transparent text-close leading-none text-faint`}>&times;</button>
        </header>
        <div className="px-5 py-4.5">{children}</div>
        {footer !== undefined && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</footer>}
      </div>
    </div>
  );
}

// So'rov oynasi (Promise): bosilgan tugma qiymati va maydon qiymati qaytadi
export interface DlgButton { t: ReactNode; v: string; cls?: 'primary' | 'danger' | '' }
export interface DlgOpts { title: ReactNode; body: ReactNode; buttons: DlgButton[]; size?: 'sm' | '' | 'lg'; field?: 'textarea' | 'input'; placeholder?: string; required?: boolean }
export function dlg(o: DlgOpts): Promise<{ v: string; val?: string }> {
  return new Promise(resolve => {
    openDialog(close => <Dlg o={o} done={(v, val) => { close(); resolve({ v, val }); }} />);
  });
}
function Dlg({ o, done }: { o: DlgOpts; done: (v: string, val?: string) => void }) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const click = (v: string) => {
    if (v && o.required && !ref.current?.value.trim()) { ref.current?.focus(); toast("Maydonni to'ldiring", 'err'); return; }
    done(v, ref.current?.value);
  };
  const size = o.size ?? 'sm';
  return (
    <Shell title={o.title} size={size} onX={() => done('')} footer={o.buttons.map(b => <button key={b.v} type="button" className={btn(b.cls || 'default')} onClick={() => click(b.v)}>{b.t}</button>)}>
      {o.body}
      {o.field === 'textarea' && <textarea ref={ref} rows={3} placeholder={o.placeholder} className={INP} />}
      {o.field === 'input' && <input ref={ref} placeholder={o.placeholder} className={INP} />}
    </Shell>
  );
}

// O'ng tomondan chiqadigan panel (eski drawer). body(close) — ichki qism; close() — yopadi
export interface DrawerOpts { title: ReactNode; label: string; sub?: ReactNode; body: (close: () => void) => ReactNode; foot?: (close: () => void) => ReactNode }
export function drawer(o: DrawerOpts): () => void {
  return openDialog(c => <DrawerFrame title={o.title} label={o.label} sub={o.sub} close={c} foot={o.foot?.(c)}>{o.body(c)}</DrawerFrame>);
}
export function DrawerFrame({ title, label, sub, close, children, foot }: { title: ReactNode; label: string; sub?: ReactNode; close: () => void; children: ReactNode; foot?: ReactNode }) {
  const ov = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ov.current!.parentElement!;
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape' && isLastDiv(host)) close(); };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);
  return (
    <div ref={ov} className="fixed inset-0 z-100 flex items-stretch justify-end overflow-hidden bg-overlay p-0" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <aside className="flex h-full w-tt-drawer flex-col bg-white shadow-tt-drawer animate-tt-in" role="dialog" aria-modal="true" aria-label={label}>
        <header className="flex items-start gap-2.5 border-b border-line px-5 py-4 max-jx:px-3.5">
          <div><h3 className="text-heading">{title}</h3>{sub ? <small className="mt-0.75 block text-field text-muted">{sub}</small> : null}</div>
          <button type="button" aria-label="Yopish" onClick={close} className={`${RAW} ml-auto border-none bg-transparent text-close leading-none text-faint`}>&times;</button>
        </header>
        <div className="flex-1 overflow-auto px-5 py-4 max-jx:px-3.5">{children}</div>
        {foot ? <footer className="flex items-center gap-2 border-t border-line px-5 py-3 max-jx:px-3.5">{foot}</footer> : null}
      </aside>
    </div>
  );
}

// Oddiy oyna (eski core modal(): footer'siz), birinchi maydonga fokus (focus=false — ichi keyin chiziladigan oynalar)
export function openModal(title: ReactNode, size: 'sm' | '' | 'lg', body: (close: () => void) => ReactNode, focus = true) {
  return openDialog(c => <ModalBox title={title} size={size} close={c} focus={focus}>{body(c)}</ModalBox>);
}
function ModalBox({ title, size, close, focus, children }: { title: ReactNode; size: 'sm' | '' | 'lg'; close: () => void; focus: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focus) ref.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus(); }, []);
  return <div ref={ref} className="contents"><Shell title={title} size={size} onX={close}>{children}</Shell></div>;
}

// Oddiy jadval (eski .tbl), sahifalashsiz
export const TBL = 'w-full border-collapse text-body';
export const TH = 'cursor-default border-b border-line p-2.5 text-left text-label font-semibold tracking-th whitespace-nowrap text-ink uppercase';
export const TD = 'border-b border-row-line p-2.5 align-middle';
export const TR = 'hover:bg-row-hover';
