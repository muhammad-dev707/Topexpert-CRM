// O'qituvchi kabineti — Davomat: guruh (va fan) tanlanadi, hamma avvaldan «Keldi», faqat kelmagan va kechikkanlar
// o'zgartiriladi, «Davomatni saqlash» bilan bir yo'la yoziladi. Server faqat bugungi kunni 08:30–18:00 da qabul qiladi.
// Davomat saqlangach, kelgan (va kechikkan) o'quvchilarga shu yerning o'zida 2–5 baho qo'yiladi.
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { toast } from '@/components/common/toast';
import { Empty, Head, panel, Pills } from './components/ui';
import { attOf, dayMonth, gradesOf, groupCode, markOf, myGroups, mySubjects, saveGrade, saveMark, studentsOf, today, type Mark } from './teacher.logic';

const BTN: [Mark | 'Yoq', string, string][] = [
  ['Keldi', 'Keldi', 'bg-ok text-white'],
  ['Kechikdi', 'Kechikdi', 'bg-warn text-white'],
  ['Yoq', "Yo'q", 'bg-bad text-white'],
];
const ROW: Record<Mark, string> = { Keldi: '', Kechikdi: 'bg-warn-l', Sababli: 'bg-bad-l', Kelmadi: 'bg-bad-l' };

export function TeacherAttendance({ params }: { params?: Record<string, string> }) {
  const groups = myGroups();
  const [gid, setGid] = useState<number>(Number(params?.gid) || groups[0]?.id || 0);
  const subs = gid ? mySubjects(gid) : [];
  const [skey, setSkey] = useState(subs[0]?.key || '');
  const s = subs.find(x => x.key === skey) || subs[0];
  const [date, setDate] = useState(today());
  const [, bump] = useState(0);
  const students = gid && s ? studentsOf(gid, s) : [];
  const saved = new Map(gid && s ? attOf(gid, s).filter(a => a.date === date).map(a => [a.studentId, markOf(a)]) : []);
  const [draft, setDraft] = useState<Record<string, Mark>>({});
  const [busy, setBusy] = useState(false);
  const [gBusy, setGBusy] = useState<number | null>(null);
  const gradeOf = (sid: number) => Number(gid && s ? gradesOf(gid, s).find(g => g.studentId === sid && g.date === date)?.grade : 0) || 0;
  const k = (sid: number) => `${gid}:${s?.key}:${date}:${sid}`;
  const markFor = (sid: number): Mark => draft[k(sid)] || (saved.get(sid) as Mark) || 'Keldi';
  const set = (sid: number, m: Mark) => setDraft(d => ({ ...d, [k(sid)]: m }));
  const isNew = students.some(st => !saved.has(st.id));
  const changed = students.filter(st => !saved.has(st.id) || saved.get(st.id) !== markFor(st.id));
  const n = (f: (m: Mark) => boolean) => students.filter(st => f(markFor(st.id))).length;

  if (!groups.length) return <><Head title="Davomat" /><div className={panel}><Empty>Sizga hali guruh biriktirilmagan.</Empty></div></>;

  const submit = async () => {
    if (!s) return;
    setBusy(true);
    try {
      for (const st of changed) await saveMark(gid, s, st.id, date, markFor(st.id));
      setDraft({}); bump(x => x + 1);
      toast(`Davomat saqlandi: ${students.length} o'quvchi`, 'ok');
    } catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };

  // Baho: qayta bosilsa olib tashlanadi
  const putGrade = async (sid: number, v: number) => {
    if (!s) return;
    setGBusy(sid);
    try { await saveGrade(gid, s, sid, date, gradeOf(sid) === v ? null : v); bump(x => x + 1); } catch (e) { toast((e as Error).message, 'err'); }
    setGBusy(null);
  };
  const gradable = (sid: number) => {
    const sv = saved.get(sid);
    return (sv === 'Keldi' || sv === 'Kechikdi') && markFor(sid) === sv;
  };

  const row = (st: Record<string, any>, i: number) => {
    const m = markFor(st.id);
    const absent = m === 'Sababli' || m === 'Kelmadi';
    return (
      <div key={st.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-row-line px-3 py-2 last:border-0 ${ROW[m]}`}>
        <span className="w-6 text-small text-muted">{i + 1}</span>
        <a href={`#/teacher/student/${st.id}`} className="min-w-0 flex-1 truncate text-body text-head no-underline max-form:basis-[calc(100%-3rem)] max-form:whitespace-normal">{st.fullname}</a>
        {absent && (
          <button type="button" onClick={() => set(st.id, m === 'Sababli' ? 'Kelmadi' : 'Sababli')} title="Sababli / sababsiz" className="cursor-pointer border-0 bg-transparent text-small font-semibold text-bad underline decoration-dotted">
            {m === 'Sababli' ? 'Sababli' : 'Sababsiz'}
          </button>
        )}
        <div className="inline-flex rounded-control bg-chip p-0.5 max-form:ml-9">
          {BTN.map(([v, label, on]) => {
            const active = v === 'Yoq' ? absent : v === m;
            return (
              <button
                key={v} type="button" onClick={() => set(st.id, v === 'Yoq' ? (m === 'Sababli' ? 'Sababli' : 'Kelmadi') : v)}
                className={`cursor-pointer rounded-badge border-0 px-2.5 py-1 text-small ${active ? `${on} font-semibold` : 'bg-transparent text-subtle hover:text-head'}`}
              >{label}</button>
            );
          })}
        </div>
        {gradable(st.id) && (
          <div className="flex basis-full items-center gap-1.5 pl-9" title="Baho">
            <span className="mr-1 text-small text-muted">Baho:</span>
            {[2, 3, 4, 5].map(v => {
              const on = gradeOf(st.id) === v;
              return (
                <button
                  key={v} type="button" disabled={gBusy === st.id} onClick={() => putGrade(st.id, v)}
                  className={`size-7.5 cursor-pointer rounded-control border-0 text-small font-semibold disabled:opacity-60 ${on ? (v < 3 ? 'bg-bad text-white' : 'bg-primary text-white') : 'bg-soft text-head hover:bg-primary-l'}`}
                >{v}</button>
              );
            })}
          </div>
        )}
      </div>
    );
  };
  const half = Math.ceil(students.length / 2);

  return (
    <>
      <Head title={`Davomat, ${groupCode(gid)}`} sub={`${dayMonth(date)}${s && s.courseId != null ? `, ${s.label}` : ''}`}>
        <input type="date" value={date} max={today()} onChange={e => { setDate(e.target.value || today()); setDraft({}); }} className="rounded-control border border-input-line bg-card px-2.5 py-1.75 text-body" />
        <Button variant="primary" icon="check" disabled={busy || !students.length || (!changed.length && !isNew)} onClick={submit}>{busy ? 'Saqlanmoqda…' : 'Davomatni saqlash'}</Button>
      </Head>
      <div className="mb-3 flex flex-wrap gap-2">
        {groups.length > 1 && <Pills items={groups.map(g => ({ v: g.id as number, label: groupCode(g.id) }))} value={gid} onChange={v => { setGid(v); setSkey(mySubjects(v)[0]?.key || ''); setDraft({}); }} />}
        {subs.length > 1 && <Pills items={subs.map(x => ({ v: x.key, label: x.label }))} value={s?.key || ''} onChange={v => { setSkey(v); setDraft({}); }} />}
      </div>
      <div className={`${panel} mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3`}>
        <span><b className="text-stat text-ok">{n(m => m === 'Keldi')}</b> <small className="text-muted">keldi</small></span>
        <span><b className="text-stat text-warn">{n(m => m === 'Kechikdi')}</b> <small className="text-muted">kechikdi</small></span>
        <span><b className="text-stat text-bad">{n(m => m === 'Sababli' || m === 'Kelmadi')}</b> <small className="text-muted">kelmadi</small></span>
        <small className="ml-auto text-muted">{isNew ? "Hamma avvaldan «Keldi» deb belgilangan. Faqat kelmagan va kechikkanlarni o'zgartiring." : changed.length ? `${changed.length} ta o'zgarish saqlanmagan` : "Davomat saqlangan. Endi kelganlarga baho qo'yishingiz mumkin"}</small>
      </div>
      {!students.length ? <div className={panel}><Empty>Bu guruhda o'quvchi yo'q</Empty></div> : (
        <div className="grid grid-cols-2 gap-4 max-lg:grid-cols-1">
          <div className={`${panel} overflow-hidden`}>{students.slice(0, half).map((st, i) => row(st, i))}</div>
          {students.length > half && <div className={`${panel} overflow-hidden`}>{students.slice(half).map((st, i) => row(st, i + half))}</div>}
        </div>
      )}
    </>
  );
}
