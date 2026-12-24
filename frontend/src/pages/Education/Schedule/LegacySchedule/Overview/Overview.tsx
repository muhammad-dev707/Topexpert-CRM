// "Barcha guruhlar / xonalar" — kunlik ko'rinish: ustunlar guruhlar (Guruh rejimi) yoki xonalar (Xona rejimi), qatorlar paralar.
// Qidiruv: mos ustun (guruh/xona) va kartochkalar ajratiladi, qolganlari xiralashadi
import type { KeyboardEvent, ReactNode } from 'react';
import { by, nameOf, store } from '@/services/store';
import { holidayOn } from '@/utils/helpers';
import { todayISO } from '@/utils/formatters';
import { Icon } from '@/components/common/Icon';
import { SLOTS, WDAYS, colorOf, darkOf, fd, fdm, lessonsOn, type TRec } from '../model';
import { DROP_OVER, dragProps, dropProps, type Resolve } from '../drag';
import { FILTERS, FIN, HOL, ONE, type St } from '../ui';

interface Props {
  st: St; dates: string[]; inSemDay: boolean; q: string;
  onDay: (i: number) => void; onFt: (v: string) => void; onFr: (v: string) => void; onChip: (name: string) => void;
  onInput: (v: string) => void; onEnter: (e: KeyboardEvent<HTMLInputElement>) => void;
  resolve: Resolve; draw: () => void; onEdit: (id: number, date: string) => void;
}
interface CardT { slot: number; col: string; items: TRec[] }

// ustun sarlavhasi / katak / vaqt ustuni
const TH = 'sticky top-0 z-2 border-r border-b border-tt-grid px-2 py-2.5 text-small font-semibold whitespace-nowrap';
const TIME = 'sticky left-0 w-tt-time min-w-tt-time border-r border-b border-tt-grid bg-soft p-2 text-left align-top text-label';
const TD = 'h-26 border-r border-b border-tt-grid p-1.25 align-top';

export function Overview({ st, dates, inSemDay, q: rawQ, onDay, onFt, onFr, onChip, onInput, onEnter, resolve, draw, onEdit }: Props) {
  const D = store.data; const t = todayISO(); const date = dates[st.day];
  const byGroup = st.mode === 'group';
  const hol = holidayOn(date);
  if (hol) return <div className="mt-2.5 rounded-card bg-card p-6.5 text-center text-bad shadow-card"><span className={HOL}>Dam olish</span>{` ${fd(date)} — `}<b>{hol.name}</b>. Bu kunda dars yo'q.</div>;
  const rooms = D.rooms || [];
  let ls = inSemDay ? lessonsOn(date, WDAYS[st.day], st.sem) : [];
  const dayAll = ls;
  if (st.ft) ls = ls.filter(x => String(x.teacherId) === st.ft || String(x.teacherIdB) === st.ft);
  const roomKey = (x: TRec) => by('rooms', x.roomId ?? undefined) ? String(x.roomId) : '';
  // ustunlar: barcha guruhlar (darsi bo'lmasa ham) yoki barcha xonalar
  const cols = byGroup ? D.groups.map(g => ({ id: String(g.id), name: g.name })) : rooms.map(r => ({ id: String(r.id), name: String(r.name) }));
  if (!byGroup && ls.some(x => !roomKey(x))) cols.push({ id: '', name: 'Xonasiz' });
  const colOf = (x: TRec) => byGroup ? String(x.groupId) : roomKey(x);
  // xona rejimida: bir xil fan/o'qituvchi/xona/para — bitta kartochkaga (bir nechta guruh)
  const cards: Record<string, CardT> = {};
  for (const x of ls) {
    const k = byGroup ? String(x.id) : [x.slot, roomKey(x), x.courseId, x.teacherId, x.sub || ''].join('|');
    (cards[k] = cards[k] || { slot: Number(x.slot), col: colOf(x), items: [] }).items.push(x);
  }
  const stud = (gid: number) => (D.enrollments || []).filter(e => e.groupId === gid).length;
  const curSlot = date === t ? SLOTS.findIndex(([a, b]) => { const n = new Date().toTimeString().slice(0, 5); return n >= a && n <= b; }) + 1 : 0;
  const q = (rawQ || '').trim().toLowerCase();

  const card = (c: CardT, k: string) => {
    const x = c.items[0]; const gids = [...new Set(c.items.map(i => i.groupId))];
    const gnames = gids.map(g => nameOf('groups', g));
    const course = nameOf('courses', x.courseId); const teacher = by('teachers', x.teacherId ?? undefined) ? nameOf('teachers', x.teacherId ?? undefined, 'fullname') : '';
    const room = nameOf('rooms', x.roomId ?? undefined);
    const n = gids.reduce((s, g) => s + stud(g), 0);
    const s = [...gnames, course, teacher, room].join(' ').toLowerCase();
    const roomHit = !!st.fr && roomKey(x) === st.fr;
    const hit = roomHit || (!!q && s.includes(q)); const dim = !roomHit && !!q && !hit;
    return (
      <div
        key={k}
        data-ocard=""
        data-room={roomHit ? '' : undefined}
        data-hit={hit ? '' : undefined}
        data-qhit={q && s.includes(q) ? '' : undefined}
        className={`mb-1 cursor-grab rounded-icon border border-t-3 border-tt-card-edge border-t-(--c) px-2 py-1.5 text-small leading-tt-135 transition-[opacity,box-shadow] duration-150 data-dragging:opacity-35 ${hit ? 'shadow-tt-hit' : 'hover:shadow-tt-ovc'} ${dim ? 'opacity-20' : ''} ${c.items.some(i => i.date) ? ONE : ''}`}
        style={{ '--c': darkOf(x.courseId), background: colorOf(x.courseId) } as React.CSSProperties}
        title={`${gnames.join(', ')} · ${course} · ${room}`}
        {...dragProps(c.items.map(i => i.id).join(','), date)}
        onClick={() => onEdit(x.id, date)}
      >
        <b className="block max-w-tt-ovt truncate text-tt-ink">{`${byGroup ? course : `${gnames.join(', ')} | ${course}`}${x.sub ? ` (${x.sub})` : ''}`}</b>
        <span className="block text-label font-semibold text-(--c)">{byGroup ? <><Icon name="home" className="size-3 shrink-0 align-[-2px]" />{` ${room}`}</> : course}</span>
        {teacher ? <small className={SMALL}><Icon name="user" className={SIC} />{` ${teacher}`}</small> : <small className={`${SMALL_B} text-bad`}>O'qituvchi yo'q</small>}
        <small className={SMALL}>{`${SLOTS[c.slot - 1][0]}–${SLOTS[c.slot - 1][1]} · ${n} o'quvchi`}</small>
      </div>
    );
  };
  const courseCnt: Record<string, number> = {}; dayAll.forEach(x => { courseCnt[x.courseId] = (courseCnt[x.courseId] || 0) + 1; });
  const usedRooms = new Set(dayAll.map(x => String(x.roomId)).filter(id => by('rooms', id)));
  const gset = new Set(dayAll.map(x => x.groupId));
  const busy = new Set(dayAll.map(x => x.slot + '|' + x.roomId)).size;
  const sel = (c: { id: string }) => !byGroup && !!st.fr && c.id === st.fr;
  // «Bo'sh xonalar»: har bir parada band bo'lmagan xonalar (o'qituvchi filtridan qat'i nazar)
  const freeMode = st.fr === 'free';
  const busyAt = (slot: number) => new Set(dayAll.filter(x => Number(x.slot) === slot).map(x => String(x.roomId)));
  const freeRooms = (slot: number) => { const b = busyAt(slot); return rooms.filter(r => !b.has(String(r.id))); };
  const emptyCell = (c: { id: string }, slot: number): ReactNode => freeMode && !byGroup && c.id && !busyAt(slot).has(c.id) ? <span className="inline-block rounded-badge bg-tt-green-l px-2 py-0.75 text-label font-semibold text-tt-green-ink">Bo'sh</span> : '';
  // qidiruvga mos ustunlar
  const colHit = (c: { name: string }) => !!q && String(c.name).toLowerCase().includes(q);
  const hitCols = cols.filter(colHit).length;
  const shown = (c: CardT) => c.slot >= 1 && c.slot <= SLOTS.length && cols.some(x => x.id === c.col);
  const hitCards = q ? Object.values(cards).filter(shown).filter(c => {
    const x = c.items[0]; const gn = [...new Set(c.items.map(i => i.groupId))].map(g => nameOf('groups', g));
    const teacher = by('teachers', x.teacherId ?? undefined) ? nameOf('teachers', x.teacherId ?? undefined, 'fullname') : '';
    return [...gn, nameOf('courses', x.courseId), teacher, nameOf('rooms', x.roomId ?? undefined)].join(' ').toLowerCase().includes(q);
  }).length : 0;
  const info = q ? (hitCols || hitCards ? `${hitCols ? hitCols + ' ta ustun, ' : ''}${hitCards} ta dars topildi · Enter — guruh haftalik jadvali` : 'Topilmadi') : '';
  const thCls = (c: { id: string; name: string }) => `${TH} min-w-tt-sel ${sel(c) || colHit(c) ? 'bg-primary text-white' : 'bg-soft text-control'}`;
  const tdCls = (c: { id: string; name: string }, now: boolean) => `${TD} min-w-tt-sel ${DROP_OVER} ${now ? 'bg-tt-bad-bg2' : sel(c) || colHit(c) ? 'bg-primary-l' : ''}`;

  return (
    <>
      <div className="inline-flex flex-wrap gap-0.5 rounded-stat bg-soft-2 p-0.75">
        {WDAYS.map((d, i) => (
          <button key={d} type="button" className={`flex cursor-pointer flex-col items-center rounded-control border-0 px-3.5 py-1.5 font-[inherit] text-body leading-tt-12 ${i === st.day ? 'bg-white font-semibold text-primary shadow-tt-day' : 'bg-transparent text-subtle'}`} onClick={() => onDay(i)}>
            {d}<small className="text-caption text-faint">{fdm(dates[i])}</small>
          </button>
        ))}
      </div>
      <div className={`${FILTERS} mt-2.5`}>
        <input type="search" data-q defaultValue={st.q} placeholder="Guruh, fan yoki o'qituvchi qidirish..." className="min-w-tt-q" onInput={e => onInput(e.currentTarget.value)} onKeyDown={onEnter} />
        <select className={FIN} defaultValue={st.ft} onChange={e => onFt(e.target.value)}>
          <option value="">Barcha o'qituvchilar</option>{D.teachers.map(x => <option key={x.id} value={x.id}>{x.fullname}</option>)}
        </select>
        <select className={FIN} defaultValue={st.fr} onChange={e => onFr(e.target.value)}>
          <option value="">Barcha xonalar</option><option value="free">Bo'sh xonalar</option>{rooms.map(r => <option key={r.id} value={r.id}>{String(r.name)}</option>)}
        </select>
        <span className="text-muted">{info}</span>
      </div>
      {Object.keys(courseCnt).length ? (
        <div className="my-2.5 flex flex-wrap items-center gap-1.5 text-small">
          <span className="text-muted">Kurslar:</span>
          {Object.entries(courseCnt).map(([cid, n]) => { const nm = nameOf('courses', cid); return (
            <button key={cid} type="button" className="inline-flex cursor-pointer items-center gap-1.25 rounded-full border border-tt-border bg-white px-2.5 py-0.75 font-[inherit] text-small" onClick={() => onChip(nm)}>
              <i className="inline-block size-2 rounded-full" style={{ background: darkOf(cid) }} />{`${nm} `}<small className="text-faint">{n}</small>
            </button>
          ); })}
        </div>
      ) : null}
      {!inSemDay ? <p className="text-muted">Bu kun semestrdan tashqarida.</p> : null}
      <div data-ovwrap className="overflow-x-auto rounded-stat border border-tt-border print:overflow-visible">
        <table className="min-w-full border-collapse">
          <thead><tr>
            <th className={`${TIME} top-0 z-3 font-semibold whitespace-nowrap text-hint`}>Vaqt</th>
            {freeMode ? <th data-freecol="" className={`${TH} min-w-50 bg-tt-green text-white`}>Bo'sh xonalar</th> : null}
            {cols.map(c => <th key={c.id} className={thCls(c)} data-col={c.id} data-sel={sel(c) ? '' : undefined} data-hit={colHit(c) ? '' : undefined}>{c.name}</th>)}
          </tr></thead>
          <tbody>{SLOTS.map(([a, b], i) => {
            const now = curSlot === i + 1;
            return (
              <tr key={i}>
                <th className={`${TIME} z-1 ${now ? 'text-bad shadow-tt-now-bar' : 'text-hint'}`}><b className="block text-control">{`${i + 1}-para`}</b><small className="block">{`${a}–${b}`}</small></th>
                {freeMode ? <FreeCell slot={i + 1} now={now} free={freeRooms(i + 1)} total={rooms.length} /> : null}
                {cols.map(c => {
                  const inner = Object.entries(cards).filter(([, k]) => k.slot === i + 1 && k.col === c.id).map(([k, v]) => card(v, k));
                  return <td key={c.id} className={tdCls(c, now)} {...dropProps({ slot: i + 1, col: c.id }, resolve, st.sem, draw)}>{inner.length ? inner : emptyCell(c, i + 1)}</td>;
                })}
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      <div className="mt-2 text-small text-hint"><b>{gset.size}</b>{` / ${D.groups.length} guruhda dars bor · `}<b>{[...gset].reduce((s, g) => s + stud(g), 0)}</b>{` o'quvchi · `}<b>{usedRooms.size}</b>{` / ${rooms.length} xona band · o'rtacha bandlik `}<b>{`${rooms.length ? Math.round(busy / (rooms.length * SLOTS.length) * 100) : 0}%`}</b></div>
    </>
  );
}

const SMALL_B = 'flex items-center gap-1 text-tiny';
const SMALL = `${SMALL_B} text-subtle`;
const SIC = 'size-3 shrink-0 align-[-0.2em]';

function FreeCell({ now, free, total }: { slot: number; now: boolean; free: { id: number; name?: unknown }[]; total: number }) {
  return (
    <td className={`${TD} max-w-65 min-w-50 ${now ? 'bg-tt-bad-bg2' : 'bg-tt-green-bg'}`}>
      <div className="mb-1 text-tiny font-bold text-tt-green-ink">{`${free.length} / ${total} bo'sh`}</div>
      {free.length ? free.map(r => <span key={r.id} className="mr-0.75 mb-0.75 inline-block rounded-badge border border-tt-green-line bg-tt-green-l px-1.5 py-px text-tiny text-tt-ok-ink">{String(r.name)}</span>) : <span className="text-muted">Hammasi band</span>}
    </td>
  );
}
