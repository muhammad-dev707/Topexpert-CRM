// Elektron jurnal — «Davomat va baho» ko'rinishi: bir kunlik dars. Hamma avvaldan «Keldi», faqat kelmagan va
// kechikkanlar o'zgartiriladi va bir yo'la saqlanadi (server bugungi kunni 08:30–18:00 da qabul qiladi).
// Davomat saqlangach kelgan o'quvchilarga shu qatorning o'zida 2–5 baho qo'yiladi.
import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { toast } from '@/components/common/toast';
import { Avatar, Empty, panel } from './ui';
import { addDays, attOf, avg, DAY_FULL, dayMonth, fmtAvg, gradesOf, markOf, saveGrade, saveMark, studentsOf, today, weekday, type Mark, type Subj } from '../teacher.logic';

// Davomat belgilari: holat, nomi, ikonka, tanlangandagi rang, ustiga borgandagi rang
const MARKS: [Mark, string, string, string, string][] = [
  ['Keldi', 'Keldi', 'check', 'border-ok bg-ok text-white', 'hover:border-ok hover:text-ok'],
  ['Kechikdi', 'Kechikdi', 'clock', 'border-warn bg-warn text-white', 'hover:border-warn hover:text-warn'],
  ['Sababli', 'Sababli', 'fileText', 'border-info bg-info text-white', 'hover:border-info hover:text-info'],
  ['Kelmadi', 'Sababsiz', 'x', 'border-bad bg-bad text-white', 'hover:border-bad hover:text-bad'],
];
const ROW_TONE: Record<Mark, string> = { Keldi: 'border-l-ok', Kechikdi: 'border-l-warn bg-warn-l/40', Sababli: 'border-l-info bg-info-l/40', Kelmadi: 'border-l-bad bg-bad-l/40' };
export const GRADE_TONE: Record<number, string> = { 5: 'bg-ok text-white', 4: 'bg-primary text-white', 3: 'bg-warn text-white', 2: 'bg-bad text-white' };

function Arrow({ dir }: { dir: 'l' | 'r' }) {
  return <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === 'l' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} /></svg>;
}

function Tile({ n, label, tone, className = '' }: { n: number | string; label: string; tone: string; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col items-start gap-1.5 rounded-control bg-soft px-2.5 py-2 form:flex-row form:items-center form:gap-3 form:px-3.5 form:py-2.5 ${className}`}>
      <span className={`size-2.5 shrink-0 rounded-full ${tone}`} />
      <div className="min-w-0">
        <div className="text-stat leading-none font-bold text-head">{n}</div>
        <div className="mt-1 truncate text-label text-muted">{label}</div>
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
    const m = markFor(st.id);
    const absent = m === 'Sababli' || m === 'Kelmadi';
    const canGrade = gradable(st.id);
    const g = gradeOf(st.id);
    const open = pick === st.id;
    return (
      <div key={st.id} className={`grid grid-cols-1 items-center gap-y-2.5 border-b border-l-3 border-b-row-line px-3 py-3 last:border-b-0 hover:bg-row-hover form:grid-cols-[2rem_minmax(0,1fr)] form:gap-x-4 form:px-4 lg:grid-cols-[2rem_minmax(0,1fr)_12rem_6rem] lg:py-2.5 ${ROW_TONE[m]}`}>
        <span className="hidden text-small text-muted tabular-nums form:block">{i + 1}</span>
        <a href={`#/teacher/student/${st.id}`} className="flex min-w-0 items-center gap-3 no-underline">
          <Avatar name={st.fullname} src={st.photo || st.avatar} />
          <span className="min-w-0">
            <span className="block text-body leading-snug font-medium text-head form:truncate"><span className="mr-1 text-small font-normal text-muted form:hidden">{i + 1}.</span>{st.fullname}</span>
            <span className={`block text-label ${m === 'Keldi' ? 'text-muted' : m === 'Kechikdi' ? 'text-warn-ink' : m === 'Sababli' ? 'text-info' : 'text-bad'}`}>{MARKS.find(x => x[0] === m)![1]}</span>
          </span>
        </a>
        <div className="flex items-center justify-between gap-3 form:col-start-2 lg:contents">
          {/* Davomat: 4 ta doira */}
          <div className="flex items-center gap-2 lg:justify-self-center">
            {MARKS.map(([v, label, icon, on, hover]) => (
              <button
                key={v} type="button" title={label} aria-label={label} aria-pressed={v === m} onClick={() => set(st.id, v)}
                className={`grid size-9 cursor-pointer place-items-center rounded-full border-2 transition-all form:size-8 ${v === m ? `${on} scale-105 shadow-card` : `border-line bg-card text-faint ${hover}`}`}
              ><Icon name={icon} className="size-4 shrink-0" /></button>
            ))}
          </div>
          {/* Baho: bitta katak, bosilsa 2–5 ochiladi */}
          <div className="relative lg:justify-self-center" onClick={e => e.stopPropagation()}>
            <button
              type="button" disabled={!canGrade || gBusy === st.id} onClick={() => setPick(open ? null : st.id)}
              title={canGrade ? (g ? "Bahoni o'zgartirish" : "Baho qo'yish") : absent ? "Kelmagan o'quvchiga baho qo'yilmaydi" : 'Avval davomatni saqlang'}
              className={`grid size-10 place-items-center rounded-control text-title font-bold transition-colors enabled:cursor-pointer disabled:cursor-not-allowed form:size-9 ${g ? `border-0 shadow-card ${GRADE_TONE[g]}` : canGrade ? 'border-2 border-dashed border-input-line bg-card text-faint hover:border-primary hover:text-primary' : 'border-0 bg-soft text-faint'} ${open ? 'outline-2 outline-offset-2 outline-primary' : ''}`}
            >{g || (canGrade ? '+' : '—')}</button>
            {open && (
              <div className="absolute top-1/2 right-full z-10 mr-2 flex -translate-y-1/2 gap-1 rounded-card bg-card p-2 shadow-modal">
                {[2, 3, 4, 5].map(v => (
                  <button key={v} type="button" onClick={() => putGrade(st.id, v)} className={`size-9 cursor-pointer rounded-control border-0 text-body font-bold ${g === v ? GRADE_TONE[v] : 'bg-soft text-head hover:bg-primary-l hover:text-primary'}`}>{v}</button>
                ))}
                {g > 0 && <button type="button" onClick={() => putGrade(st.id, null)} title="Bahoni o'chirish" className="size-9 cursor-pointer rounded-control border-0 bg-bad-l text-body text-bad">×</button>}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const pct = students.length ? Math.round((n(m => m === 'Keldi' || m === 'Kechikdi') / students.length) * 100) : 0;

  return (
    <>
      {/* Sana tanlash */}
      <div className={`${panel} mb-4 flex flex-col gap-3 p-3 form:flex-row form:flex-wrap form:items-center`}>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => go(addDays(date, -1))} className="grid size-9 cursor-pointer place-items-center rounded-control border-0 bg-soft text-control hover:bg-primary-l hover:text-primary" title="Oldingi kun"><Arrow dir="l" /></button>
          <div className="relative min-w-0 flex-1 px-2 text-center form:min-w-40 form:flex-none">
            <input type="date" value={date} max={t} onChange={e => go(e.target.value || t)} aria-label="Sanani tanlash" className="absolute inset-0 size-full cursor-pointer opacity-0 form:hidden" />
            <div className="text-body font-semibold text-head">{dayMonth(date)}</div>
            <div className="text-label text-muted">{date === t ? 'Bugun' : DAY_FULL[weekday(date)]}</div>
          </div>
          <button type="button" disabled={date >= t} onClick={() => go(addDays(date, 1))} className="grid size-9 place-items-center rounded-control border-0 bg-soft text-control enabled:cursor-pointer enabled:hover:bg-primary-l enabled:hover:text-primary disabled:opacity-40" title="Keyingi kun"><Arrow dir="r" /></button>
          {date !== t && <button type="button" onClick={() => go(t)} className="ml-1 cursor-pointer rounded-control border-0 bg-primary-l px-3 py-2 text-small font-semibold text-primary form:hidden">Bugun</button>}
        </div>
        <input type="date" value={date} max={t} onChange={e => go(e.target.value || t)} className="hidden rounded-control border border-input-line bg-card px-2.5 py-1.75 text-body form:block" />
        {date !== t && <button type="button" onClick={() => go(t)} className="hidden cursor-pointer rounded-control border-0 bg-primary-l px-3 py-1.75 text-small font-semibold text-primary form:block">Bugun</button>}
        <div className="grid grid-cols-1 gap-2 form:ml-auto form:flex form:items-center">
          <Button icon="check" className="justify-center" onClick={allPresent} disabled={!students.length}>Hammasi keldi</Button>
          <Button variant="primary" icon="calCheck" className="justify-center max-form:hidden" disabled={busy || !students.length || (!changed.length && !isNew)} onClick={submit}>{busy ? 'Saqlanmoqda…' : 'Davomatni saqlash'}</Button>
        </div>
      </div>

      {/* Ko'rsatkichlar */}
      <div className={`${panel} mb-4 p-4`}>
        <div className="grid grid-cols-4 gap-2 form:grid-cols-3 form:gap-3 lg:grid-cols-5">
          <Tile n={n(m => m === 'Keldi')} label="Keldi" tone="bg-ok" />
          <Tile n={n(m => m === 'Kechikdi')} label="Kechikdi" tone="bg-warn" />
          <Tile n={n(m => m === 'Sababli')} label="Sababli" tone="bg-info" />
          <Tile n={n(m => m === 'Kelmadi')} label="Sababsiz" tone="bg-bad" />
          <Tile n={fmtAvg(dayAvg)} label="O'rtacha baho" tone="bg-primary" className="max-form:hidden" />
        </div>
        <div className="mt-3.5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-fin-track"><div className="h-full rounded-full bg-ok transition-all" style={{ width: `${pct}%` }} /></div>
          <span className="text-small font-semibold text-head tabular-nums">{pct}%</span>
          <span className="text-small text-muted form:hidden">· o'rtacha <b className="text-head">{fmtAvg(dayAvg)}</b></span>
        </div>
        <div className={`mt-3 rounded-control px-3 py-2 text-small ${changed.length && !isNew ? 'bg-warn-l text-warn-ink' : isNew ? 'bg-info-l text-primary' : 'bg-ok-l text-ok-ink'}`}>
          {isNew ? "Davomat hali saqlanmagan. Hamma «Keldi» deb belgilangan — faqat kelmagan va kechikkanlarni o'zgartirib, «Davomatni saqlash»ni bosing. Shundan keyin baho qo'yish ochiladi."
            : changed.length ? `${changed.length} ta o'zgarish saqlanmagan — «Davomatni saqlash»ni bosing.`
              : "Davomat saqlangan. Kelgan o'quvchilarga 2–5 baho qo'ying — baho darhol saqlanadi."}
        </div>
      </div>

      {/* O'quvchilar */}
      {!students.length ? <div className={panel}><Empty>Bu guruhda o'quvchi yo'q</Empty></div> : (
        <div className={`${panel} overflow-hidden`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line px-4 py-2.5 text-small text-muted lg:hidden">
            {MARKS.map(([v, label, icon, on]) => <span key={v} className="inline-flex items-center gap-1.5"><span className={`grid size-5 place-items-center rounded-full border-2 ${on}`}><Icon name={icon} className="size-3 shrink-0" /></span>{label}</span>)}
          </div>
          <div className="grid grid-cols-[2rem_minmax(0,1fr)_12rem_6rem] gap-x-4 border-b border-line bg-soft px-4 py-2.5 text-label font-semibold tracking-wide text-muted uppercase max-lg:hidden">
            <span>№</span><span>O'quvchi</span><span className="text-center">Davomat</span><span className="text-center">Baho</span>
          </div>
          {students.map((st, i) => row(st, i))}
        </div>
      )}

      {/* Telefonda: saqlash tugmasi pastda doim ko'rinib turadi */}
      {!!students.length && (!!changed.length || isNew) && (
        <>
          <div className="h-20 form:hidden" />
          <div className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-card bg-card p-2.5 pl-4 shadow-modal form:hidden">
            <div className="min-w-0 flex-1 text-small leading-tight">
              <b className="block text-head">{isNew ? 'Davomat saqlanmagan' : `${changed.length} ta o'zgarish`}</b>
              <span className="text-muted">{n(m => m === 'Keldi' || m === 'Kechikdi')} keldi · {n(m => m === 'Sababli' || m === 'Kelmadi')} kelmadi</span>
            </div>
            <Button variant="primary" icon="calCheck" disabled={busy} onClick={submit}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</Button>
          </div>
        </>
      )}
    </>
  );
}
