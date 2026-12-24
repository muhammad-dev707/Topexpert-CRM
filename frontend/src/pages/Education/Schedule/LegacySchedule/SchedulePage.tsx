// Eski dars jadvali (/schedule-old) — O'quv bo'limi. 4 ta semestr, haftalik ko'rinish (aniq sanalar bilan).
// Holat sahifa ochilganda yangidan boshlanadi; har o'zgarishda butun ko'rinish qayta chiziladi (eski draw() kabi)
import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { addDays, todayISO } from '@/utils/formatters';
import { api } from '@/services/api';
import { by, load, nameOf, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { PageHead } from '@/components/common/PageHead';
import { confirmDialog } from '@/components/common/Modal';
import { holidayModal } from '../Holidays/HolidayModal';
import { TT, WDAYS, fd, mondayOf, monthName, monthsOf, semOfRec, sems, weeksOf } from './model';
import type { Resolve } from './drag';
import { editLesson, addLesson } from './Dialogs/LessonDialogs';
import { autoFill, autoFillModal, copyModal, semModal } from './Dialogs/SemesterDialogs';
import { MonthCal } from './Month/MonthCal';
import { Overview } from './Overview/Overview';
import { WeekTable } from './Week/WeekTable';
import { BTN, BTN_SM, FILTERS, FIN, SANA, SEG, segBtn, type St } from './ui';

const IC = 'size-btn-icon shrink-0';

export function LegacySchedulePage() {
  const t = todayISO();
  const st = useRef<St>({ mode: 'group', id: 'all', day: Math.min(5, (new Date(t + 'T00:00:00').getDay() + 6) % 7), q: '', ft: '', fr: '', sem: Math.max(1, sems().findIndex(s => t <= s.to) + 1), week: '', view: 'week', month: '', date: '' }).current;
  const [n, setN] = useState(0);
  const [q, setQ] = useState(st.q);
  const draw = () => { setQ(st.q); setN(x => x + 1); };
  const scrollQ = useRef(false);

  const fixWeek = () => { const s = sems()[st.sem - 1]; if (!st.week || st.week < mondayOf(s.from) || st.week > s.to) st.week = mondayOf(t >= s.from && t <= s.to ? t : s.from); };
  const fixMonth = () => { const ms = monthsOf(sems()[st.sem - 1]); if (!ms.includes(st.month)) st.month = ms.includes(t.slice(0, 7)) ? t.slice(0, 7) : ms[0]; };
  const D = store.data; fixWeek(); fixMonth();
  const sem = sems()[st.sem - 1];
  const rooms = D.rooms || [];
  const list = st.mode === 'group' ? [{ id: 'all' as string | number, name: 'Barcha guruhlar' }, ...D.groups.map(g => ({ id: g.id as string | number, name: g.name }))] : st.mode === 'teacher' ? D.teachers.map(x => ({ id: x.id as string | number, name: x.fullname })) : [{ id: 'all' as string | number, name: 'Barcha xonalar' }, ...rooms.map(r => ({ id: r.id as string | number, name: String(r.name) }))];
  if (!st.id || !list.some(x => String(x.id) === String(st.id))) st.id = list[0] ? String(list[0].id) : '';
  const isAll = st.id === 'all';
  const key = st.mode === 'group' ? 'groupId' : st.mode === 'teacher' ? 'teacherId' : 'roomId';
  const dates = WDAYS.map((_, i) => addDays(st.week, i));
  const inSem = (d: string) => d >= sem.from && d <= sem.to;
  const semCount = TT().filter(x => !x.date && semOfRec(x) === st.sem && String(x[key]) === st.id && !x.to).length;

  const goDate = (d: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return;
    const i = sems().findIndex(s => d >= mondayOf(s.from) && d <= s.to);
    if (i < 0) return toast("Bu sana hech bir semestrga to'g'ri kelmaydi — «Semestr sanalari»ni tekshiring", 'err');
    st.sem = i + 1; st.date = d; st.week = mondayOf(d); st.day = Math.min(5, (new Date(d + 'T00:00:00').getDay() + 6) % 7); draw();
  };
  const onEdit = (id: number, date: string) => editLesson(by('timetable', id), date, st.sem, draw);
  const onAdd = (di: number, slot: number) => addLesson({ sem: st.sem, groupId: Number(st.id), day: WDAYS[di], slot }, draw);
  // sichqoncha bilan ko'chirish: haftalikda — kun/para, umumiy ko'rinishda — para (xona rejimida xona ham)
  const resolve: Resolve = (td, d) => {
    const slot = td.slot;
    if (!isAll) { const di = Number(td.day); return inSem(dates[di]) ? { date: dates[di], day: WDAYS[di], slot } : null; }
    const date = dates[st.day]; if (!inSem(date)) return null;
    const col = td.col; const first = by('timetable', d.ids[0]);
    if (st.mode === 'group') { if (first && col !== String(first.groupId)) { toast("Darsni faqat o'z guruhi ustunida ko'chirish mumkin", 'err'); return null; } return { date, day: WDAYS[st.day], slot }; }
    return { date, day: WDAYS[st.day], slot, ...(col ? { roomId: Number(col) } : {}) };
  };
  const onAuto = () => isAll ? confirmDialog(`${st.sem}-semestr: barcha guruhlar jadvali fan soatlari bo'yicha avtomatik to'ldiriladi`, () => autoFill(null, st.sem, draw), "To'ldirish") : autoFillModal(Number(st.id), st.sem, draw);
  const onClear = () => confirmDialog(`${nameOf('groups', st.id)}: ${st.sem}-semestr jadvali butunlay tozalanadi`, async () => {
    const ids = TT().filter(x => x.groupId === Number(st.id) && semOfRec(x) === st.sem).map(x => x.id);
    for (const id of ids) await api(`/api/timetable/${id}?hard=1`, 'DELETE'); await load(); toast('Tozalandi'); draw();
  }, 'Tozalash');
  // Enter: bitta guruh topilsa — o'sha guruhning haftalik jadvaliga o'tadi
  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const v = e.currentTarget.value.trim().toLowerCase(); if (!v) return;
    const gs = D.groups.filter(g => String(g.name).toLowerCase().includes(v));
    const g = gs.find(x => String(x.name).toLowerCase() === v) || (gs.length === 1 ? gs[0] : null);
    if (g) { st.mode = 'group'; st.id = String(g.id); st.view = 'week'; st.q = ''; draw(); }
  };

  // chizilgandan keyin: qidiruvga mos birinchi ustun/darsga yoki tanlangan xonaga o'tish, qidiruv maydoniga fokus
  const root = useRef<HTMLDivElement>(null);
  const toTarget = () => {
    const r = root.current; if (!r || !st.q.trim()) return;
    (r.querySelector('th[data-col][data-hit]') || r.querySelector('[data-ocard][data-qhit]'))?.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'center' });
  };
  useEffect(() => {
    const r = root.current; if (!r || !isAll) return;
    toTarget();
    if (st.goRoom) { st.goRoom = false; (r.querySelector(`th[data-sel][data-col="${st.fr}"]`) || r.querySelector('[data-room]') || r.querySelector('th[data-freecol]'))?.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'center' }); }
    const qi = r.querySelector<HTMLInputElement>('input[data-q]');
    if (st.q && qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (scrollQ.current) { scrollQ.current = false; toTarget(); } }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const weekInput = (value: string) => (
    <label className={SANA}>Sana: <input type="date" className={FIN} defaultValue={value} min={sems()[0].from} max={sems()[sems().length - 1].to} onChange={e => goDate(e.target.value)} /></label>
  );
  const today = <button type="button" className={BTN_SM} onClick={() => goDate(t)}>Bugun</button>;

  return (
    <Fragment key={n}>
      <div ref={root}>
        <PageHead title="Dars jadvali">
          {st.mode === 'group' && isAll ? <button type="button" className={BTN()} onClick={onAuto}>Avtomatik to'ldirish</button> : null}
          {st.mode === 'group' && !isAll ? <>
            <button type="button" className={BTN()} onClick={() => copyModal(Number(st.id), st.sem, draw)}><Icon name="refresh" className={IC} /> Boshqa semestrga o'tkazish</button>
            <button type="button" className={BTN()} onClick={onAuto}>Avtomatik to'ldirish</button>
            <button type="button" className={BTN('default', 'text-bad! hover:text-bad!')} onClick={onClear}><Icon name="trash" className={IC} /> Tozalash</button>
          </> : null}
          <button type="button" className={BTN()} onClick={() => holidayModal(draw)}><Icon name="cal" className={IC} /> Dam olish kunlari</button>
          <button type="button" className={BTN()} onClick={() => semModal(draw)}><Icon name="cal" className={IC} /> Semestr sanalari</button>
          <button type="button" className={BTN()} onClick={() => window.print()}><Icon name="print" className={IC} /> Chop etish</button>
        </PageHead>
        <Card>
          <div className={`${SEG} mb-3`}>{sems().map((s, i) => (
            <button key={i} type="button" className={segBtn(st.sem === i + 1)} onClick={() => { st.sem = i + 1; st.week = ''; st.date = ''; draw(); }}>{`${i + 1}-semestr `}<small className="opacity-75">{`${fd(s.from)} – ${fd(s.to)}`}</small></button>
          ))}</div>
          <div className={FILTERS}>
            <div className={SEG}>{([['group', 'Guruh'], ['teacher', "O'qituvchi"], ['room', 'Xona']] as const).map(([v, l]) => (
              <button key={v} type="button" className={segBtn(st.mode === v)} onClick={() => { st.mode = v; st.id = ''; draw(); }}>{l}</button>
            ))}</div>
            {st.mode === 'group' && isAll ? null : (
              <select className={FIN} defaultValue={st.id} onChange={e => { st.id = e.target.value; draw(); }}>
                {list.filter(x => !(st.mode === 'group' && x.id === 'all')).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            )}
            {isAll ? <>
              {weekInput(dates[st.day])}{today}<span className="text-muted">{`${weeksOf(sem).indexOf(st.week) + 1}-hafta`}</span>
            </> : <>
              <div className={SEG}>{([['week', 'Hafta'], ['month', 'Oy'], ['sem', "To'liq semestr"]] as const).map(([v, l]) => (
                <button key={v} type="button" className={segBtn(st.view === v)} onClick={() => { st.view = v; draw(); }}>{l}</button>
              ))}</div>
              {st.view === 'week' ? <>
                {weekInput(st.date && mondayOf(st.date) === st.week ? st.date : st.week)}{today}
                <span className="text-muted">{`${weeksOf(sem).indexOf(st.week) + 1}-hafta: ${fd(st.week)} – ${fd(addDays(st.week, 5))}`}</span>
              </> : null}
              {st.view === 'month' ? (
                <select className={FIN} defaultValue={st.month} onChange={e => { st.month = e.target.value; draw(); }}>
                  {monthsOf(sem).map(m => <option key={m} value={m}>{monthName(m)}</option>)}
                </select>
              ) : null}
              <Badge tone="pri">{`Haftasiga ${semCount} ta dars`}</Badge>
            </>}
          </div>
          {isAll ? (
            <Overview
              st={st} dates={dates} inSemDay={inSem(dates[st.day])} q={q}
              onDay={i => { st.day = i; st.date = dates[st.day]; draw(); }}
              onFt={v => { st.ft = v; draw(); }}
              // xona tanlansa — barcha ustunlar qoladi, sahifa o'sha xonaga o'tadi va u belgilanadi
              onFr={v => { st.fr = v; st.goRoom = !!st.fr; draw(); }}
              onChip={nm => { st.q = st.q === nm ? '' : nm; draw(); }}
              onInput={v => { st.q = v; scrollQ.current = true; setQ(v); }}
              onEnter={onEnter}
              resolve={resolve} draw={draw} onEdit={onEdit}
            />
          ) : st.view === 'week' ? (
            <WeekTable st={st} t={t} dates={dates} inSem={inSem} keyOf={key} isAll={isAll} resolve={resolve} draw={draw} onEdit={onEdit} onAdd={onAdd} />
          ) : st.view === 'month' ? (
            <MonthCal ym={st.month} sem={sem} semNo={st.sem} keyOf={key} id={st.id} mode={st.mode} onEdit={onEdit} />
          ) : monthsOf(sem).map(m => <MonthCal key={m} ym={m} sem={sem} semNo={st.sem} keyOf={key} id={st.id} mode={st.mode} onEdit={onEdit} />)}
          <p className="mx-0 mt-2.5 mb-0 text-small text-muted">{`«+» — dars butun ${st.sem}-semestrga, har hafta shu kun va paraga qo'yiladi. Darsni bosib o'zgartirsangiz, «faqat shu kunga» yoki «semestr oxirigacha» deb so'raladi. `}<Badge tone="warn">shu kun</Badge> — faqat bitta sanada o'zgargan dars.</p>
        </Card>
      </div>
    </Fragment>
  );
}
