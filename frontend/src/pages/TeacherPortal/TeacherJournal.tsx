// O'qituvchi kabineti — Elektron jurnal: o'quvchilar × dars kunlari (davomat qilingan kunlar), baho 2–5.
// Baho faqat «Keldi» (yoki kechikib kelgan) o'quvchiga qo'yiladi; kelmaganlar «nb».
import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { toast } from '@/components/common/toast';
import { Empty, Head, panel, Pills } from './components/ui';
import { attOf, avg, dayMon, downloadCsv, fmtAvg, gradesOf, groupCode, myGroups, mySubjects, saveGrade, studentsOf, today } from './teacher.logic';

export function TeacherJournal({ params }: { params?: Record<string, string> }) {
  const groups = myGroups();
  const [gid, setGid] = useState<number>(Number(params?.gid) || groups[0]?.id || 0);
  const subs = gid ? mySubjects(gid) : [];
  const [skey, setSkey] = useState(subs[0]?.key || '');
  const s = subs.find(x => x.key === skey) || subs[0];
  const [pick, setPick] = useState<{ sid: number; d: string } | null>(null);
  const [, bump] = useState(0);
  useEffect(() => {
    const close = () => setPick(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  if (!groups.length) return <><Head title="Elektron jurnal" /><div className={panel}><Empty>Sizga hali guruh biriktirilmagan.</Empty></div></>;
  const students = s ? studentsOf(gid, s) : [];
  const att = s ? attOf(gid, s) : [];
  const grades = s ? gradesOf(gid, s) : [];
  const dates = [...new Set(att.map(a => a.date))].sort();
  const attAt = (sid: number, d: string) => att.find(a => a.studentId === sid && a.date === d);
  const gradeAt = (sid: number, d: string) => grades.find(g => g.studentId === sid && g.date === d);
  const avgOf = (sid: number) => avg(grades.filter(g => g.studentId === sid).map(g => Number(g.grade)).filter(Boolean));
  const t = today();

  const put = async (sid: number, d: string, v: number | null) => {
    setPick(null);
    try { await saveGrade(gid, s!, sid, d, v); bump(x => x + 1); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const exportCsv = () => downloadCsv(`jurnal-${groupCode(gid)}.csv`, [
    ['№', "O'quvchi", ...dates.map(dayMon), "O'rtacha"],
    ...students.map((st, i) => [String(i + 1), st.fullname, ...dates.map(d => { const a = attAt(st.id, d); return a && a.status !== 'Keldi' ? 'nb' : String(gradeAt(st.id, d)?.grade || ''); }), fmtAvg(avgOf(st.id))]),
  ]);

  const cell = (sid: number, d: string) => {
    const a = attAt(sid, d), g = gradeAt(sid, d);
    const today_ = d === t;
    const base = `relative border-b border-row-line p-0 text-center ${today_ ? 'bg-primary-l/50' : ''}`;
    if (!a) return <td key={d} className={base}><span className="block py-2 text-faint">·</span></td>;
    if (a.status !== 'Keldi') return <td key={d} className={base}><span className="block py-2 text-small font-semibold text-bad" title={a.status === 'Sababli' ? 'Sababli' : 'Sababsiz'}>nb</span></td>;
    const open = pick?.sid === sid && pick.d === d;
    const v = Number(g?.grade) || 0;
    return (
      <td key={d} className={base}>
        <button
          type="button" onClick={e => { e.stopPropagation(); setPick(open ? null : { sid, d }); }}
          className={`block h-9 w-full cursor-pointer border-0 bg-transparent text-body font-semibold hover:bg-primary-l ${open ? 'outline-2 outline-primary' : ''} ${v && v < 3 ? 'text-bad' : 'text-head'}`}
          title={a.late ? 'Kechikib kelgan' : undefined}
        >{v || ''}</button>
        {open && (
          <div onClick={e => e.stopPropagation()} className="absolute top-full left-1/2 z-10 mt-1 flex -translate-x-1/2 gap-1 rounded-control bg-card p-2 shadow-modal">
            {[2, 3, 4, 5].map(n => (
              <button key={n} type="button" onClick={() => put(sid, d, n)} className={`size-9 cursor-pointer rounded-control border-0 text-body font-semibold ${v === n ? 'bg-primary text-white' : 'bg-soft text-head hover:bg-primary-l'}`}>{n}</button>
            ))}
            {v > 0 && <button type="button" onClick={() => put(sid, d, null)} title="Bahoni o'chirish" className="size-9 cursor-pointer rounded-control border-0 bg-bad-l text-body text-bad">×</button>}
          </div>
        )}
      </td>
    );
  };

  return (
    <>
      <Head title={`Elektron jurnal, ${groupCode(gid)}`} sub={`${s && s.courseId != null ? `${s.label}, ` : ''}${students.length} o'quvchi`}>
        <Button icon="download" onClick={exportCsv} disabled={!students.length}>Excelga yuklash</Button>
      </Head>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {groups.length > 1 && <Pills items={groups.map(g => ({ v: g.id as number, label: groupCode(g.id) }))} value={gid} onChange={v => { setGid(v); setSkey(mySubjects(v)[0]?.key || ''); }} />}
        {subs.length > 1 && <Pills items={subs.map(x => ({ v: x.key, label: x.label }))} value={s?.key || ''} onChange={setSkey} />}
        <small className="ml-auto text-muted">nb: darsda bo'lmagan · bahoni qo'yish uchun katakni bosing · o'zgarish darhol saqlanadi</small>
      </div>
      {!students.length ? <div className={panel}><Empty>Bu guruhda o'quvchi yo'q</Empty></div> : !dates.length ? (
        <div className={panel}><Empty>Hali davomat qilinmagan. Baho qo'yish uchun avval «Davomat» bo'limida davomat qiling.</Empty></div>
      ) : (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 z-1 w-8 border-b border-line bg-card px-2 py-2.5 text-label font-medium text-muted">№</th>
                <th className="sticky left-8 z-1 min-w-48 border-b border-line bg-card px-2 py-2.5 text-left text-label font-medium text-muted">O'quvchi</th>
                {dates.map(d => <th key={d} className={`min-w-14 border-b border-line px-1 py-2.5 text-label font-semibold ${d === t ? 'bg-primary-l text-primary' : 'text-head'}`}>{dayMon(d)}</th>)}
                <th className="min-w-16 border-b border-line px-2 py-2.5 text-label font-medium text-muted">O'rtacha</th>
              </tr>
            </thead>
            <tbody>
              {students.map((st, i) => {
                const a = avgOf(st.id);
                return (
                  <tr key={st.id}>
                    <td className="sticky left-0 z-1 border-b border-row-line bg-card px-2 text-center text-small text-muted">{i + 1}</td>
                    <td className="sticky left-8 z-1 border-b border-row-line bg-card px-2 py-1.5 text-body"><a href={`#/teacher/student/${st.id}`} className="text-head no-underline hover:text-primary">{st.fullname}</a></td>
                    {dates.map(d => cell(st.id, d))}
                    <td className={`border-b border-row-line px-2 text-center text-body font-bold ${a != null && a < 3 ? 'text-bad' : 'text-head'}`}>{fmtAvg(a)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
