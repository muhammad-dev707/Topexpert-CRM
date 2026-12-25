// Elektron jurnal — «Jurnal jadvali»: o'quvchilar × dars kunlari (davomat qilingan kunlar), baho 2–5.
// Baho faqat «Keldi» (yoki kechikib kelgan) o'quvchiga qo'yiladi; kelmaganlar «nb». Sana sarlavhasi bosilsa
// o'sha kunning «Davomat va baho» ko'rinishi ochiladi.
import { useEffect, useState } from 'react';
import { toast } from '@/components/common/toast';
import { Empty, panel } from './ui';
import { GRADE_TONE } from './JournalDay';
import { attOf, avg, DAY_SHORT, dayMon, fmtAvg, gradesOf, saveGrade, studentsOf, today, weekday, type Subj } from '../teacher.logic';

const LEGEND: [string, string][] = [['5', GRADE_TONE[5]], ['4', GRADE_TONE[4]], ['3', GRADE_TONE[3]], ['2', GRADE_TONE[2]], ['sb', 'bg-info-l text-info'], ['nb', 'bg-bad-l text-bad'], ['K', 'bg-warn-l text-warn-ink']];

export function JournalGrid({ gid, s, openDay }: { gid: number; s: Subj; openDay: (d: string) => void }) {
  const [pick, setPick] = useState<{ sid: number; d: string } | null>(null);
  const [, bump] = useState(0);
  useEffect(() => {
    const close = () => setPick(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const students = studentsOf(gid, s);
  const att = attOf(gid, s);
  const grades = gradesOf(gid, s);
  const dates = [...new Set(att.map(a => a.date))].sort();
  const attAt = (sid: number, d: string) => att.find(a => a.studentId === sid && a.date === d);
  const gradeAt = (sid: number, d: string) => grades.find(g => g.studentId === sid && g.date === d);
  const avgOf = (sid: number) => avg(grades.filter(g => g.studentId === sid).map(g => Number(g.grade)).filter(Boolean));
  const presentPct = (sid: number) => { const r = att.filter(a => a.studentId === sid); return r.length ? Math.round(r.filter(a => a.status === 'Keldi').length / r.length * 100) : null; };
  const t = today();

  const put = async (sid: number, d: string, v: number | null) => {
    setPick(null);
    try { await saveGrade(gid, s, sid, d, v); bump(x => x + 1); } catch (e) { toast((e as Error).message, 'err'); }
  };

  if (!students.length) return <div className={panel}><Empty>Bu guruhda o'quvchi yo'q</Empty></div>;
  if (!dates.length) return (
    <div className={`${panel} px-6 py-12 text-center`}>
      <div className="text-title font-semibold text-head">Hali davomat qilinmagan</div>
      <p className="mx-auto mt-2 mb-5 max-w-md text-body text-muted">Jurnalda dars kunlari davomat saqlangandan keyin paydo bo'ladi. Baho ham shu kunlarga qo'yiladi.</p>
      <button type="button" onClick={() => openDay(t)} className="cursor-pointer rounded-control border-0 bg-primary px-4 py-2.5 text-body font-semibold text-white hover:bg-primary-d">Bugungi davomatni qilish</button>
    </div>
  );

  const cell = (sid: number, d: string) => {
    const a = attAt(sid, d), g = gradeAt(sid, d);
    const base = `relative border-b border-row-line p-1 text-center ${d === t ? 'bg-primary-l/40' : ''}`;
    if (!a) return <td key={d} className={base}><span className="text-faint">·</span></td>;
    if (a.status !== 'Keldi') return <td key={d} className={base}><span className={`inline-grid h-8 w-9 place-items-center rounded-control text-small font-bold ${a.status === 'Sababli' ? 'bg-info-l text-info' : 'bg-bad-l text-bad'}`} title={a.status === 'Sababli' ? 'Sababli' : 'Sababsiz'}>{a.status === 'Sababli' ? 'sb' : 'nb'}</span></td>;
    const open = pick?.sid === sid && pick.d === d;
    const v = Number(g?.grade) || 0;
    return (
      <td key={d} className={base}>
        <button
          type="button" onClick={e => { e.stopPropagation(); setPick(open ? null : { sid, d }); }}
          className={`relative inline-grid h-8 w-9 cursor-pointer place-items-center rounded-control border-0 text-body font-bold transition-colors ${v ? GRADE_TONE[v] : 'bg-transparent text-faint hover:bg-primary-l hover:text-primary'} ${open ? 'outline-2 outline-offset-1 outline-primary' : ''}`}
          title={a.late ? 'Kechikib kelgan' : "Baho qo'yish"}
        >
          {v || '+'}
          {a.late && <span className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-card bg-warn" />}
        </button>
        {open && (
          <div onClick={e => e.stopPropagation()} className="absolute top-full left-1/2 z-10 mt-1 flex -translate-x-1/2 gap-1 rounded-card bg-card p-2 shadow-modal">
            {[2, 3, 4, 5].map(n => (
              <button key={n} type="button" onClick={() => put(sid, d, n)} className={`size-9 cursor-pointer rounded-control border-0 text-body font-bold ${v === n ? GRADE_TONE[n] : 'bg-soft text-head hover:bg-primary-l hover:text-primary'}`}>{n}</button>
            ))}
            {v > 0 && <button type="button" onClick={() => put(sid, d, null)} title="Bahoni o'chirish" className="size-9 cursor-pointer rounded-control border-0 bg-bad-l text-body text-bad">×</button>}
          </div>
        )}
      </td>
    );
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-muted">
        {LEGEND.map(([l, c]) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span className={`inline-grid h-6 min-w-6 place-items-center rounded-badge px-1 text-label font-bold ${c}`}>{l}</span>
            {l === 'sb' ? 'sababli' : l === 'nb' ? 'sababsiz' : l === 'K' ? 'kechikkan (sariq nuqta)' : l === '5' ? "a'lo" : l === '4' ? 'yaxshi' : l === '3' ? 'qoniqarli' : 'qoniqarsiz'}
          </span>
        ))}
        <span className="ml-auto max-form:hidden">Katakni bosib baho qo'ying · sana ustiga bossangiz o'sha kun ochiladi</span>
      </div>
      <div className={`${panel} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-soft">
              <th className="sticky left-0 z-2 hidden w-10 border-b border-line bg-soft px-2 py-2.5 text-label font-semibold text-muted form:table-cell">№</th>
              <th className="sticky left-0 z-2 w-36 min-w-36 border-r form:left-10 form:w-auto form:min-w-56 border-b border-line bg-soft px-3 py-2.5 text-left text-label font-semibold tracking-wide text-muted uppercase">O'quvchi</th>
              {dates.map(d => (
                <th key={d} className={`min-w-13 border-b border-line px-1 py-1.5 ${d === t ? 'bg-primary-l' : ''}`}>
                  <button type="button" onClick={() => openDay(d)} className={`w-full cursor-pointer rounded-control border-0 bg-transparent px-1 py-1 hover:bg-primary-l ${d === t ? 'text-primary' : 'text-head'}`} title="Shu kunni ochish">
                    <span className="block text-small font-bold whitespace-nowrap">{dayMon(d)}</span>
                    <span className="block text-micro font-medium text-muted">{DAY_SHORT[weekday(d)]}</span>
                  </button>
                </th>
              ))}
              <th className="min-w-20 border-b border-l border-line px-2 py-2.5 text-label font-semibold tracking-wide text-muted uppercase">O'rtacha</th>
              <th className="min-w-20 border-b border-line px-2 py-2.5 text-label font-semibold tracking-wide text-muted uppercase">Davomat</th>
            </tr>
          </thead>
          <tbody>
            {students.map((st, i) => {
              const a = avgOf(st.id), p = presentPct(st.id);
              return (
                <tr key={st.id} className="group hover:bg-row-hover">
                  <td className="sticky left-0 z-1 hidden border-b border-row-line bg-card px-2 text-center text-small text-muted tabular-nums group-hover:bg-row-hover form:table-cell">{i + 1}</td>
                  <td className="sticky left-0 z-1 w-36 min-w-36 max-w-36 border-r border-b border-row-line bg-card px-2.5 py-2 text-small leading-snug group-hover:bg-row-hover form:left-10 form:w-auto form:max-w-none form:px-3 form:text-body">
                    <a href={`#/teacher/student/${st.id}`} className="line-clamp-2 font-medium text-head no-underline hover:text-primary form:line-clamp-none">{st.fullname}</a>
                  </td>
                  {dates.map(d => cell(st.id, d))}
                  <td className="border-b border-l border-row-line px-2 text-center">
                    <span className={`inline-block min-w-11 rounded-badge px-2 py-1 text-small font-bold ${a == null ? 'text-faint' : a >= 4.5 ? 'bg-ok-l text-ok-ink' : a >= 3.5 ? 'bg-primary-l text-primary' : a >= 3 ? 'bg-warn-l text-warn-ink' : 'bg-bad-l text-bad'}`}>{fmtAvg(a)}</span>
                  </td>
                  <td className={`border-b border-row-line px-2 text-center text-small font-semibold ${p != null && p < 70 ? 'text-bad' : 'text-head'}`}>{p == null ? '—' : `${p}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
