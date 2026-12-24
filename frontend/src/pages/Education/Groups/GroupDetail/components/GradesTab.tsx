// «Baholash (fan)» tabi: baho (1-5) faqat davomatda «Keldi» bo'lgan o'tgan kunlarga; qolganlarida qulf belgisi (sababi bilan)
import { useEffect, useRef, type ReactNode } from 'react';
import { archive, save } from '@/services/store';
import { Icon } from '@/components/common/Icon';
import { lessonDates, sum, todayISO, type Enr, type Rec } from '../../../lib/core';
import type { attOps } from '../groupDetail.logic';

const th = 'px-2.5 py-1 text-center text-label font-medium text-hint';
const td = 'px-1.5 py-0 text-center';

// Baho maydoni: eski kabi «change» (Enter yoki maydondan chiqqanda) hodisasida saqlanadi
function GradeInput({ value, onCommit }: { value: string; onCommit: (raw: string, el: HTMLInputElement) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const cb = useRef(onCommit);
  cb.current = onCommit;
  useEffect(() => {
    const el = ref.current!;
    const h = () => cb.current(el.value, el);
    el.addEventListener('change', h);
    return () => el.removeEventListener('change', h);
  }, []);
  useEffect(() => { if (ref.current) ref.current.value = value; }, [value]);
  return <input ref={ref} defaultValue={value} className="w-10.5 p-1 text-center" />;
}

interface Props {
  group: Rec;
  sts: (Enr & { student: Rec })[];
  year: number;
  month: number;
  subjId: number | null;
  ops: ReturnType<typeof attOps>;
  refresh: () => void;
  monthBar: ReactNode;
}

export function GradesTab({ group: g, sts, year, month, subjId, ops, refresh, monthBar }: Props) {
  const dates = lessonDates(g, year, month);
  const commit = async (sid: number, d: string, raw: string, el: HTMLInputElement) => {
    const v = raw === '' ? null : Math.min(5, Math.max(1, Number(raw)));
    const cg = ops.grade(sid, d);
    if (cg) { if (v === null) await archive('grades', cg.id); else await save('grades', { ...cg, grade: v }); }
    else if (v !== null) await save('grades', { groupId: g.id, studentId: sid, subjectId: subjId, date: d, grade: v });
    el.value = String(ops.grade(sid, d)?.grade || '');
    refresh();
  };
  const cell = (sid: number, d: string) => {
    const a = ops.att(sid, d), gv = String(ops.grade(sid, d)?.grade || '');
    if (a?.status === 'Keldi' && d <= todayISO()) return <td key={d} className={td}><GradeInput value={gv} onCommit={(raw, el) => commit(sid, d, raw, el)} /></td>;
    const tip = !a ? 'Davomat qilinmagan — avval davomat qiling' : a.status === 'Kelmadi' ? "Kelmagan — baho qo'yilmaydi" : a.status === 'Keldi' ? 'Kelajakdagi kun' : "Sababli — baho qo'yilmaydi";
    return (
      <td key={d} className={td}>
        <span className="inline-flex h-7 w-10.5 cursor-not-allowed items-center justify-center rounded-badge bg-line text-muted" title={`${tip}${gv ? ` (avvalgi baho: ${gv})` : ''}`}>
          <Icon name="lock" className="size-3.5 shrink-0" />
        </span>
      </td>
    );
  };
  return (
    <>
      {monthBar}
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-x-0 border-spacing-y-1.5 text-body">
          <thead>
            <tr>
              <th className={`${th} text-left!`}>TALABALAR</th>
              {dates.map(d => <th key={d} className={th}>{d.slice(8)}</th>)}
              <th className={th}>O'rtacha</th>
            </tr>
          </thead>
          <tbody>
            {sts.map((e, i) => {
              const gs = dates.map(d => ops.grade(e.studentId, d)?.grade).filter(Boolean);
              const avg = gs.length ? (sum(gs) / gs.length).toFixed(1) : '—';
              return (
                <tr key={e.id}>
                  <td className="min-w-57.5 py-2 pr-3.5 pl-1">{`${i + 1} ${e.student.fullname}`}</td>
                  {dates.map(d => cell(e.studentId, d))}
                  <td className={td}><b>{avg}</b></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-small text-muted">Baho faqat davomatda «Keldi» deb belgilangan o'quvchiga qo'yiladi. Kulf belgisi — kelmagan, sababli yoki davomat qilinmagan kun (sichqonchani ustiga olib boring).</p>
    </>
  );
}
