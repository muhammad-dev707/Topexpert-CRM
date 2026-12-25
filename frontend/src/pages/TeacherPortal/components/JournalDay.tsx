// Elektron jurnal — «Davomat va baho» ko'rinishi: bir kunlik dars. Hamma avvaldan «Keldi», faqat kelmagan va
// kechikkanlar o'zgartiriladi va bir yo'la saqlanadi (server bugungi kunni 08:30–18:00 da qabul qiladi).
// Davomat saqlangach kelgan o'quvchilarga shu qatorning o'zida 2–5 baho qo'yiladi.
// Ko'rinish: oq fon, ingichka chiziqlar; rang faqat tanlangan holat va baho raqamida.
import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { toast } from '@/components/common/toast';
import { Avatar, Empty, panel } from './ui';
import { addDays, attOf, avg, DAY_FULL, dayMonth, fmtAvg, gradesOf, markOf, saveGrade, saveMark, studentsOf, today, weekday, type Mark, type Subj } from '../teacher.logic';

// Davomat holatlari: nomi, tanlangandagi ko'rinish (och fon + rangli yozuv), holat yozuvi rangi
const MARKS: { v: Mark; label: string; on: string; text: string }[] = [
  { v: 'Keldi', label: 'Keldi', on: 'bg-ok-l text-ok-ink', text: 'text-muted' },
  { v: 'Kechikdi', label: 'Kechikdi', on: 'bg-warn-l text-warn-ink', text: 'text-warn-ink' },
  { v: 'Sababli', label: 'Sababli', on: 'bg-info-l text-info', text: 'text-info' },
  { v: 'Kelmadi', label: 'Sababsiz', on: 'bg-bad-l text-bad', text: 'text-bad' },
];
const ui = (m: Mark) => MARKS.find(x => x.v === m)!;
// Baho ranglari (jurnal jadvalida ham shu): och fon, rangli raqam
export const GRADE_TONE: Record<number, string> = { 5: 'bg-ok-l text-ok-ink', 4: 'bg-primary-l text-primary', 3: 'bg-warn-l text-warn-ink', 2: 'bg-bad-l text-bad' };
const GRADE_TEXT: Record<number, string> = { 5: 'text-ok-ink', 4: 'text-primary', 3: 'text-warn-ink', 2: 'text-bad' };

function Arrow({ dir }: { dir: 'l' | 'r' }) {
  return <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === 'l' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} /></svg>;
}

// Ko'rsatkich: raqam va ostida nomi
function Metric({ label, value, tone = 'text-head' }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="min-w-0 px-4 py-1 first:pl-0 max-form:px-0">
      <div className={`text-title leading-tight font-semibold tabular-nums ${tone}`}>{value}</div>
      <div className="mt-0.5 truncate text-label text-muted">{label}</div>
    </div>
  );
}

const navBtn = 'grid size-8 place-items-center rounded-control border border-line bg-card text-control enabled:cursor-pointer enabled:hover:bg-soft disabled:opacity-40';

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
      <div key={st.id} className="grid grid-cols-1 items-center gap-y-2.5 px-4 py-3 last:rounded-b-card hover:bg-row-hover form:grid-cols-[2rem_minmax(0,1fr)] form:gap-x-4 lg:grid-cols-[2rem_minmax(0,1fr)_auto_3.5rem] lg:py-2.5">
        <span className="hidden text-small text-faint tabular-nums form:block">{i + 1}</span>
        <a href={`#/teacher/student/${st.id}`} className="group/st flex min-w-0 items-center gap-3 no-underline">
          <Avatar name={st.fullname} src={st.photo || st.avatar} />
          <span className="min-w-0">
            <span className="block text-body leading-snug text-head group-hover/st:text-primary form:truncate"><span className="mr-1 text-faint form:hidden">{i + 1}.</span>{st.fullname}</span>
            {m !== 'Keldi' && <span className={`block text-label ${u.text}`}>{u.label}</span>}
          </span>
        </a>
        <div className="flex items-center gap-2 form:col-start-2 lg:contents">
          {/* Davomat: bitta yaxlit tanlagich */}
          <div className="grid min-w-0 flex-1 grid-cols-4 overflow-hidden rounded-control border border-line bg-card form:inline-grid form:flex-none lg:justify-self-end">
            {MARKS.map(x => (
              <button
                key={x.v} type="button" aria-pressed={x.v === m} onClick={() => set(st.id, x.v)}
                className={`h-8 cursor-pointer border-0 border-l border-line px-1 text-small whitespace-nowrap transition-colors first:border-l-0 form:w-19 form:px-0 ${x.v === m ? `${x.on} font-semibold` : 'bg-transparent text-muted hover:bg-soft hover:text-head'}`}
              >{x.label}</button>
            ))}
          </div>
          {/* Baho */}
          <div className="relative lg:justify-self-end" onClick={e => e.stopPropagation()}>
            <button
              type="button" disabled={!canGrade || gBusy === st.id} onClick={() => setPick(open ? null : st.id)}
              title={canGrade ? (g ? "Bahoni o'zgartirish" : "Baho qo'yish") : absent ? "Kelmagan o'quvchiga baho qo'yilmaydi" : 'Avval davomatni saqlang'}
              className={`grid size-8 place-items-center rounded-control border text-body font-semibold tabular-nums transition-colors enabled:cursor-pointer disabled:cursor-not-allowed ${g ? `border-line bg-card ${GRADE_TEXT[g]} enabled:hover:bg-soft` : canGrade ? 'border-dashed border-input-line bg-card text-faint hover:border-primary hover:text-primary' : 'border-transparent bg-transparent text-faint'} ${open ? 'border-primary ring-3 ring-primary/15' : ''}`}
            >{g || (canGrade ? '+' : '—')}</button>
            {open && (
              <div className="absolute top-1/2 right-full z-10 mr-2 flex -translate-y-1/2 overflow-hidden rounded-control border border-line bg-card shadow-modal">
                {[2, 3, 4, 5].map(v => (
                  <button key={v} type="button" onClick={() => putGrade(st.id, v)} className={`h-9 w-10 cursor-pointer border-0 border-l border-line text-body font-semibold first:border-l-0 ${g === v ? GRADE_TONE[v] : `bg-card ${GRADE_TEXT[v]} hover:bg-soft`}`}>{v}</button>
                ))}
                {g > 0 && <button type="button" onClick={() => putGrade(st.id, null)} title="Bahoni o'chirish" className="h-9 w-10 cursor-pointer border-0 border-l border-line bg-card text-body text-muted hover:bg-bad-l hover:text-bad">×</button>}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const came = n(m => m === 'Keldi' || m === 'Kechikdi');
  const pct = students.length ? Math.round((came / students.length) * 100) : 0;
  const status = isNew
    ? { dot: 'bg-info', text: "Davomat hali saqlanmagan. Hamma «Keldi» deb belgilangan — kelmagan va kechikkanlarni o'zgartirib, saqlang. Shundan keyin baho qo'yiladi." }
    : changed.length
      ? { dot: 'bg-warn', text: `${changed.length} ta o'zgarish saqlanmagan.` }
      : { dot: 'bg-ok', text: "Davomat saqlangan. Baho qo'yish uchun o'quvchi qatoridagi katakni bosing." };

  return (
    <>
      {/* Sana, ko'rsatkichlar, tugmalar */}
      <div className={`${panel} mb-4`}>
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:gap-6">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go(addDays(date, -1))} className={navBtn} title="Oldingi kun"><Arrow dir="l" /></button>
            <label className="relative min-w-0 flex-1 cursor-pointer px-2 text-center lg:min-w-32 lg:flex-none" title="Sanani tanlash">
              <input type="date" value={date} max={t} onChange={e => go(e.target.value || t)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              <div className="text-body font-semibold text-head">{dayMonth(date)}</div>
              <div className="text-label text-muted">{date === t ? 'Bugun' : DAY_FULL[weekday(date)]}</div>
            </label>
            <button type="button" disabled={date >= t} onClick={() => go(addDays(date, 1))} className={navBtn} title="Keyingi kun"><Arrow dir="r" /></button>
            {date !== t && <button type="button" onClick={() => go(t)} className="ml-1 h-8 cursor-pointer rounded-control border border-line bg-card px-3 text-small text-control hover:bg-soft">Bugun</button>}
          </div>
          <div className="grid flex-1 grid-cols-3 gap-y-3 border-line form:grid-cols-6 form:divide-x form:divide-line lg:border-l lg:pl-6">
            <Metric label="Keldi" value={n(m => m === 'Keldi')} tone="text-ok-ink" />
            <Metric label="Kechikdi" value={n(m => m === 'Kechikdi')} tone="text-warn-ink" />
            <Metric label="Sababli" value={n(m => m === 'Sababli')} tone="text-info" />
            <Metric label="Sababsiz" value={n(m => m === 'Kelmadi')} tone="text-bad" />
            <Metric label="Davomat" value={`${pct}%`} />
            <Metric label="O'rtacha" value={fmtAvg(dayAvg)} />
          </div>
          <div className="grid grid-cols-1 gap-2 form:flex form:items-center lg:ml-auto">
            <Button icon="check" className="justify-center" onClick={allPresent} disabled={!students.length}>Hammasi keldi</Button>
            <Button variant="primary" className="justify-center max-form:hidden" disabled={busy || !students.length || (!changed.length && !isNew)} onClick={submit}>{busy ? 'Saqlanmoqda…' : 'Davomatni saqlash'}</Button>
          </div>
        </div>
        <div className="flex items-start gap-2 border-t border-line px-4 py-2.5 text-small text-muted">
          <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${status.dot}`} /><span>{status.text}</span>
        </div>
      </div>

      {/* O'quvchilar */}
      {!students.length ? <div className={panel}><Empty>Bu guruhda o'quvchi yo'q</Empty></div> : (
        <div className={`${panel} overflow-visible`}>
          <div className="grid grid-cols-[2rem_minmax(0,1fr)_auto_3.5rem] gap-x-4 rounded-t-card border-b border-line bg-soft px-4 py-2.5 text-label font-semibold tracking-wide text-muted uppercase max-lg:hidden">
            <span>№</span><span>O'quvchi</span><span className="text-right">Davomat</span><span className="text-right">Baho</span>
          </div>
          <div className="divide-y divide-row-line">{students.map((st, i) => row(st, i))}</div>
        </div>
      )}

      {/* Telefonda: saqlash tugmasi pastda doim ko'rinib turadi */}
      {!!students.length && (!!changed.length || isNew) && (
        <>
          <div className="h-20 form:hidden" />
          <div className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-card border border-line bg-card p-2.5 pl-4 shadow-modal form:hidden">
            <div className="min-w-0 flex-1 text-small leading-tight">
              <b className="block font-semibold text-head">{isNew ? 'Davomat saqlanmagan' : `${changed.length} ta o'zgarish`}</b>
              <span className="text-muted">{came} keldi · {students.length - came} kelmadi</span>
            </div>
            <Button variant="primary" disabled={busy} onClick={submit}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</Button>
          </div>
        </>
      )}
    </>
  );
}
