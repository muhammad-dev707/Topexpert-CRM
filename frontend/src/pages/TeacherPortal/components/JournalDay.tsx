// Elektron jurnal — «Davomat va baho» ko'rinishi: bir kunlik dars. Hamma avvaldan «Keldi», faqat kelmagan va
// kechikkanlar o'zgartiriladi va bir yo'la saqlanadi (server bugungi kunni 08:30–18:00 da qabul qiladi).
// Davomat saqlangach kelgan o'quvchilarga shu qatorning o'zida 2–5 baho qo'yiladi.
import { useEffect, useState } from 'react';
import { Icon } from '@/components/common/Icon';
import { toast } from '@/components/common/toast';
import { Avatar, Empty, panel } from './ui';
import { addDays, attOf, avg, DAY_FULL, dayMonth, fmtAvg, gradesOf, markOf, saveGrade, saveMark, studentsOf, today, weekday, type Mark, type Subj } from '../teacher.logic';

// Davomat belgilari: holat, nomi, ikonka va ranglari (tanlangan doira, bo'sh doira ustida, qator chizig'i, avatar halqasi, yozuv)
interface MarkUi { v: Mark; label: string; icon: string; on: string; hover: string; edge: string; ring: string; text: string; dot: string }
const MARKS: MarkUi[] = [
  { v: 'Keldi', label: 'Keldi', icon: 'check', on: 'bg-ok text-white ring-4 ring-ok/15', hover: 'hover:bg-ok-l hover:text-ok', edge: 'border-l-ok', ring: 'ring-ok/40', text: 'text-ok', dot: 'bg-ok' },
  { v: 'Kechikdi', label: 'Kechikdi', icon: 'clock', on: 'bg-warn text-white ring-4 ring-warn/15', hover: 'hover:bg-warn-l hover:text-warn', edge: 'border-l-warn', ring: 'ring-warn/50', text: 'text-warn-ink', dot: 'bg-warn' },
  { v: 'Sababli', label: 'Sababli', icon: 'fileText', on: 'bg-info text-white ring-4 ring-info/15', hover: 'hover:bg-info-l hover:text-info', edge: 'border-l-info', ring: 'ring-info/50', text: 'text-info', dot: 'bg-info' },
  { v: 'Kelmadi', label: 'Sababsiz', icon: 'x', on: 'bg-bad text-white ring-4 ring-bad/15', hover: 'hover:bg-bad-l hover:text-bad', edge: 'border-l-bad', ring: 'ring-bad/50', text: 'text-bad', dot: 'bg-bad' },
];
const ui = (m: Mark) => MARKS.find(x => x.v === m)!;
export const GRADE_TONE: Record<number, string> = { 5: 'bg-ok text-white', 4: 'bg-primary text-white', 3: 'bg-warn text-white', 2: 'bg-bad text-white' };
const GRADE_SOFT: Record<number, string> = { 5: 'bg-ok-l text-ok', 4: 'bg-primary-l text-primary', 3: 'bg-warn-l text-warn-ink', 2: 'bg-bad-l text-bad' };

function Arrow({ dir }: { dir: 'l' | 'r' }) {
  return <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === 'l' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} /></svg>;
}

// Davomat foizi aylanasi
function Ring({ pct }: { pct: number }) {
  const r = 30, c = 2 * Math.PI * r;
  return (
    <div className="relative size-20 shrink-0">
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="36" cy="36" r={r} fill="none" stroke="currentColor" strokeWidth="7" className="text-white/20" />
        <circle cx="36" cy="36" r={r} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="text-white transition-all duration-500" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">
        <div><b className="text-title">{pct}%</b><div className="mt-0.5 text-micro text-white/75">davomat</div></div>
      </div>
    </div>
  );
}

export function JournalDay({ gid, s, date, setDate }: { gid: number; s: Subj; date: string; setDate: (d: string) => void }) {
  const [, bump] = useState(0);
  const [draft, setDraft] = useState<Record<string, Mark>>({});
  const [busy, setBusy] = useState(false);
  const [gBusy, setGBusy] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null); // baho tanlash oynasi ochiq o'quvchi
  useEffect(() => {
    const close = () => setPick(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);
  const students = studentsOf(gid, s);
  const saved = new Map(attOf(gid, s).filter(a => a.date === date).map(a => [a.studentId, markOf(a)]));
  const grades = gradesOf(gid, s).filter(g => g.date === date);
  const k = (sid: number) => `${gid}:${s.key}:${date}:${sid}`;
  const markFor = (sid: number): Mark => draft[k(sid)] || (saved.get(sid) as Mark) || 'Keldi';
  const set = (sid: number, m: Mark) => setDraft(d => ({ ...d, [k(sid)]: m }));
  const isNew = students.some(st => !saved.has(st.id));
  const changed = students.filter(st => !saved.has(st.id) || saved.get(st.id) !== markFor(st.id));
  const n = (f: (m: Mark) => boolean) => students.filter(st => f(markFor(st.id))).length;
  const gradeOf = (sid: number) => Number(grades.find(g => g.studentId === sid)?.grade) || 0;
  const dayAvg = avg(grades.map(g => Number(g.grade)).filter(Boolean));
  const t = today();

  const go = (d: string) => { if (d > t) return; setDate(d); setDraft({}); };
  const submit = async () => {
    setBusy(true);
    try {
      for (const st of changed) await saveMark(gid, s, st.id, date, markFor(st.id));
      setDraft({}); bump(x => x + 1);
      toast(`Davomat saqlandi: ${students.length} o'quvchi`, 'ok');
    } catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };
  const allPresent = () => setDraft(d => { const x = { ...d }; for (const st of students) x[k(st.id)] = 'Keldi'; return x; });
  const putGrade = async (sid: number, v: number | null) => {
    setGBusy(sid);
    try { await saveGrade(gid, s, sid, date, v); bump(x => x + 1); setPick(null); } catch (e) { toast((e as Error).message, 'err'); }
    setGBusy(null);
  };
  const gradable = (sid: number) => { const sv = saved.get(sid); return (sv === 'Keldi' || sv === 'Kechikdi') && markFor(sid) === sv; };

  const row = (st: Record<string, any>, i: number) => {
    const m = markFor(st.id), u = ui(m);
    const absent = m === 'Sababli' || m === 'Kelmadi';
    const canGrade = gradable(st.id);
    const g = gradeOf(st.id);
    const open = pick === st.id;
    return (
      <div key={st.id} className={`grid grid-cols-1 items-center gap-y-3 rounded-card border-l-4 bg-card px-3.5 py-3 shadow-card transition-all hover:shadow-kpi-hover form:grid-cols-[2rem_minmax(0,1fr)] form:gap-x-4 form:px-4 lg:grid-cols-[2rem_minmax(0,1fr)_12.5rem_6rem] ${u.edge} ${m === 'Kelmadi' ? 'bg-linear-to-r from-bad-l/60 to-card' : m === 'Sababli' ? 'bg-linear-to-r from-info-l/70 to-card' : m === 'Kechikdi' ? 'bg-linear-to-r from-warn-l/50 to-card' : ''}`}>
        <span className="hidden text-small font-medium text-faint tabular-nums form:block">{String(i + 1).padStart(2, '0')}</span>
        <a href={`#/teacher/student/${st.id}`} className="group/st flex min-w-0 items-center gap-3 no-underline">
          <span className={`rounded-full ring-2 ring-offset-2 ring-offset-card ${u.ring}`}><Avatar name={st.fullname} src={st.photo || st.avatar} size="size-9" /></span>
          <span className="min-w-0">
            <span className="block text-body leading-snug font-semibold text-head group-hover/st:text-primary form:truncate"><span className="mr-1 text-small font-normal text-faint form:hidden">{i + 1}.</span>{st.fullname}</span>
            <span className={`mt-0.5 inline-flex items-center gap-1.5 text-label font-medium ${u.text}`}><span className={`size-1.5 rounded-full ${u.dot}`} />{u.label}{g ? <span className="text-muted">· baho {g}</span> : null}</span>
          </span>
        </a>
        <div className="flex items-center justify-between gap-3 form:col-start-2 lg:contents">
          {/* Davomat: 4 ta doira */}
          <div className="flex items-center gap-2 lg:justify-self-center">
            {MARKS.map(x => (
              <button
                key={x.v} type="button" title={x.label} aria-label={x.label} aria-pressed={x.v === m} onClick={() => set(st.id, x.v)}
                className={`grid size-9 cursor-pointer place-items-center rounded-full border-0 transition-all duration-200 ${x.v === m ? x.on : `bg-soft text-faint ${x.hover}`}`}
              ><Icon name={x.icon} className="size-4 shrink-0" /></button>
            ))}
          </div>
          {/* Baho: bitta katak, bosilsa 2–5 ochiladi */}
          <div className="relative lg:justify-self-center" onClick={e => e.stopPropagation()}>
            <button
              type="button" disabled={!canGrade || gBusy === st.id} onClick={() => setPick(open ? null : st.id)}
              title={canGrade ? (g ? "Bahoni o'zgartirish" : "Baho qo'yish") : absent ? "Kelmagan o'quvchiga baho qo'yilmaydi" : 'Avval davomatni saqlang'}
              className={`grid size-11 place-items-center rounded-card text-title font-extrabold transition-all enabled:cursor-pointer disabled:cursor-not-allowed ${g ? `border-0 shadow-card enabled:hover:scale-105 ${GRADE_TONE[g]}` : canGrade ? 'border-2 border-dashed border-input-line bg-card text-faint hover:border-primary hover:bg-primary-l hover:text-primary' : 'border-0 bg-soft text-faint'} ${open ? 'ring-4 ring-primary/20' : ''}`}
            >{g || (canGrade ? '+' : '—')}</button>
            {open && (
              <div className="absolute top-1/2 right-full z-10 mr-2.5 flex -translate-y-1/2 items-center gap-1.5 rounded-card border border-line bg-card p-2 shadow-modal">
                {[2, 3, 4, 5].map(v => (
                  <button key={v} type="button" onClick={() => putGrade(st.id, v)} className={`size-10 cursor-pointer rounded-control border-0 text-title font-bold transition-transform hover:scale-110 ${g === v ? GRADE_TONE[v] : `${GRADE_SOFT[v]}`}`}>{v}</button>
                ))}
                {g > 0 && <button type="button" onClick={() => putGrade(st.id, null)} title="Bahoni o'chirish" className="ml-0.5 grid size-10 cursor-pointer place-items-center rounded-control border-0 bg-soft text-muted hover:bg-bad-l hover:text-bad"><Icon name="trash" className="size-4" /></button>}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const pct = students.length ? Math.round((n(m => m === 'Keldi' || m === 'Kechikdi') / students.length) * 100) : 0;
  const status = isNew
    ? { tone: 'bg-info-l text-primary', icon: 'alert', text: "Davomat hali saqlanmagan. Hamma «Keldi» — faqat kelmagan va kechikkanlarni belgilab, saqlang. Shundan keyin baho qo'yish ochiladi." }
    : changed.length
      ? { tone: 'bg-warn-l text-warn-ink', icon: 'alert', text: `${changed.length} ta o'zgarish saqlanmagan — «Davomatni saqlash»ni bosing.` }
      : { tone: 'bg-ok-l text-ok-ink', icon: 'check', text: "Davomat saqlangan. Kelgan o'quvchilarga baho qo'ying — katakni bosing, baho darhol saqlanadi." };
  const chip = (label: string, num: number | string, dot: string) => (
    <div className="flex min-w-0 items-center gap-2.5 rounded-control bg-white/12 px-3 py-2 backdrop-blur-sm">
      <span className={`size-2.5 shrink-0 rounded-full ring-2 ring-white/40 ${dot}`} />
      <div className="min-w-0 leading-tight"><b className="block text-stat">{num}</b><span className="block truncate text-label text-white/75">{label}</span></div>
    </div>
  );

  return (
    <>
      {/* Bosh karta: sana, davomat foizi, ko'rsatkichlar, tugmalar */}
      <div className="mb-3 rounded-card bg-linear-to-br from-primary to-primary-d p-4 text-white shadow-card form:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go(addDays(date, -1))} className="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-white/15 text-white hover:bg-white/25" title="Oldingi kun"><Arrow dir="l" /></button>
            <div className="relative min-w-0 flex-1 px-1 text-center lg:min-w-36 lg:flex-none">
              <input type="date" value={date} max={t} onChange={e => go(e.target.value || t)} aria-label="Sanani tanlash" title="Sanani tanlash" className="absolute inset-0 size-full cursor-pointer opacity-0" />
              <div className="text-title leading-tight font-bold">{dayMonth(date)}</div>
              <div className="inline-flex items-center gap-1.5 text-small text-white/75"><Icon name="cal" className="size-3.5" />{date === t ? 'Bugun' : DAY_FULL[weekday(date)]}</div>
            </div>
            <button type="button" disabled={date >= t} onClick={() => go(addDays(date, 1))} className="grid size-9 place-items-center rounded-full border-0 bg-white/15 text-white enabled:cursor-pointer enabled:hover:bg-white/25 disabled:opacity-35" title="Keyingi kun"><Arrow dir="r" /></button>
            {date !== t && <button type="button" onClick={() => go(t)} className="ml-1 cursor-pointer rounded-full border-0 bg-white px-3 py-1.5 text-small font-semibold text-primary">Bugun</button>}
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Ring pct={pct} />
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 form:grid-cols-5">
              {chip('Keldi', n(m => m === 'Keldi'), 'bg-ok')}
              {chip('Kechikdi', n(m => m === 'Kechikdi'), 'bg-warn')}
              {chip('Sababli', n(m => m === 'Sababli'), 'bg-info')}
              {chip('Sababsiz', n(m => m === 'Kelmadi'), 'bg-bad')}
              <div className="col-span-2 form:col-span-1">{chip("O'rtacha", fmtAvg(dayAvg), 'bg-white')}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 form:grid-cols-2 lg:flex lg:flex-col">
            <button type="button" onClick={allPresent} disabled={!students.length} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border border-white/30 bg-white/10 px-4 py-2.5 text-body font-semibold whitespace-nowrap text-white hover:bg-white/20 disabled:opacity-50"><Icon name="check" className="size-4" />Hammasi keldi</button>
            <button type="button" onClick={submit} disabled={busy || !students.length || (!changed.length && !isNew)} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border-0 bg-white px-4 py-2.5 text-body font-semibold whitespace-nowrap text-primary shadow-card hover:bg-primary-l disabled:cursor-default disabled:opacity-60 max-form:hidden"><Icon name="calCheck" className="size-4" />{busy ? 'Saqlanmoqda…' : 'Davomatni saqlash'}</button>
          </div>
        </div>
      </div>
      <div className={`mb-4 flex items-start gap-2 rounded-control px-3.5 py-2.5 text-small ${status.tone}`}>
        <Icon name={status.icon} className="mt-px size-4 shrink-0" /><span>{status.text}</span>
      </div>

      {/* O'quvchilar */}
      {!students.length ? <div className={panel}><Empty>Bu guruhda o'quvchi yo'q</Empty></div> : (
        <>
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-small text-muted lg:hidden">
            {MARKS.map(x => <span key={x.v} className="inline-flex items-center gap-1.5"><span className={`grid size-5 place-items-center rounded-full ${x.dot} text-white`}><Icon name={x.icon} className="size-3 shrink-0" /></span>{x.label}</span>)}
          </div>
          <div className="mb-2 grid grid-cols-[2rem_minmax(0,1fr)_12.5rem_6rem] gap-x-4 px-5 text-label font-semibold tracking-wider text-muted uppercase max-lg:hidden">
            <span>№</span><span>O'quvchi</span><span className="text-center">Davomat</span><span className="text-center">Baho</span>
          </div>
          <div className="flex flex-col gap-2">{students.map((st, i) => row(st, i))}</div>
        </>
      )}

      {/* Telefonda: saqlash tugmasi pastda doim ko'rinib turadi */}
      {!!students.length && (!!changed.length || isNew) && (
        <>
          <div className="h-20 form:hidden" />
          <div className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-card bg-linear-to-r from-primary to-primary-d p-2.5 pl-4 text-white shadow-modal form:hidden">
            <div className="min-w-0 flex-1 text-small leading-tight">
              <b className="block">{isNew ? 'Davomat saqlanmagan' : `${changed.length} ta o'zgarish`}</b>
              <span className="text-white/75">{n(m => m === 'Keldi' || m === 'Kechikdi')} keldi · {n(m => m === 'Sababli' || m === 'Kelmadi')} kelmadi</span>
            </div>
            <button type="button" disabled={busy} onClick={submit} className="inline-flex cursor-pointer items-center gap-2 rounded-control border-0 bg-white px-4 py-2.5 text-body font-semibold text-primary disabled:opacity-60"><Icon name="calCheck" className="size-4" />{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
          </div>
        </>
      )}
    </>
  );
}
