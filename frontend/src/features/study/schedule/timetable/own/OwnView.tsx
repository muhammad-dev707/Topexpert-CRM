// O'qituvchi ko'rinishi: faqat o'z darslari — kun va hafta, vaqt tartibidagi ro'yxat (telefonda ham qulay)
import { addD, D, ddmm, DF, DS, effectiveOn, gCode, hm, longDate, M, monday, paraOf, pass, rName, st, subj, tashNowMin, toMin, tShort, wd, type Item } from '../model';
import { btn, BTN_IC, Ic, RAW } from '../components/ui';
import { exportXlsx, printDlg } from '../components/output';
import { DDB, DNAV, FCARD, goDate, goDay, goWeek, H2, MLABEL, NAVBTN, ROW, SearchBox, SUBT, ViewTabs } from '../TimetablePage';

const ownDay = (date: string): Item[] => effectiveOn(date).filter(l => !st.q || pass(l, { q: st.q })).map(l => ({ ...l, day: wd(date), date })).sort((a, b) => toMin(a.start) - toMin(b.start));
const live = (l: Item[]) => l.filter(i => !i.cancelled);

const OC = {
  '': 'border-l-primary bg-white', now: 'border-l-tt-green bg-tt-green-bg shadow-tt-oc-now', past: 'border-l-tt-border2 bg-white opacity-60', cancel: 'border-l-bad bg-white opacity-75',
};
const BADGE = { '': '', now: 'bg-tt-green text-white', past: 'bg-soft-2 text-muted', cancel: 'bg-bad-l text-tt-bad-ink2' };

function OwnCard({ it, date, inDay }: { it: Item; date: string; inDay?: boolean }) {
  const p = paraOf(it); const now = date === D.today ? tashNowMin() : null; const a = toMin(it.start), b = toMin(it.end);
  const state = (it.cancelled ? 'cancel' : date < D.today || (now != null && now > b) ? 'past' : now != null && now >= a ? 'now' : '') as keyof typeof OC;
  const badge = ({ cancel: 'Bekor qilindi', past: "O'tdi", now: 'Hozir' } as Record<string, string>)[state];
  const base = M.les.get(it.id) || it; const o = it.override; const notes: string[] = [];
  if (o && !it.cancelled) {
    if (o.room_id && o.room_id !== base.roomId) notes.push(`Xona o'zgardi: ${rName(base.roomId)} → ${rName(o.room_id)}`);
    if ((o.start_time && o.start_time !== base.start) || (o.end_time && o.end_time !== base.end)) notes.push(`Vaqt o'zgardi: ${base.start}–${base.end} → ${it.start}–${it.end}`);
    if (o.teacher_id && o.teacher_id !== base.teacherId) notes.push(D.own?.includes(o.teacher_id) ? `O'rinbosar sifatida (asosiy: ${tShort(base.teacherId) || '—'})` : `Darsni ${tShort(o.teacher_id)} o'tadi`);
  }
  if (o?.note) notes.push(o.note);
  return (
    <article className={`flex items-stretch gap-3.5 rounded-xl border border-l-4 border-tt-gray-line max-jx:gap-2.5 ${inDay ? 'px-3 py-2.5' : 'px-3.5 py-3 max-jx:px-3 max-jx:py-2.5'} ${OC[state]}`}
      data-id={it.id} data-day={it.day} data-date={date} onClick={() => goDate(date)}>
      <div className="flex min-w-tt-oct flex-col items-start tabular-nums max-jx:min-w-tt-oct-n">
        <b className="text-tt17 leading-tt-12">{it.start}</b><span className="text-body text-muted">{it.end}</span>
        {p.number ? <em className="mt-1 rounded-badge bg-tt-indigo-bg px-1.5 py-px text-tiny font-semibold text-primary not-italic">{`${p.number}-para`}</em> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <b className={`text-tt15 ${state === 'cancel' ? 'line-through' : ''}`}>{subj(it.subjectId)}{it.subgroup ? ' · ' + it.subgroup : ''}</b>
          {badge ? <span className={`rounded-badge px-1.75 py-0.5 text-tiny font-semibold ${BADGE[state]}`}>{badge}</span> : null}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-body text-subtle">
          <span className="inline-flex items-center gap-1.25"><Ic n="users" className="size-btn-icon flex-none text-muted" />{` ${gCode(it)}-guruh · ${Number(it.studentCount) || 0} o'quvchi`}</span>
          <span className="inline-flex items-center gap-1.25"><Ic n="door" className="size-btn-icon flex-none text-muted" />{` ${rName(it.roomId)}`}</span>
        </div>
        {notes.length ? <div className="rounded-control bg-tt-amber-bg px-2 py-1.5 text-small text-tt-amber-ink2">{notes.map((n, i) => <span key={i}>{i ? <br /> : null}{n}</span>)}</div> : null}
      </div>
    </article>
  );
}

const DDO = (active: boolean, today: boolean) => `${RAW} rounded-control border-0 px-2.25 py-1.5 text-body whitespace-nowrap max-jx:flex-none ${active ? 'bg-primary text-tt-indigo-l' : `bg-transparent text-muted hover:bg-tt-hover ${today ? 'shadow-tt-today' : ''}`}`;
const ONAV = `${DNAV} max-jx:w-full max-jx:flex-nowrap max-jx:overflow-x-auto`;

export function OwnView() {
  const P = D.perms; const today = D.today; const wk = monday(st.date); const w = wd(st.date);
  const showSun = D.lessons.some(l => l.days.includes(7));
  const days = [1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || showSun);
  let title: string, sub: string, nav, body;
  if (st.view === 'day') {
    const items = ownDay(st.date); const L = live(items);
    title = st.date === today ? 'Bugungi darslarim' : `${DF[w]} darslarim`;
    sub = `${DF[w]}, ${longDate(st.date)}: ${L.length ? `${L.length} ta dars, ${L[0].start}–${L[L.length - 1].end}` : "dars yo'q"}`;
    if (st.date === today && L.length) {
      const n = tashNowMin(); const cur = L.find(i => toMin(i.start) <= n && n <= toMin(i.end)); const nx = L.find(i => toMin(i.start) > n);
      sub += cur ? ` · hozir: ${subj(cur.subjectId)}, ${rName(cur.roomId)}` : nx ? ` · keyingisi ${nx.start} da, ${rName(nx.roomId)}` : ' · bugungi darslar tugadi';
    }
    nav = (
      <div className={ONAV}>
        <button type="button" className={NAVBTN} aria-label="Oldingi hafta" onClick={() => goWeek(-7)}><Ic n="l" /></button>
        {days.map(d => { const dt = addD(wk, d - 1); const n = live(ownDay(dt)).length; const on = dt === st.date; return (
          <button key={d} type="button" data-date={dt} className={DDO(on, dt === today)} onClick={() => goDate(dt)}>{`${DS[d]} `}<b className={DDB(on)}>{+dt.slice(8, 10)}</b>{n ? <i className={`ml-1 inline-grid h-4 min-w-4 place-items-center rounded-control px-1 text-tt10 font-bold not-italic ${on ? 'bg-white text-primary' : 'bg-primary text-white'}`}>{n}</i> : null}</button>
        ); })}
        <button type="button" className={NAVBTN} aria-label="Keyingi hafta" onClick={() => goWeek(7)}><Ic n="r" /></button>
        {st.date !== today ? <button type="button" data-date={today} className={btn('default', 'sm')} onClick={() => goDate(today)}>Bugun</button> : null}
      </div>
    );
    body = items.length
      ? <div className="flex max-w-tt-olist flex-col gap-2.5">{items.map(it => <OwnCard key={it.id} it={it} date={st.date} />)}</div>
      : <div className="flex max-w-tt-olist flex-col items-center gap-1.5 rounded-card bg-card px-4 py-10 text-center shadow-card"><Ic n="clock" className="size-8 flex-none text-muted" /><b>{st.date === today ? "Bugun darsingiz yo'q" : "Bu kuni darsingiz yo'q"}</b><small className="text-muted">Boshqa kunni tanlang yoki haftalik jadvalni oching</small></div>;
  } else {
    const per = days.map(d => { const dt = addD(wk, d - 1); return { d, dt, items: ownDay(dt) }; });
    const all = per.flatMap(x => live(x.items)); const mins = all.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0);
    const ends = addD(wk, 5);
    title = 'Haftalik darslarim';
    sub = `${wk.slice(5, 7) === ends.slice(5, 7) ? +wk.slice(8, 10) : longDate(wk)}–${longDate(ends)}: ${all.length} ta dars${all.length ? ', ' + hm(mins) : ''}`;
    nav = (
      <div className={ONAV}>
        <button type="button" className={NAVBTN} aria-label="Oldingi hafta" onClick={() => goWeek(-7)}><Ic n="l" /></button>
        <span className={MLABEL}>{`${ddmm(wk)} – ${ddmm(ends)}`}</span>
        <button type="button" className={NAVBTN} aria-label="Keyingi hafta" onClick={() => goWeek(7)}><Ic n="r" /></button>
        {monday(today) !== wk ? <button type="button" data-date={today} className={btn('default', 'sm')} onClick={() => goDate(today)}>Bu hafta</button> : null}
      </div>
    );
    body = (
      <div className="grid grid-cols-tt-oweek items-start gap-3.5 max-jx:grid-cols-1">
        {per.map(x => { const n = live(x.items).length; return (
          <section key={x.d} className={`flex flex-col gap-2 rounded-tt14 border bg-soft p-2.5 ${x.dt === today ? 'border-primary shadow-tt-oday' : 'border-tt-gray-line'}`}>
            <header className="flex items-center justify-between gap-2 px-1 py-0.5">
              <button type="button" data-goday={x.dt} title="Shu kunni ochish" className="group flex cursor-pointer items-baseline gap-1.5 border-0 bg-transparent p-0 text-left text-inherit" onClick={() => goDay(x.dt)}>
                <b className="group-hover:text-primary">{DF[x.d]}</b><span className="text-small text-muted">{longDate(x.dt)}</span>
              </button>
              <small className="text-small text-muted">{n ? n + ' ta dars' : "dars yo'q"}</small>
            </header>
            {x.items.map(it => <OwnCard key={it.id} it={it} date={x.dt} inDay />)}
          </section>
        ); })}
      </div>
    );
  }
  return (
    <>
      <div className="mb-3 flex flex-wrap items-start gap-2.5">
        <div><h2 className={H2}>{title}</h2><div className={SUBT}>{sub}</div></div>
        <span className="flex-1" />
        <div className="flex flex-wrap items-center gap-2">
          {P.export ? <button type="button" data-export className={btn('default', 'md', 'max-jx:hidden')} onClick={exportXlsx}><Ic n="dl" className={BTN_IC} /> Eksport</button> : null}
          <button type="button" data-print className={btn('default', 'md', 'max-jx:hidden')} onClick={printDlg}>Chop etish</button>
        </div>
      </div>
      <div className={FCARD}>
        <div className={ROW}><ViewTabs /><span className="flex-1" />{nav}</div>
        <div className={ROW}><SearchBox placeholder="Guruh yoki fan bo'yicha qidirish" /></div>
      </div>
      {D.own && !D.own.length ? (
        <div className="mb-3 flex items-center gap-3 rounded-card border border-tt-amber-line bg-tt-amber-bg px-3.5 py-2.5 text-tt-amber-ink" role="status">
          <Ic n="warn" className="size-4.5 flex-none" />
          <div><b className="block text-tab">Jadvalda sizning ismingiz topilmadi</b><small className="mt-0.5 block text-field opacity-90">O'quv bo'limi yoki administrator jadvaldagi o'qituvchini sizning hisobingizga bog'lashi kerak.</small></div>
        </div>
      ) : null}
      {body}
    </>
  );
}
