// Davomat tanlov paneli (katak yoki sana ustida): ✓ keldi, S sababli, ✕ kelmadi, ⟲ tozalash (sana ustida — «Dam olish» ham)
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from '@/components/common/toast';

export const ATT_LBL: Record<string, string> = { Keldi: 'Keldi', Sababli: 'Sababli', Kelmadi: 'Kelmadi' };
// [qiymat, belgi, ko'rinish, tanlangan holat]
const OPTS: [string, string, string, string][] = [
  ['Keldi', '✓', 'border-att-y hover:bg-att-y', 'bg-att-y text-white'],
  ['Sababli', 'S', 'border-att-s hover:bg-att-s', 'bg-att-s text-white'],
  ['Kelmadi', '✕', 'border-att-n hover:bg-att-n', 'bg-att-n text-white'],
  ['', '⟲', 'border-chip-line hover:border-hint hover:bg-hint', ''],
];
const IDLE: Record<string, string> = { Keldi: 'text-att-y', Sababli: 'text-att-s', Kelmadi: 'text-att-n', '': 'text-subtle' };
const btn = 'h-6.5 cursor-pointer rounded-att-pop border-[1.5px] font-semibold hover:text-white disabled:cursor-wait disabled:opacity-50';

interface Props { anchor: HTMLElement; cur: string; all: boolean; hol: boolean; onPick: (v: string) => unknown; onClose: () => void }

function AttPopup({ anchor, cur, all, hol, onPick, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  // sana/katak ustida (sig'masa — ostida), ekran chetidan chiqmasin
  useLayoutEffect(() => {
    const p = ref.current!, r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    p.style.top = (r.top - h - 6 < 8 ? r.bottom + 6 : r.top - h - 6) + 'px';
  }, [anchor]);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const t = setTimeout(() => { document.addEventListener('mousedown', out, true); document.addEventListener('keydown', key, true); window.addEventListener('scroll', onClose, true); });
    return () => { clearTimeout(t); document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', key, true); window.removeEventListener('scroll', onClose, true); };
  }, [onClose]);
  const pick = async (v: string) => {
    setBusy(true);
    try { await onPick(v); } catch (err) { toast((err as Error).message, 'err'); }
    onClose();
  };
  return (
    <div ref={ref} className="fixed z-1000 flex items-center gap-1 rounded-full border border-line bg-white px-1.5 py-1 shadow-att-pop">
      {all && <small className="px-1 text-label text-muted">Hammasi:</small>}
      {OPTS.map(([v, t, cls, on]) => (
        <button
          key={t}
          type="button"
          disabled={busy}
          title={`${all ? 'Hammasi — ' : ''}${v ? ATT_LBL[v] : 'Tozalash'}`}
          className={`${btn} w-7.5 text-body ${cls} ${v && v === cur ? on : `bg-white ${IDLE[v]}`}`}
          onClick={() => pick(v)}
        >
          {t}
        </button>
      ))}
      {hol && (
        <button type="button" disabled={busy} title="Shu kunni dam olish qilish" className={`${btn} border-leave-line bg-leave-bg px-2 text-small text-leave`} onClick={() => pick('__hol')}>
          Dam olish
        </button>
      )}
    </div>
  );
}

let closeOpen: (() => void) | null = null;

export function attPop(anchor: HTMLElement, cur: string, onPick: (v: string) => unknown, all = false, hol = false) {
  closeOpen?.();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const close = () => { if (closeOpen === close) closeOpen = null; root.unmount(); host.remove(); };
  closeOpen = close;
  root.render(<AttPopup anchor={anchor} cur={cur} all={all} hol={hol} onPick={onPick} onClose={close} />);
}
