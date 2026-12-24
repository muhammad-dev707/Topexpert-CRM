// Dars jadvali (TZ bo'yicha modul): kunlik / haftalik / oylik / semestr ko'rinish, surish, tortish, karta oynasi,
// Ctrl+Z, hisobotlar, Excel, chop etish. Ma'lumot: /api/schedule/all (backend/src/lib/tt/api.ts).
import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { alive, draw, flags, history, redoStack, setPage, undoStack } from './actions';
import { addD, D, ddmm, DF, DS, emptyFilters, longDate, monday, OY, params, rangeOf, reload, roomsSorted, showSun, st, stats, viewItems, wd, M, type Filters, type View, type WkKind } from './model';
import { anyOverlay, btn, BTN_IC, CHK, FRAME, Ic, RAW } from './components/ui';
import { exportXlsx, printDlg } from './components/output';
import { TimeGrid, fitHeight, scrollToNow } from './time-grid/TimeGrid';
import { GroupWeek } from './group-week/GroupWeek';
import { CalFoot, Calendar } from './calendar/Calendar';
import { OwnView } from './own/OwnView';
import { newLesson } from './lesson/LessonDrawer';
import { historyPanel } from './panels/HistoryPanel';
import { reportsPanel } from './panels/ReportsPanel';
import { settingsPanel } from './panels/SettingsPanel';

export const IBTN = `${RAW} inline-flex size-9 items-center justify-center rounded-control border border-line bg-white text-control enabled:hover:border-tt-chip-line enabled:hover:text-primary disabled:cursor-default disabled:opacity-40`;
export const NAVBTN = `${RAW} inline-flex size-7.5 items-center justify-center rounded-control border-0 bg-transparent text-subtle hover:bg-tt-hover`;
const tabBtn = (on: boolean, box = '') => `${RAW} rounded-control border-0 ${box || 'px-3.25 py-1.75'} font-medium ${box.includes('text-small') ? '' : 'text-body'} ${on ? 'bg-primary text-white' : 'bg-transparent text-subtle hover:text-primary'}`;
export const TABS = 'inline-flex flex-wrap gap-0.5';
export const BOX = 'inline-flex flex-wrap gap-0.5 rounded-icon bg-tt-hover p-0.75';
export const DNAV = 'inline-flex flex-wrap items-center gap-0.5';
export const DD = (active: boolean, today: boolean) => `${RAW} rounded-control border-0 px-2.25 py-1.5 text-body whitespace-nowrap ${active ? 'bg-primary text-tt-indigo-l' : `bg-transparent text-muted hover:bg-tt-hover ${today ? 'shadow-tt-today' : ''}`}`;
export const DDB = (active: boolean) => `ml-0.5 ${active ? 'text-white' : 'text-head'}`;
export const MLABEL = 'min-w-tt-mlabel text-center text-body font-semibold text-head';
export const FCARD = 'mb-3 flex flex-col gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5';
export const ROW = 'flex flex-wrap items-center gap-2';
export const SEARCH = 'relative m-0 shrink grow basis-tt-search max-w-tt-search-max max-jx:max-w-none max-jx:basis-full';
export const SEARCH_IN = `${FRAME} w-full py-1.75 pr-2.5 pl-8`;
const selCls = (on: boolean) => `rounded-control border px-2 py-1.75 font-[inherit] outline-none focus:border-primary focus:shadow-focus max-w-tt-sel max-jx:max-w-none max-jx:shrink max-jx:grow max-jx:basis-9/20 ${on ? 'border-primary bg-primary-l text-primary-d' : 'border-input-line bg-white text-control'}`;
export const SUBT = 'mt-0.75 text-body text-muted';
export const H2 = 'text-tt20 leading-tight max-jx:text-title';

export function ViewTabs() {
  return (
    <div className={TABS}>
      {([['day', 'Kunlik'], ['week', 'Haftalik'], ['month', 'Oylik'], ['sem', 'Semestr']] as [View, string][]).map(([v, t]) => (
        <button key={v} type="button" data-view={v} className={tabBtn(st.view === v)} onClick={() => { st.view = v; draw(); }}>{t}</button>
      ))}
    </div>
  );
}
export const goDate = (d: string) => { st.date = d; draw(); };
export const goWeek = (n: number) => { st.date = addD(st.date, n); draw(); };
export const goDay = (d: string) => { st.date = d; st.view = 'day'; draw(); };

// Qidiruv: 250ms dan keyin qayta chiziladi, kursor oxirida qoladi
let qt: ReturnType<typeof setTimeout> | undefined; let refocusQ = false;
export function SearchBox({ placeholder }: { placeholder: string }) {
  return (
    <label className={SEARCH}>
      <Ic n="search" className="absolute top-1/2 left-2.5 size-4 flex-none -translate-y-1/2 text-muted" />
      <input type="search" data-q placeholder={placeholder} defaultValue={st.q} aria-label="Qidirish" className={SEARCH_IN}
        onInput={e => { const v = e.currentTarget.value; clearTimeout(qt); qt = setTimeout(() => { st.q = v; refocusQ = true; draw(); }, 250); }} />
    </label>
  );
}

function MoreMenu() {
  const P = D.perms; const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('click', h); return () => document.removeEventListener('click', h);
  }, []);
  const item = `${RAW} flex justify-between gap-2.5 rounded-tt7 border-0 bg-transparent px-2.5 py-2 text-left text-body text-head hover:bg-primary-l`;
  return (
    <div className="relative" ref={box}>
      <button type="button" data-more className={IBTN} title="Boshqa amallar" aria-label="Boshqa amallar" onClick={e => { e.stopPropagation(); setOpen(o => !o); }}><Ic n="more" /></button>
      {open && (
        <div className="absolute top-10.5 right-0 z-40 flex min-w-tt-menu flex-col rounded-stat border border-line bg-white p-1.5 shadow-tt-menu" onClick={() => setOpen(false)}>
          {P.view === 'all' && <button type="button" data-panel="reports" className={item} onClick={reportsPanel}>Hisobotlar</button>}
          {P.history && <button type="button" data-panel="history" className={item} onClick={historyPanel}>O'zgarishlar tarixi</button>}
          <button type="button" data-print className={item} onClick={printDlg}>Chop etish</button>
        </div>
      )}
    </div>
  );
}

function Acts() {
  const P = D.perms;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {P.edit && <>
        <button type="button" data-undo className={IBTN} title="Bekor qilish (Ctrl+Z)" aria-label="Bekor qilish" disabled={!undoStack.length} onClick={() => history(true)}><Ic n="undo" /></button>
        <button type="button" data-redo className={IBTN} title="Qayta bajarish (Ctrl+Shift+Z)" aria-label="Qayta bajarish" disabled={!redoStack.length} onClick={() => history(false)}><Ic n="redo" /></button>
      </>}
      {P.export && <button type="button" data-export className={btn('default', 'md', 'max-jx:hidden')} onClick={exportXlsx}><Ic n="dl" className={BTN_IC} /> Eksport</button>}
      {P.settings && <button type="button" data-panel="settings" className={btn('default', 'md', 'max-jx:hidden')} onClick={settingsPanel}><Ic n="sl" className={BTN_IC} /> Sozlamalar</button>}
      <MoreMenu />
      {P.edit && <button type="button" data-add className={btn('primary')} onClick={() => newLesson()}><Ic n="plus" className={BTN_IC} /> Dars qo'shish</button>}
    </div>
  );
}

function Sel({ k, list, label }: { k: keyof Filters; list: [string | number, string][]; label: string }) {
  return (
    <select data-f={k} className={selCls(!!st.f[k])} aria-label={label} defaultValue={String(st.f[k])} onChange={e => { (st.f as unknown as Record<string, string>)[k] = e.currentTarget.value; draw(); }}>
      <option value="">{label}</option>
      {list.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}

function Main() {
  const P = D.perms; const today = D.today;
  const rs = roomsSorted();
  const wkList: [number, string][] = st.wk.kind === 'group' ? D.groups.map(g => [g.id, g.code + '-guruh']) : st.wk.kind === 'teacher' ? D.teachers.map(t => [t.id, t.full_name]) : rs.map(r => [r.id, r.name]);
  const wmode = ['week', 'month', 'sem'].includes(st.view);
  if (wmode && (!st.wk.id || !wkList.some(([v]) => String(v) === String(st.wk.id)))) st.wk.id = wkList[0] ? String(wkList[0][0]) : '';
  const p = params(); const items = viewItems(p); const s = stats(items);
  const wk = monday(st.date), w = wd(st.date);
  const floors = [...new Set(D.rooms.map(r => r.floor ?? '-'))].sort() as (number | string)[];
  const wkName = wkList.find(([v]) => String(v) === String(st.wk.id))?.[1] || '';

  let title = 'Dars jadvali', sub = '';
  const ends = addD(wk, 5);
  if (st.view === 'day') sub = `${DF[w]}, ${longDate(st.date)}: ${s.lessons} ta dars, ${s.students} o'quvchi, ${s.rooms} xonadan ${s.busyRooms} tasi band`;
  else if (st.view === 'week') { title = `${wkName}, haftalik jadval`; const g = st.wk.kind === 'group' ? M.groups.get(+st.wk.id) : null; sub = `${wk.slice(5, 7) === ends.slice(5, 7) ? +wk.slice(8, 10) : longDate(wk)}–${longDate(ends)}, ${s.lessons} ta dars${g?.student_count != null ? `, ${g.student_count} o'quvchi` : ''}`; }
  else if (st.view === 'month' || st.view === 'sem') {
    const r = rangeOf(); const nd = new Set(items.map(i => i.date)).size;
    const who = P.view === 'own' ? 'Mening jadvalim' : wkName;
    title = st.view === 'month' ? `${who}, ${OY[+st.date.slice(5, 7)]} ${st.date.slice(0, 4)} — oylik jadval` : `${who}, ${(r.name || '').toLowerCase()} jadvali`;
    sub = `${ddmm(r.from)}.${r.from.slice(0, 4)} – ${ddmm(r.to)}.${r.to.slice(0, 4)}: ${s.lessons} ta dars, ${nd} o'quv kuni${st.view === 'sem' ? `, ${Math.ceil((Date.parse(r.to) - Date.parse(monday(r.from))) / 6048e5)} hafta` : ''}`;
  } else sub = `${st.view === 'odd' ? 'Toq kunlar (Du, Chor, Ju)' : 'Juft kunlar (Se, Pay, Sha)'}: ${s.lessons} ta dars, ${s.busyRooms} xona band`;

  const sun = showSun();
  const gw = st.view === 'week' && st.wk.kind === 'group' && !!st.wk.id;
  const anyF = st.q || Object.values(st.f).some(Boolean);
  const bthis = monday(today) !== wk;
  let grid: ReactNode, foot: ReactNode = null;
  if (gw) grid = <GroupWeek />;
  else if (st.view === 'month' || st.view === 'sem') { grid = <Calendar items={items} />; foot = <CalFoot items={items} />; }
  else {
    grid = <TimeGrid items={items} />;
    foot = (
      <div data-foot className="sticky bottom-0 z-5 flex flex-wrap items-center gap-4.5 bg-bg px-1 py-2.5 text-body text-head">
        <span><b>{s.lessons}</b> dars</span><span><b>{s.students}</b> o'quvchi</span><span><b>{s.busyRooms}</b>{`/${s.rooms} xona band`}</span><span>O'rtacha bandlik <b>{`${s.occupancy}%`}</b></span>
        {P.edit && <span className="text-muted">Tahrirlash — darsni 2 marta bosing · surish va chetidan tortish mumkin · bo'sh joyni 2 marta bosib dars qo'shing</span>}
      </div>
    );
  }
  return (
    <>
      <div className="mb-3 flex flex-wrap items-start gap-2.5">
        <div><h2 className={H2}>{title}</h2><div data-subt className={SUBT}>{sub}</div></div>
        <span className="flex-1" />
        <Acts />
      </div>
      <div className={FCARD}>
        <div className={ROW}>
          <ViewTabs /><span className="flex-1" />
          {st.view === 'day' && (
            <div className={DNAV}>
              <button type="button" className={NAVBTN} title="Oldingi hafta" aria-label="Oldingi hafta" onClick={() => goWeek(-7)}><Ic n="l" /></button>
              {[1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || sun || w === 7).map(d => { const dt = addD(wk, d - 1); return <button key={d} type="button" data-date={dt} className={DD(dt === st.date, dt === today)} onClick={() => goDate(dt)}>{`${DS[d]} `}<b className={DDB(dt === st.date)}>{+dt.slice(8, 10)}</b></button>; })}
              <button type="button" className={NAVBTN} title="Keyingi hafta" aria-label="Keyingi hafta" onClick={() => goWeek(7)}><Ic n="r" /></button>
              {bthis && <button type="button" className={btn('default', 'sm')} onClick={() => goDate(today)}>Bugun</button>}
            </div>
          )}
          {gw && (
            <div className={DNAV}>
              <button type="button" className={NAVBTN} aria-label="Oldingi hafta" onClick={() => goWeek(-7)}><Ic n="l" /></button>
              <span className={MLABEL}>{`${ddmm(wk)} – ${ddmm(addD(wk, 5))}`}</span>
              <button type="button" className={NAVBTN} aria-label="Keyingi hafta" onClick={() => goWeek(7)}><Ic n="r" /></button>
              {bthis && <button type="button" className={btn('default', 'sm')} onClick={() => goDate(today)}>Bu hafta</button>}
            </div>
          )}
          {(st.view === 'month' || st.view === 'sem') && (
            <div className={DNAV}>
              <button type="button" data-mnav="-1" className={NAVBTN} aria-label="Oldingi" onClick={() => mnav(-1)}><Ic n="l" /></button>
              <span className={MLABEL}>{st.view === 'month' ? `${OY[+st.date.slice(5, 7)]} ${st.date.slice(0, 4)}` : `${rangeOf().name}, ${rangeOf().from.slice(0, 4)}`}</span>
              <button type="button" data-mnav="1" className={NAVBTN} aria-label="Keyingi" onClick={() => mnav(1)}><Ic n="r" /></button>
            </div>
          )}
          {wmode && P.view !== 'own' && <>
            <div className={BOX}>
              {([['group', 'Guruh'], ['teacher', "O'qituvchi"], ['room', 'Xona']] as [WkKind, string][]).map(([v, t]) => (
                <button key={v} type="button" data-wkind={v} className={tabBtn(st.wk.kind === v, 'px-3 py-1.25')} onClick={() => { st.wk = { kind: v, id: '' }; draw(); }}>{t}</button>
              ))}
            </div>
            <select data-wid aria-label="Tanlang" className={selCls(false)} defaultValue={String(st.wk.id)} onChange={e => { st.wk.id = e.currentTarget.value; draw(); }}>
              {wkList.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </>}
        </div>
        <div className={P.view === 'own' ? 'hidden' : ROW}>
          <SearchBox placeholder="Guruh, fan, o'qituvchi" />
          {P.view === 'all' && !(wmode && st.wk.kind === 'teacher') && <Sel k="teacher" list={D.teachers.map(t => [t.id, t.full_name])} label="O'qituvchi" />}
          {wmode && st.wk.kind === 'room' ? null : <Sel k="room" list={rs.map(r => [r.id, r.name])} label="Xona" />}
          <Sel k="subject" list={D.subjects.map(x => [x.id, x.name])} label="Fan" />
          {wmode ? null : <Sel k="floor" list={floors.map(f => [f, f === '-' ? 'Zallar' : f + '-qavat'])} label="Qavat" />}
          <Sel k="shift" list={[[1, '1-smena'], [2, '2-smena']]} label="Smena" />
          {st.f.onlyConflicts && <button type="button" className={`${RAW} rounded-control border border-tt-bad-line bg-tt-bad-bg px-2.5 py-1.25 text-field text-tt-bad-ink2`} onClick={() => { st.f.onlyConflicts = false; draw(); }}>Faqat ziddiyatlar ✕</button>}
          {st.mode === 'time' && !wmode && (
            <label className="inline-flex items-center gap-1.5 text-body whitespace-nowrap">
              <input type="checkbox" data-fc="withLessons" className={CHK} defaultChecked={st.f.withLessons} onChange={e => { st.f.withLessons = e.currentTarget.checked; draw(); }} /> Darsi bor xonalar
            </label>
          )}
          {anyF && <button type="button" data-clear className={btn('default', 'sm')} onClick={() => { st.q = ''; st.f = emptyFilters(); draw(); }}>Tozalash</button>}
          <span className="flex-1" />
          {st.mode === 'time' && st.view !== 'month' && st.view !== 'sem' && !gw && <>
            <div className={BOX}>{([['v', 'Vertikal'], ['h', 'Gorizontal']] as ['v' | 'h', string][]).map(([v, t]) => <button key={v} type="button" data-dir={v} className={tabBtn(st.dir === v, 'px-2.25 py-1 text-small')} onClick={() => { st.dir = v; draw(); }}>{t}</button>)}</div>
            <div className={BOX}>{([[15, '15 daq'], [30, '30 daq'], [60, '1 soat']] as [15 | 30 | 60, string][]).map(([v, t]) => <button key={v} type="button" data-zoom={v} className={tabBtn(st.zoom === v, 'px-2.25 py-1 text-small')} onClick={() => { st.zoom = v; draw(); }}>{t}</button>)}</div>
          </>}
        </div>
      </div>
      {P.view === 'own' && <p className="mx-0.5 mt-0 mb-2 text-muted">{`Faqat sizning darslaringiz ko'rsatilmoqda.${D.own && !D.own.length ? " Jadvalda sizning ismingiz topilmadi — administrator o'qituvchini bog'lashi kerak." : ''}`}</p>}
      <div className="mt-2.5">{grid}</div>
      {foot}
    </>
  );
}
const mnav = (n: number) => { const r = rangeOf(); st.date = n < 0 ? (st.view === 'month' ? addD(r.from, -1).slice(0, 8) + '01' : addD(r.from, -1)) : addD(r.to, 1); draw(); };

// ---------------------------------------------------------------- sahifa
let keyBound = false, resizeBound = false, lastW = 0, rzT: ReturnType<typeof setTimeout> | undefined;
let poll: ReturnType<typeof setInterval> | undefined;
const view = () => document.getElementById('view');
function onKey(e: KeyboardEvent) {
  if (!alive() || !D?.perms.edit) return;
  if (anyOverlay() || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'я')) { e.preventDefault(); history(!e.shiftKey); }
  else if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'н')) { e.preventDefault(); history(false); }
}
function onResize() {
  fitHeight(); clearTimeout(rzT);
  rzT = setTimeout(() => { const w = alive() ? view()!.clientWidth : 0; if (w && lastW && Math.abs(w - lastW) > 8 && !flags.dragging) draw(); lastW = w; }, 150);
}

export function TimetablePage() {
  const [n, bump] = useReducer((x: number) => x + 1, 0);
  const [state, setState] = useState<string>('load');
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = view() || host.current!;
    setPage(bump, root); st._scrolled = false;
    let gone = false;
    reload().then(() => { if (gone) return; if (!st.date) st.date = D.today; setState('ok'); }, e => { if (!gone) setState((e as Error).message); });
    if (!keyBound) { keyBound = true; document.addEventListener('keydown', onKey); }
    if (!resizeBound) { resizeBound = true; window.addEventListener('resize', onResize); }
    clearInterval(poll); // boshqa foydalanuvchilar o'zgarishlari — har 60 soniyada (tahrir paytida emas)
    poll = setInterval(async () => {
      if (!alive()) return clearInterval(poll);
      const ae = document.activeElement;
      if (flags.dragging || flags.busy || anyOverlay() || document.hidden || (root.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae!.tagName))) return;
      try { await reload(); draw(); } catch { /* keyingi safar */ }
    }, 60000);
    return () => { gone = true; };
  }, []);
  // har chizishdan keyin: balandlik, hozirgi vaqtga aylantirish, qidiruvga fokus
  useLayoutEffect(() => {
    if (state !== 'ok') return;
    fitHeight(); lastW = view()?.clientWidth || 0;
    scrollToNow();
    if (refocusQ) { refocusQ = false; const q = document.querySelector<HTMLInputElement>('#view input[data-q]'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  });
  if (state === 'load') return <div ref={host} className="rounded-card bg-card p-7.5 text-center text-muted shadow-card">Jadval yuklanmoqda…</div>;
  if (state !== 'ok') return <div ref={host} className="rounded-card bg-card p-5 shadow-card">{state}</div>;
  const own = D.perms.view === 'own';
  if (own) { st.wk.kind = 'teacher'; st.mode = 'time'; }
  return <Fragment key={n}>{own && (st.view === 'day' || st.view === 'week') ? <OwnView /> : <Main />}</Fragment>;
}
