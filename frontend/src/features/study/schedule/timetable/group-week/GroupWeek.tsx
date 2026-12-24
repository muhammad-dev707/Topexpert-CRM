// Guruhning haftalik jadvali (kartalar): kunlar — ustunlar, har kunda shu guruhning darslari para tartibida;
// sanaga bog'liq o'zgarishlar (bekor, xona/vaqt) hisobga olinadi
import type { CSSProperties } from 'react';
import { addD, D, DF, effectiveOn, longDate, M, monday, paraOf, params, pass, rName, st, subj, tashNowMin, tipOf, toMin, tShort, wd, type Item } from '../model';
import { openLesson, newLesson } from '../lesson/LessonDrawer';
import { goDate, goDay } from '../TimetablePage';

const gwDays = () => { const wk = monday(st.date); const sun = D.lessons.some(l => l.days.includes(7)); return [1, 2, 3, 4, 5, 6, 7].filter(d => d < 7 || sun).map(d => ({ d, dt: addD(wk, d - 1) })); };
const gwItems = (dt: string): Item[] => { const gid = +st.wk.id; return effectiveOn(dt).filter(l => l.groupIds.includes(gid) && pass(l, { ...params(), group: '' })).map(l => ({ ...l, day: wd(dt), date: dt })).sort((a, b) => toMin(a.start) - toMin(b.start)); };

const P_NUM = 'inline-grid size-4.5 flex-none place-items-center rounded-full bg-tt-gwp text-tt10 font-bold text-white not-italic tt-xl:size-5 tt-xl:text-tiny';
const OK = 'inline-grid size-4.5 flex-none place-items-center rounded-full border-[1.5px] border-tt-green text-tiny font-extrabold text-tt-green not-italic tt-xl:size-5';
// eski .gw-cell: chapda tutash, tepada uzuq chiziq
const CELL = 'flex min-w-0 flex-col gap-1.5 border-l border-l-tt-border px-2 py-1.5 max-jx:border-0 max-jx:px-2.5 max-jx:py-1.5';
const TOP = 'border-t border-t-tt-grid [border-top-style:dashed]';

function Les({ it, dt, nowM }: { it: Item; dt: string; nowM: number }) {
  const p = paraOf(it); const done = !it.cancelled && (dt < D.today || (dt === D.today && nowM > toMin(it.end))); const now = !it.cancelled && dt === D.today && nowM >= toMin(it.start) && nowM <= toMin(it.end);
  const col = M.subjects.get(it.subjectId)?.color || '#5272be';
  const other = it.groupIds.length > 1 ? <span className="ml-1.5 rounded-tag bg-tt-violet-l px-1.25 text-tt10 text-tt-violet" title="Qo'shma dars">{`+ ${it.groupIds.filter(x => x !== +st.wk.id).map(x => M.groups.get(x)?.code || '?').join(', ')}`}</span> : null;
  const cls = ['flex flex-1 flex-col justify-center gap-0.75 rounded-stat border border-l-3 border-tt-gray-line border-l-(--c) px-2.25 py-1.75 max-jx:flex-none',
    now ? 'bg-tt-green-bg shadow-tt-gw-now' : 'bg-white shadow-tt-gw-les', it.cancelled ? 'opacity-60' : done ? 'opacity-75' : ''].join(' ');
  return (
    <div className={cls} style={{ '--c': col } as CSSProperties} data-id={it.id} data-date={dt} title={tipOf(it)}
      onClick={() => goDate(dt)}
      onDoubleClick={() => { const x = gwItems(dt).find(y => y.id === it.id); if (x) openLesson(M.les.get(x.id)!, null, x); }}>
      <div className="flex items-center gap-1.5">
        <span className={P_NUM}>{p.number || '•'}</span>
        <b className={`min-w-0 flex-1 overflow-hidden text-body font-bold text-ellipsis whitespace-nowrap text-(--c) italic tt-xl:text-tt15 ${it.cancelled ? 'line-through' : ''}`}>{subj(it.subjectId)}{it.subgroup ? ' · ' + it.subgroup : ''}</b>
        {done ? <span className={OK} aria-label="O'tildi">✓</span> : now ? <span className="flex-none rounded-badge bg-tt-green px-1.5 py-px text-tt10 font-bold text-white">Hozir</span> : it.cancelled ? <span className="flex-none rounded-badge bg-bad-l px-1.5 py-px text-tt10 font-bold text-tt-bad-ink2">Bekor</span> : null}
      </div>
      <div className="text-tiny tracking-tt-gw text-hint tt-xl:text-field">{`${it.start}–${it.end}`}<i className="mx-1.5 font-bold text-tt-amber not-italic">|</i>{rName(it.roomId)}</div>
      <div className="overflow-hidden text-tiny tracking-tt-gw text-ellipsis whitespace-nowrap text-control normal-case tt-xl:text-field">{tShort(it.teacherId) || "o'qituvchi yo'q"}{other}</div>
    </div>
  );
}

export function GroupWeek() {
  const g = M.groups.get(+st.wk.id); const days = gwDays(); const wk = monday(st.date); const nowM = tashNowMin(); const ed = D.perms.edit;
  const per = days.map(x => ({ ...x, items: gwItems(x.dt) }));
  const live = per.flatMap(x => x.items.filter(i => !i.cancelled)); const mins = live.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0);
  const subjN = new Set(live.map(i => i.subjectId)).size;
  // qatorlar — paralar: bir xil paradagi darslar hamma kunlarda bitta qatorda turadi
  const paras = [...new Set(per.flatMap(x => x.items.map(it => paraOf(it).number)))].sort((a, b) => a - b); if (!paras.length) paras.push(0);
  const last = addD(wk, days.length - 1);
  return (
    <section data-gw className="flex flex-col overflow-hidden rounded-tt16 border border-tt-border bg-white shadow-tt-gw">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-tt-gw-top px-5.5 py-4 text-white max-jx:px-3.5 max-jx:py-3">
        <div className="text-tt22 font-semibold tracking-tt-gw-title max-jx:text-tt17"><span>{`${g?.code || ''}-guruh`}</span> <b className="font-extrabold text-tt-gold">DARS JADVALI</b></div>
        <div className="rounded-full bg-tt-glass px-3 py-1.25 text-body opacity-85">{`${longDate(wk)}${wk.slice(0, 4) !== last.slice(0, 4) ? ' ' + wk.slice(0, 4) : ''} – ${longDate(last)} ${last.slice(0, 4)}`}</div>
      </header>
      <div className="flex flex-1 items-stretch bg-tt-gw-body max-jx:flex-col">
        <aside className="flex w-tt-gw-side flex-none flex-col items-center justify-center gap-0.5 bg-tt-gw-side px-2.5 py-4.5 text-white [clip-path:var(--tt-gw-clip)] max-jx:w-auto max-jx:flex-row max-jx:justify-start max-jx:gap-2.5 max-jx:px-3.5 max-jx:py-3 max-jx:[clip-path:none]">
          <b className="text-tt34 leading-none font-extrabold max-jx:text-tt24">{g?.code || ''}</b>
          <span className="text-small tracking-tt-gw-side uppercase opacity-90">guruh</span>
          <div className="mt-3.5 grid grid-cols-2 gap-x-2.5 gap-y-1.5 pr-2.5 max-jx:m-0 max-jx:ml-auto max-jx:grid-cols-tt-sst max-jx:p-0">
            {[[live.length, 'dars'], [Math.round(mins / 6) / 10, 'soat'], [subjN, 'fan'], ...(g?.student_count != null ? [[g.student_count, "o'quvchi"]] : [])].map(([v, t]) => (
              <div key={t} className="flex flex-col items-center text-tt10 opacity-95"><b className="text-heading">{v}</b>{t}</div>
            ))}
          </div>
        </aside>
        <div className="grid min-w-0 flex-1 overflow-x-auto max-jx:flex max-jx:flex-col max-jx:overflow-visible"
          style={{ gridTemplateColumns: `repeat(${days.length},minmax(150px,1fr))`, gridTemplateRows: `min-content repeat(${paras.length},auto) min-content` }}>
          {per.map((x, ci) => {
            const cur = x.dt === D.today; const col = ci + 1;
            return [
              <div key={`h${ci}`} className={`flex flex-col gap-px border-l border-tt-glass-line px-3 py-2.25 text-white max-jx:border-l-0 ${cur ? 'bg-tt-gw-dh-cur' : 'bg-tt-gw-dh'}`} style={{ gridColumn: col, gridRow: 1 }}>
                <button type="button" data-goday={x.dt} title="Shu kunni ochish" className="m-0 cursor-pointer border-0 bg-transparent p-0 text-left text-body font-extrabold tracking-tt-gw-dh text-inherit uppercase outline-none hover:underline tt-xl:text-tt14" onClick={() => goDay(x.dt)}>{DF[x.d]}</button>
                <small className="text-tiny opacity-85">{longDate(x.dt)}</small>
              </div>,
              ...paras.map((n, ri) => { const ls = x.items.filter(it => paraOf(it).number === n); return (
                <div key={`c${ci}-${ri}`} className={`${CELL} ${TOP} ${cur ? 'bg-tt-amber-bg' : ''} ${ls.length ? '' : 'max-jx:hidden'}`} style={{ gridColumn: col, gridRow: ri + 2 }}>
                  {ls.map(it => <Les key={it.id} it={it} dt={x.dt} nowM={nowM} />)}
                </div>
              ); }),
              x.items.length ? null : <div key={`m${ci}`} className={`hidden px-2.5 py-1.5 text-center text-small text-faint max-jx:block ${cur ? 'bg-tt-amber-bg' : ''}`}>Dars yo'q</div>,
              <div key={`a${ci}`} className={`${CELL} justify-end ${cur ? 'bg-tt-amber-bg' : ''}`} style={{ gridColumn: col, gridRow: paras.length + 2 }}>
                {ed ? <button type="button" data-gwadd={x.d} title="Shu kunga dars qo'shish" className="cursor-pointer rounded-control border border-dashed border-tt-border2 bg-transparent p-1.25 text-small text-hint hover:border-primary hover:text-primary" onClick={() => newLesson({ days: [x.d], groupIds: [+st.wk.id] })}>+ Dars</button> : null}
              </div>,
            ];
          })}
        </div>
      </div>
      <footer className="flex flex-wrap items-center gap-x-4.5 gap-y-1.5 border-t border-tt-border px-4.5 py-2.5 text-small text-hint">
        <span className="inline-flex items-center gap-1.5"><i className={OK}>✓</i> o'tilgan dars</span>
        <span className="inline-flex items-center gap-1.5"><i className={P_NUM}>1</i> para raqami</span>
        <span className="inline-flex items-center gap-1.5">{`Kun nomini bossangiz, o'sha kun ochiladi${ed ? ' · darsni 2 marta bosib tahrirlang' : ''}`}</span>
      </footer>
    </section>
  );
}
