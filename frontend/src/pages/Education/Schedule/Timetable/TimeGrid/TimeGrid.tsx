// Vaqt jadvali (kunlik va haftalik — o'qituvchi/xona): vertikal yoki gorizontal, darsni surish va chetidan tortish
import type { CSSProperties } from 'react';
import { toast } from '@/components/common/toast';
import { applyChange, draw, flags, getRoot } from '../actions';
import { D, DF, DS, GUT, LANE, M, PPM, gCode, lessonLabel, overCap, r5, rName, st, subj, tName, tShort, tashNowMin, toHM, toMin, tracksOf, viewItems, wd, type Item, type Track } from '../model';
import { openLesson } from '../Lesson/LessonDrawer';

// Joriy geometriya (surish uchun)
let G: { dir: 'v' | 'h'; ppm: number; lane: number; t0: number; t1: number; tracks: Track[]; L: number; W: number } | null = null;

// eski «card muted» (padding 40px, markazda)
export const EMPTY = 'rounded-card bg-card p-10 text-center text-muted shadow-card';
const TH = 'flex flex-none flex-col justify-center overflow-hidden border-r border-tt-border px-2 py-1.5 text-field font-bold text-ellipsis whitespace-nowrap text-head';
const THS = (unk?: boolean) => `text-tiny font-medium ${unk ? 'text-warn' : 'text-muted'}`;
const STICKY_HEAD = 'sticky top-0 z-6 flex border-b border-tt-border bg-soft print:static';
const CORNER = 'sticky left-0 z-7 flex flex-none items-center justify-center border-r border-tt-border bg-tt-corner text-small font-bold text-head print:static';

// Karta klasslari (eski .jx-card qoidalari ustunligi saqlangan: .ov soyasi, .sel chizig'i, .moving)
export const SEL_ON = ['outline-2', 'outline-solid', 'outline-primary', 'outline-offset-1', 'z-4'];
function cardCls(it: Item, drag: boolean) {
  const ov = !!it.override && !it.cancelled;
  return [
    'absolute box-border overflow-hidden rounded-icon border border-l-4 border-tt-card-line border-l-(--c) py-0.75 pr-1.5 pl-1.75 text-label leading-tt-card text-tt-ink select-none hover:z-3',
    ov ? 'shadow-tt-ov' : 'shadow-tt-card hover:shadow-tt-card-hover',
    !it.teacherId ? 'border-dashed' : '',
    it.cancelled ? 'bg-soft-2 line-through opacity-50' : 'bg-tt-card',
    drag ? 'cursor-grab touch-none' : 'cursor-pointer',
    'print:shadow-none print:[print-color-adjust:exact]',
  ].join(' ');
}
// Tanlangan karta (bir marta bosilganda)
export function setSel(card: HTMLElement, on: boolean) {
  if (on) { card.classList.add(...SEL_ON); card.classList.remove('hover:z-3'); card.dataset.sel = '1'; }
  else { card.classList.remove(...SEL_ON); card.classList.add('hover:z-3'); delete card.dataset.sel; }
}
// Surilayotgan karta
function setMoving(card: HTMLElement) {
  const sel = card.dataset.sel === '1';
  card.classList.remove('hover:z-3', 'hover:shadow-tt-card-hover', 'shadow-tt-card', 'cursor-grab');
  card.classList.add('cursor-grabbing', 'opacity-92', 'shadow-tt-moving', ...(sel ? [] : ['outline-2', 'outline-dashed', 'outline-primary', 'z-9']));
}

function Card({ it, style }: { it: Item; style: CSSProperties }) {
  const cap = overCap(it); const drag = D.perms.edit && !it.cancelled;
  const where = st.view === 'week' ? rName(it.roomId) : '';
  const days = it.shownDays ? it.shownDays.map(d => DS[d]).join(', ') : '';
  const tip = [lessonLabel(it), tName(it.teacherId) || "O'qituvchi biriktirilmagan", `${it.start}–${it.end}`, rName(it.roomId), `${it.studentCount ?? '?'} o'quvchi`, it.status === 'tekshirilsin' ? 'Holat: tekshirilsin (importdagi kesishuv)' : '', it.override ? `Bir martalik: ${it.override.reason || ''}` : ''].filter(Boolean).join('\n');
  return (
    <div className={cardCls(it, drag)} data-card data-drag={drag ? '1' : undefined} data-id={it.id} data-day={it.day || ''} style={style} title={tip}>
      <div className="flex flex-wrap items-center gap-1 text-small">
        <b>{gCode(it)}</b>
        {it.subgroup ? <span className="rounded-tag bg-head px-1.25 text-caption font-bold text-white">{it.subgroup}</span> : null}
        {cap ? <span className="rounded-tag border border-tt-amber bg-tt-amber-l px-1 text-caption font-bold text-tt-amber-ink" title={`Sig'imdan oshgan: ${it.studentCount}/${cap}`}>{`⚠ ${it.studentCount}/${cap}`}</span> : null}
        {it.override ? <span className="rounded-tag bg-info-l px-1 text-tt10 text-tt-cyan-ink">{it.cancelled ? 'bekor' : '1 kunlik'}</span> : null}
        {days ? <span className="rounded-tag bg-tt-corner px-1.25 text-caption font-bold text-primary-d">{days}</span> : null}
      </div>
      <div className="overflow-hidden font-semibold text-ellipsis whitespace-nowrap">{subj(it.subjectId)}</div>
      <div className={`overflow-hidden text-ellipsis whitespace-nowrap text-subtle ${st.dir === 'h' ? 'hidden' : ''}`}>{it.teacherId ? tShort(it.teacherId) : <i>o'qituvchi yo'q</i>}</div>
      <div className="overflow-hidden text-tiny text-ellipsis whitespace-nowrap text-subtle tabular-nums"><span data-time>{`${it.start}–${it.end}`}</span>{` · 👥${it.studentCount ?? '?'}${it.passed != null ? ` · ✓${it.passed}` : ''}${where ? ' · ' + where : ''}`}</div>
      {D.perms.edit && !it.cancelled ? <div data-rs className={st.dir === 'v' ? 'absolute right-0 bottom-0 left-0 h-1.75 cursor-ns-resize' : 'absolute top-0 right-0 bottom-0 w-1.75 cursor-ew-resize'} /> : null}
    </div>
  );
}

export function TimeGrid({ items }: { items: Item[] }) {
  const dir = st.dir, gut = GUT[dir]; let ppm: number = PPM[dir][st.zoom], lane = LANE[dir];
  const tracks = tracksOf(items);
  if (!tracks.length) return <div className={EMPTY}>Tanlangan filtr bo'yicha xona yoki dars yo'q</div>;
  const all = items.flatMap(i => [toMin(i.start), toMin(i.end)]);
  const t0 = Math.floor(Math.min(toMin(D.settings.work_start), ...all) / 60) * 60, t1 = Math.ceil(Math.max(toMin(D.settings.work_end), ...all) / 60) * 60;
  // Ustunlar ekran kengligini to'ldiradi: xona kam bo'lsa o'ng tomonda bo'sh joy qolmaydi
  const rootEl = getRoot(); const cs = rootEl ? getComputedStyle(rootEl) : null;
  const avail = (rootEl?.clientWidth || 1200) - (cs ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 0) - gut - 30;
  if (dir === 'v') lane = Math.max(lane, Math.floor(avail / tracks.reduce((s, t) => s + t.lanes, 0)));
  else ppm = Math.max(ppm, avail / (t1 - t0));
  const L = (t1 - t0) * ppm; let off = 0;
  for (const t of tracks) { t.off = off; t.size = t.lanes * lane; off += t.size; }
  const W = off; G = { dir, ppm, lane, t0, t1, tracks, L, W };
  const pos = (it: Item, t: Track): CSSProperties => { const a = (toMin(it.start) - t0) * ppm, len = (toMin(it.end) - toMin(it.start)) * ppm; return dir === 'v' ? { left: t.off + it._lane! * lane + 3, top: a, width: lane - 6, height: Math.max(18, len - 2) } : { top: t.off + it._lane! * lane + 3, left: a, height: lane - 6, width: Math.max(24, len - 2) }; };
  const col = (it: Item) => M.subjects.get(it.subjectId)?.color || '#5272be';
  const cards = tracks.flatMap(t => t.items.map(it => <Card key={`${it.id}:${it.day || ''}`} it={it} style={{ ...pos(it, t), '--c': col(it) } as CSSProperties} />));
  const hours: number[] = []; for (let m = t0; m <= t1; m += 60) hours.push(m);
  const ticks: number[] = []; for (let m = t0; m < t1; m += st.zoom) ticks.push(m);
  const paras = D.periods.map(p => ({ n: p.number, a: (toMin(p.start_time) - t0) * ppm, len: (toMin(p.end_time) - toMin(p.start_time)) * ppm, t: `${p.start_time}–${p.end_time}` }));
  const now = st.view === 'day' && st.date === D.today ? tashNowMin() : null;
  const nowLine = now != null && now >= t0 && now <= t1 ? (
    <div data-now className={`pointer-events-none absolute z-4 bg-bad print:hidden ${dir === 'v' ? 'right-0 left-0 h-0.5' : 'top-0 bottom-0 w-0.5'}`} style={dir === 'v' ? { top: (now - t0) * ppm } : { left: (now - t0) * ppm }}>
      <span className="absolute -top-2 left-0.5 rounded bg-bad px-1 text-tt10 text-white">{toHM(now)}</span>
    </div>
  ) : null;
  const stripe: CSSProperties = { backgroundSize: dir === 'v' ? `100% ${st.zoom * ppm}px` : `${st.zoom * ppm}px 100%` };
  const editable = D.perms.edit && !(window.innerWidth < 700);
  const layer = (w: number, h: number) => (
    <div data-layer className={`absolute top-0 z-2 ${editable ? 'cursor-copy' : ''}`} data-ed={editable ? '1' : undefined} style={{ left: gut, width: w, height: h }}
      onPointerDown={e => onDown(e.nativeEvent, e.currentTarget)} onDoubleClick={e => onDbl(e.nativeEvent, e.currentTarget)}>{cards}{nowLine}</div>
  );
  const SCROLL = 'relative max-h-tt-scroll min-h-80 overflow-auto rounded-card border border-tt-border bg-white max-jx:max-h-tt-scroll-n print:max-h-none print:overflow-visible print:border-0';
  if (dir === 'v') {
    return (
      <div data-scroll className={SCROLL}><div data-print-grid style={{ width: gut + W }}>
        <div className={STICKY_HEAD}><div className={CORNER} style={{ width: gut }}>Vaqt</div>{tracks.map(t => <div key={t.key} className={TH} style={{ width: t.size }} title={t.label}>{t.label}<small className={THS(t.unknown)}>{`${t.sub}${t.items.length ? ` · ${t.items.filter(i => !i.cancelled).length} dars` : ''}`}</small></div>)}</div>
        <div className="relative flex" style={{ height: L }}>
          <div className="sticky left-0 z-5 h-full flex-none border-r border-tt-border bg-tt-gut print:static" style={{ width: gut }}>
            {paras.map((p, i) => <div key={'p' + i} className="absolute left-0.75 flex w-5 items-center justify-center rounded-badge border border-tt-chip-line bg-primary-l text-caption text-primary-d" style={{ top: p.a, height: p.len }} title={`${p.n}-para ${p.t}`}><b>{p.n}</b></div>)}
            {hours.map(m => <div key={'h' + m} className="absolute right-1.5 translate-y-px text-tiny text-hint tabular-nums" style={{ top: (m - t0) * ppm }}>{toHM(m)}</div>)}
          </div>
          <div className="flex h-full">{tracks.map(t => <div key={t.key} className="h-full flex-none border-r border-tt-grid bg-tt-vgrid" style={{ width: t.size, ...stripe }} />)}</div>
          {layer(W, L)}
        </div>
      </div></div>
    );
  }
  return (
    <div data-scroll className={SCROLL}><div data-print-grid style={{ width: gut + L }}>
      <div className={STICKY_HEAD}><div className={CORNER} style={{ width: gut }}>{st.view === 'week' ? 'Kun' : 'Xona'}</div>
        <div className="relative h-11 flex-none" style={{ width: L }}>
          {paras.map((p, i) => <div key={'p' + i} className="absolute top-0.5 flex h-4 items-center justify-center overflow-hidden rounded-badge border border-tt-chip-line bg-primary-l text-tt10 whitespace-nowrap text-primary-d" style={{ left: p.a, width: p.len }} title={p.t}>{`${p.n}-para`}</div>)}
          {ticks.map(m => <div key={m} className={`absolute bottom-0 border-l pl-0.75 text-caption leading-none whitespace-nowrap text-hint ${m % 60 ? 'h-3 border-tt-border' : 'h-5.5 border-tt-border2 font-semibold'}`} style={{ left: (m - t0) * ppm }}>{m % 60 && st.zoom > 15 ? '' : toHM(m)}</div>)}
        </div>
      </div>
      <div className="relative" style={{ height: W }}>
        {tracks.map(t => (
          <div key={t.key} className="flex border-b border-tt-grid" style={{ height: t.size }}>
            <div className="sticky left-0 z-5 flex flex-none flex-col justify-center border-r border-tt-border bg-tt-gut px-2.5 py-1 text-field font-bold text-head print:static" style={{ width: gut }}>{t.label}<small className={THS(t.unknown)}>{t.sub}</small></div>
            <div className="h-full flex-none bg-tt-hgrid" style={{ width: L, ...stripe }} />
          </div>
        ))}
        {layer(L, W)}
      </div>
    </div></div>
  );
}

const trackAt = (layer: HTMLElement, cx: number, cy: number) => { const r = layer.getBoundingClientRect(); const v = G!.dir === 'v' ? cx - r.left : cy - r.top; return G!.tracks.find(t => v >= t.off && v < t.off + t.size) || null; };
const minAt = (layer: HTMLElement, cx: number, cy: number) => { const r = layer.getBoundingClientRect(); return G!.t0 + (G!.dir === 'v' ? cy - r.top : cx - r.left) / G!.ppm; };

// Ikki marta bosish: kartada — tahrirlash oynasi, bo'sh joyda — yangi dars (F-16)
function onDbl(e: MouseEvent, layer: HTMLElement) {
  if (flags.busy || flags.dragging) return;
  const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
  if (card) { const it = viewItems().find(x => x.id === +card.dataset.id! && String(x.day || '') === card.dataset.day); if (it) openLesson(M.les.get(it.id)!, null, it); return; }
  if (!D.perms.edit || e.target !== layer) return;
  const t = trackAt(layer, e.clientX, e.clientY); if (!t) return;
  const start = Math.max(G!.t0, Math.floor(minAt(layer, e.clientX, e.clientY) / 5) * 5);
  const pre: Record<string, unknown> = { start: toHM(start), end: toHM(Math.min(start + 80, 24 * 60 - 5)) };
  if (st.view === 'week') { pre.days = [t.key]; if (st.wk.kind === 'room') pre.roomId = +st.wk.id; if (st.wk.kind === 'teacher') pre.teacherId = +st.wk.id; if (st.wk.kind === 'group') pre.groupIds = [+st.wk.id]; }
  else { pre.roomId = t.key; pre.days = st.view === 'day' ? [wd(st.date)] : st.view === 'odd' ? [1, 3, 5] : [2, 4, 6]; }
  openLesson(null, pre);
}

// Jadval balandligi ekranga moslanadi: pastki qator doim ko'rinadi
export function fitHeight() {
  const root = getRoot(); const narrow = window.innerWidth < 700;
  const gw = root?.querySelector<HTMLElement>('[data-gw]'); if (gw) { const top = gw.getBoundingClientRect().top + window.scrollY; const foot = document.querySelector<HTMLElement>('.app-foot, footer.foot, .footer')?.offsetHeight || 48; gw.style.minHeight = narrow ? '' : Math.max(420, window.innerHeight - top - foot - 16) + 'px'; }
  const sc = root?.querySelector<HTMLElement>('[data-scroll]'); if (!sc) return;
  const top = sc.getBoundingClientRect().top; const foot = root!.querySelector<HTMLElement>('[data-foot], [data-pfoot]')?.offsetHeight || 40;
  sc.style.maxHeight = Math.max(320, window.innerHeight - Math.max(top, 60) - foot - 24) + 'px';
}
// Bugun — hozirgi vaqt chizig'iga aylantirish (bir marta)
export function scrollToNow() {
  const root = getRoot(); const sc = root?.querySelector<HTMLElement>('[data-scroll]'); const nl = root?.querySelector<HTMLElement>('[data-now]');
  if (!root?.querySelector('[data-layer]')) return;
  if (sc && nl && !st._scrolled) { st._scrolled = true; if (st.dir === 'v') sc.scrollTop = Math.max(0, nl.offsetTop - 120); else sc.scrollLeft = Math.max(0, nl.offsetLeft - 200); }
}

function onDown(e: PointerEvent, layer: HTMLElement) {
  if (e.button > 0 || flags.busy) return;
  const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
  if (!card) return; // bo'sh joy — ikki marta bosilganda yangi dars (onDbl)
  const it = viewItems().find(x => x.id === +card.dataset.id! && String(x.day || '') === card.dataset.day);
  if (!it) return;
  const g = G!;
  const canDrag = card.dataset.drag === '1' && layer.dataset.ed === '1' && !it.override;
  const resizing = !!(e.target as HTMLElement).closest('[data-rs]') && canDrag;
  const sx = e.clientX, sy = e.clientY, s0 = toMin(it.start), e0 = toMin(it.end), dur = e0 - s0;
  const orig = card.getAttribute('style'); const origCls = card.className;
  const tOrig = g.tracks.find(t => t.items.some(x => x.id === it.id && (x.day || 0) === (it.day || 0))) || trackAt(layer, sx, sy)!;
  let moved = false, ns = s0, ne = e0, nt = tOrig;
  const sc = getRoot()!.querySelector<HTMLElement>('[data-scroll]');
  card.setPointerCapture(e.pointerId);
  const mv = (ev: PointerEvent) => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!canDrag) return;
    if (!moved) setMoving(card);
    moved = true; flags.dragging = true;
    const d = (g.dir === 'v' ? dy : dx) / g.ppm;
    if (resizing) { ne = Math.min(s0 + 300, Math.max(s0 + 15, r5(e0 + d))); ns = s0; }
    else { ns = Math.max(g.t0, Math.min(g.t1 - dur, r5(s0 + d))); ne = ns + dur; nt = trackAt(layer, ev.clientX, ev.clientY) || nt; }
    const a = (ns - g.t0) * g.ppm, len = (ne - ns) * g.ppm, lane = g.lane;
    card.style.cssText = (g.dir === 'v' ? `left:${nt.off + 3}px;top:${a}px;width:${lane - 6}px;height:${len - 2}px` : `top:${nt.off + 3}px;left:${a}px;height:${lane - 6}px;width:${len - 2}px`) + `;--c:${card.style.getPropertyValue('--c')}`;
    card.querySelector('[data-time]')!.textContent = `${toHM(ns)}–${toHM(ne)}${nt !== tOrig ? ' → ' + (st.view === 'week' ? DS[nt.key] : rName(nt.key)) : ''}`;
    if (sc) { const r = sc.getBoundingClientRect(); const E = 40; if (ev.clientY > r.bottom - E) sc.scrollTop += 12; else if (ev.clientY < r.top + E) sc.scrollTop -= 12; if (ev.clientX > r.right - E) sc.scrollLeft += 12; else if (ev.clientX < r.left + E) sc.scrollLeft -= 12; }
  };
  const up = async () => {
    card.removeEventListener('pointermove', mv); card.removeEventListener('pointerup', up); card.removeEventListener('pointercancel', up);
    flags.dragging = false;
    if (!moved) { getRoot()!.querySelectorAll<HTMLElement>('[data-card][data-sel]').forEach(c => setSel(c, false)); setSel(card, true); return; }
    const l = M.les.get(it.id)!;
    if (ns === s0 && ne === e0 && nt === tOrig) { card.setAttribute('style', orig || ''); card.className = origCls; return; }
    const changes: Record<string, unknown> = { start: toHM(ns), end: toHM(ne) };
    const action = resizing ? 'resize' : 'move';
    if (st.view === 'week') {
      if (nt.key !== it.day) { // boshqa kunga
        if (l.days.includes(nt.key)) { toast(`Bu dars ${DF[nt.key]} kuni allaqachon bor`, 'err'); return draw(); }
        if (l.days.length === 1) return applyChange(l, { ...changes, days: [nt.key] }, action, [], { scope: 'all' });
        return applyChange(l, { ...changes, days: [nt.key] }, action, [], { scope: 'day', day: it.day });
      }
      return applyChange(l, changes, action, [it.day!]);
    }
    if (nt.key !== l.roomId) changes.roomId = nt.key;
    return applyChange(l, changes, action, st.view === 'day' ? [wd(st.date)] : it.shownDays!);
  };
  card.addEventListener('pointermove', mv); card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
}
