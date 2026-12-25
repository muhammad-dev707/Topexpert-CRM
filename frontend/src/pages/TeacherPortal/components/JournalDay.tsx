// Elektron jurnal — «Davomat va baho» ko'rinishi: bir kunlik dars. Hamma avvaldan «Keldi», faqat kelmagan va
// kechikkanlar o'zgartiriladi va bir yo'la saqlanadi (server bugungi kunni 08:30–18:00 da qabul qiladi).
// Davomat saqlangach kelgan o'quvchilarga shu qatorning o'zida 2–5 baho qo'yiladi.
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { toast } from '@/components/common/toast';
import { Avatar, Empty, panel } from './ui';
import { addDays, attOf, avg, DAY_FULL, dayMonth, fmtAvg, gradesOf, markOf, saveGrade, saveMark, studentsOf, today, weekday, type Mark, type Subj } from '../teacher.logic';

const MARKS: [Mark, string, string][] = [
  ['Keldi', 'Keldi', 'bg-ok text-white shadow-card'],
  ['Kechikdi', 'Kechikdi', 'bg-warn text-white shadow-card'],
  ['Sababli', 'Sababli', 'bg-info text-white shadow-card'],
  ['Kelmadi', 'Sababsiz', 'bg-bad text-white shadow-card'],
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
  const [editing, setEditing] = useState<number | null>(null); // bahosi qayta tanlanayotgan o'quvchi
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
    try { await saveGrade(gid, s, sid, date, v); bump(x => x + 1); setEditing(null); } catch (e) { toast((e as Error).message, 'err'); }
    setGBusy(null);
  };
  const gradable = (sid: number) => { const sv = saved.get(sid); return (sv === 'Keldi' || sv === 'Kechikdi') && markFor(sid) === sv; };

  const row = (st: Record<string, any>, i: number) => {
    const m = markFor(st.id);
    const absent = m === 'Sababli' || m === 'Kelmadi';
    const canGrade = gradable(st.id);
    const g = gradeOf(st.id);
    return (
      <div key={st.id} className={`grid grid-cols-1 items-center gap-y-2.5 border-b border-l-3 border-b-row-line px-3 py-3 last:border-b-0 hover:bg-row-hover form:grid-cols-[2rem_minmax(0,1fr)] form:gap-x-4 form:gap-y-2 form:px-4 form:py-2.5 lg:grid-cols-[2rem_minmax(0,1fr)_19rem_9rem] ${ROW_TONE[m]}`}>
        <span className="hidden text-small text-muted tabular-nums form:block">{i + 1}</span>
        <a href={`#/teacher/student/${st.id}`} className="flex min-w-0 items-center gap-3 no-underline">
          <Avatar name={st.fullname} src={st.photo || st.avatar} />
          <span className="min-w-0">
            <span className="block text-body leading-snug font-medium text-head form:truncate"><span className="mr-1 text-small font-normal text-muted form:hidden">{i + 1}.</span>{st.fullname}</span>
          </span>
        </a>
        <div className="grid grid-cols-4 rounded-control bg-chip p-0.5 form:col-start-2 form:inline-flex form:justify-self-start lg:col-start-auto lg:justify-self-center">
          {MARKS.map(([v, label, on]) => {
            const active = v === m;
            return (
              <button
                key={v} type="button" onClick={() => set(st.id, v)}
                className={`cursor-pointer rounded-badge border-0 px-1 py-2 text-small transition-colors form:px-2.5 form:py-1.5 ${active ? `${on} font-semibold` : 'bg-transparent text-subtle hover:text-head'}`}
              >{label}</button>
            );
          })}
        </div>
        {g && editing !== st.id ? (
          // Baho qo'yilgan: faqat shu baho ko'rinadi, bosilsa o'zgartirish ochiladi
          <div className="flex items-center gap-2 form:col-start-2 lg:col-start-auto lg:justify-center">
            <button
              type="button" disabled={!canGrade} onClick={() => setEditing(st.id)} title="Bahoni o'zgartirish"
              className={`grid h-9 min-w-9 place-items-center rounded-control border-0 px-2 text-body font-bold shadow-card enabled:cursor-pointer form:h-8 form:min-w-8 ${GRADE_TONE[g]}`}
            >{g}</button>
            <span className="text-small text-muted lg:hidden">{g === 5 ? "a'lo" : g === 4 ? 'yaxshi' : g === 3 ? 'qoniqarli' : 'qoniqarsiz'}</span>
          </div>
        ) : (
          <div className={`grid grid-cols-5 gap-1.5 form:col-start-2 form:flex form:items-center form:justify-start form:gap-1 lg:col-start-auto lg:justify-center ${canGrade ? '' : 'opacity-40'}`} title={canGrade ? "Baho qo'ying" : absent ? "Kelmagan o'quvchiga baho qo'yilmaydi" : 'Avval davomatni saqlang'}>
            {[2, 3, 4, 5].map(v => (
              <button
                key={v} type="button" disabled={!canGrade || gBusy === st.id} onClick={() => putGrade(st.id, v)}
                className={`h-9 w-full rounded-control border-0 text-body font-bold transition-colors enabled:cursor-pointer disabled:cursor-not-allowed form:size-8 ${g === v ? GRADE_TONE[v] : 'bg-soft text-subtle enabled:hover:bg-primary-l enabled:hover:text-primary'}`}
              >{v}</button>
            ))}
            {editing === st.id ? (
              <button type="button" disabled={gBusy === st.id} onClick={() => putGrade(st.id, null)} title="Bahoni o'chirish" className="h-9 w-full cursor-pointer rounded-control border-0 bg-bad-l text-body text-bad form:size-8">×</button>
            ) : <span className="form:hidden" />}
          </div>
        )}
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
          <div className="grid grid-cols-[2rem_minmax(0,1fr)_19rem_9rem] gap-x-4 border-b border-line bg-soft px-4 py-2.5 text-label font-semibold tracking-wide text-muted uppercase max-lg:hidden">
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
