// Oylik va semestr ko'rinishi: kalendar (haftalar × kunlar), pastida fanlar bo'yicha jami
import { addD, D, ddmm, DF, gCode, M, monday, OY, overCap, paraOf, rangeOf, rName, st, subj, tipOf, tName, toMin, type Item } from '../model';
import { openLesson } from '../Lesson/LessonDrawer';
import { goDate, goDay } from '../TimetablePage';
import { TBL, TD, TH, TR } from '../components/ui';

// eski .jx-pt jadvali kataklari
export const PT = 'w-full table-fixed border-separate border-spacing-0';
export const PT_CELL = 'border-r border-b border-tt-grid align-top';
const HEAD = 'sticky top-0 border-r border-b border-r-tt-grid border-b-line bg-white px-2.5 py-2 text-left align-top text-field print:static';
export const PT_HEAD = `${HEAD} z-3 font-bold text-head`;
// birinchi ustun (yopishqoq)
export const C0 = 'sticky left-0 w-tt-c0 bg-white print:static';
export const C0_HEAD = `${HEAD} left-0 w-tt-c0 z-4 font-semibold text-muted`;

export function Calendar({ items }: { items: Item[] }) {
  const r = rangeOf(); const k = st.wk.kind; const by = new Map<string, Item[]>(); for (const it of items) { if (!by.has(it.date!)) by.set(it.date!, []); by.get(it.date!)!.push(it); }
  const sun = items.some(i => i.day === 7); const days = sun ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6];
  const rows: { m: string; n: number }[] = []; let n = 0;
  for (let m = monday(r.from); m <= r.to; m = addD(m, 7)) rows.push({ m, n: ++n });
  const sem = st.view === 'sem';
  return (
    <div className="min-h-70 overflow-x-auto rounded-card border border-line bg-white print:overflow-visible print:border-0">
      <table data-print-grid className={PT} style={{ minWidth: (sem ? 90 : 0) + days.length * 150 }}>
        <thead><tr>
          {sem ? <th className={C0_HEAD}>Hafta</th> : null}
          {days.map(d => <th key={d} className={PT_HEAD}>{DF[d]}</th>)}
        </tr></thead>
        <tbody>{rows.map(({ m, n }) => (
          <tr key={m}>
            {sem ? <th className={`${PT_CELL} ${C0} z-2 px-2.5 py-2 text-left text-body font-normal text-head`} scope="row"><b className="block">{`${n}-hafta`}</b><small className="block text-label text-muted">{`${ddmm(m)}–${ddmm(addD(m, 5))}`}</small></th> : null}
            {days.map(d => {
              const dt = addD(m, d - 1); const out = dt < r.from || dt > r.to; const ls = out ? [] : (by.get(dt) || []).sort((a, b) => toMin(a.start) - toMin(b.start));
              const past = dt < D.today;
              return (
                <td key={d} className={`${PT_CELL} h-21 p-1 ${dt === D.today ? 'bg-tt-cur shadow-tt-cur' : out ? 'bg-soft' : ''}`}>
                  <button type="button" data-goday={dt} title="Kunlik ko'rinishda ochish" className="mb-0.75 flex w-full cursor-pointer items-baseline justify-between rounded-badge border-0 bg-transparent px-1 py-0.5 text-field font-bold text-head hover:bg-primary-l" onClick={() => goDay(dt)}>
                    {`${+dt.slice(8, 10)}${dt.slice(8, 10) === '01' || dt === r.from ? '-' + OY[+dt.slice(5, 7)] : ''}`}{ls.length ? <small className="text-tiny font-medium text-muted">{`${ls.length} dars`}</small> : null}
                  </button>
                  {ls.map(it => {
                    const p = paraOf(it); const lab = k === 'group' ? `${subj(it.subjectId)} · ${rName(it.roomId)}` : `${gCode(it)} · ${subj(it.subjectId)}${k === 'teacher' ? ' · ' + rName(it.roomId) : ''}`;
                    const cap = !!overCap(it);
                    return (
                      <div key={it.id} data-id={it.id} data-day={it.day} data-date={it.date} title={tipOf(it)}
                        className={`mb-0.5 flex cursor-default items-baseline gap-1.25 overflow-hidden rounded-badge border px-1.25 py-0.5 text-label leading-tt-card text-ellipsis whitespace-nowrap text-control ${cap ? 'border-tt-amber bg-tt-amber-bg' : 'border-tt-pc-line bg-tt-pc'} ${it.cancelled ? 'line-through' : ''} ${past ? 'opacity-70' : it.cancelled ? 'opacity-50' : ''}`}
                        onClick={() => goDate(it.date!)}
                        onDoubleClick={() => { const l = M.les.get(it.id); const x = items.find(y => y.id === it.id && y.date === it.date); if (l) openLesson(l, null, x || { ...l, day: it.day }); }}>
                        <b className="flex-none text-tiny text-primary">{p.number}</b><span className="min-w-0 overflow-hidden text-ellipsis">{lab}</span>
                      </div>
                    );
                  })}
                </td>
              );
            })}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

// Semestr/oy yakuni: fanlar bo'yicha darslar soni
export function CalFoot({ items }: { items: Item[] }) {
  const live = items.filter(i => !i.cancelled); const m = new Map<string, { it: Item; n: number; min: number }>();
  for (const it of live) { const key = it.subjectId + '|' + (st.wk.kind === 'teacher' ? it.groupIds.join('-') : it.teacherId || 0); if (!m.has(key)) m.set(key, { it, n: 0, min: 0 }); const x = m.get(key)!; x.n++; x.min += toMin(it.end) - toMin(it.start); }
  const rows = [...m.values()].sort((a, b) => b.n - a.n);
  const col2 = st.wk.kind === 'teacher' ? 'Guruh' : "O'qituvchi";
  return (
    <div data-pfoot className="flex flex-col gap-2 px-0.5 py-2.5 text-field">
      {rows.length ? <>
        <div className="text-head"><b>{`${st.view === 'sem' ? 'Semestr' : 'Oy'} bo'yicha jami:`}</b>{` ${live.length} ta dars, ${Math.round(live.reduce((a, i) => a + toMin(i.end) - toMin(i.start), 0) / 60)} soat`}</div>
        <table className={`${TBL} max-w-tt-sum bg-white`}>
          <thead><tr><th className={TH}>Fan</th><th className={TH}>{col2}</th><th className={TH}>Darslar</th><th className={TH}>Soat</th></tr></thead>
          <tbody>{rows.map((x, i) => <tr key={i} className={TR}><td className={TD}>{subj(x.it.subjectId)}</td><td className={TD}>{st.wk.kind === 'teacher' ? gCode(x.it) + '-guruh' : tName(x.it.teacherId) || '—'}</td><td className={TD}>{x.n}</td><td className={TD}>{Math.round(x.min / 6) / 10}</td></tr>)}</tbody>
        </table>
      </> : <span className="text-muted">Bu davrda dars yo'q</span>}
      <div className="flex flex-wrap items-center gap-4 text-subtle">
        <span><i className="relative top-px mr-1.5 inline-block size-2.75 rounded-tt3 border border-tt-amber bg-tt-amber-bg" />Sig'imdan oshgan</span>
        <span className="text-muted">Raqam — para. Sanani bossangiz, o'sha kun ochiladi; darsni 2 marta bosib tahrirlang</span>
      </div>
    </div>
  );
}
