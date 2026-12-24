// Umumiy qidiruv: talaba, guruh, o'qituvchi, lid, xodim (ism yoki telefon). Ctrl+K — qidiruvga o'tish.
import { useEffect, useRef, useState } from 'react';
import { store } from '@/services/store';
import type { BaseRecord } from '@/utils/types';

interface Hit { href?: string; name: string; sub: string }

type Rec = BaseRecord & { fullname?: string; name?: string; phone?: string };

function search(q: string): Hit[] {
  const out: Hit[] = [];
  const add = (col: string, label: string, route: (r: Rec) => string, f: (r: Rec) => string) =>
    ((store.data[col] || []) as Rec[]).forEach(r => {
      if (f(r).toLowerCase().includes(q)) out.push({ href: '#' + route(r), name: String(r.fullname || r.name), sub: `${label}${r.phone ? ' · ' + r.phone : ''}` });
    });
  add('students', 'Talaba', r => '/students/' + r.id, r => (r.fullname || '') + (r.phone || ''));
  add('groups', 'Guruh', r => '/groups/' + r.id, r => r.name || '');
  add('teachers', "O'qituvchi", r => '/teachers/' + r.id, r => (r.fullname || '') + (r.phone || ''));
  add('lids', 'Lid', () => '/lids', r => (r.name || '') + (r.phone || ''));
  add('workers', 'Xodim', () => '/settings/workers', r => (r.fullname || '') + (r.phone || ''));
  return out.slice(0, 12);
}

export function GlobalSearch() {
  const [value, setValue] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  // joy tor bo'lsa qisqa yozuv (qobiq qurilgandagi kenglik bo'yicha)
  const [placeholder] = useState(() => innerWidth < 700 ? 'Qidirish…' : "Qidirish (talaba, guruh, o'qituvchi, lid, telefon)  —  Ctrl+K");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); } };
    const onClick = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setShown(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);

  const onInput = (v: string) => {
    setValue(v);
    const q = v.trim().toLowerCase();
    if (q.length < 2) return setShown(false);
    setHits(search(q));
    setShown(true);
  };
  const pick = () => { setShown(false); setValue(''); };

  return (
    <div ref={wrap} className="relative mx-auto max-w-155 flex-1">
      <input id="gs" ref={input} value={value} onChange={e => onInput(e.target.value)} placeholder={placeholder} className="w-full rounded-control border border-primary px-3 py-2 outline-none" />
      <div id="gsr" className={`absolute top-10.5 right-0 left-0 z-50 max-h-90 overflow-auto rounded-pop border border-line bg-white shadow-card ${shown ? '' : 'hidden'}`}>
        {hits && (hits.length
          ? hits.map((h, i) => (
            <a key={i} href={h.href} onClick={pick} className="block border-b border-result-line px-3.5 py-2.25 text-body text-subtle hover:text-primary">
              {h.name}<small className="ml-2 text-muted">{h.sub}</small>
            </a>
          ))
          : <a onClick={pick} className="block border-b border-result-line px-3.5 py-2.25 text-body text-subtle hover:text-primary">Hech narsa topilmadi</a>)}
      </div>
    </div>
  );
}
