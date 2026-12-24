// Davomat va baholash tablari tepasidagi fan tanlovi (A/B guruhi bilan) va yil / oy tanlovi
import { nameOf } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { Select } from '@/components/common/form/controls';
import { MONTHS } from '../../../lib/core';
import type { SubjOpt } from '../groupDetail.logic';

interface HeadProps { opts: SubjOpt[]; cur: SubjOpt; count: number; onChange: (v: string) => void }

export function SubjectHead({ opts, cur, count, onChange }: HeadProps) {
  const L = cur.L;
  return (
    <div className="mb-2.5 flex flex-wrap items-center gap-2.5 rounded-stat border border-line p-2.5">
      <Select value={cur.v} onChange={e => onChange(e.target.value)} options={opts.map(o => ({ value: o.v, label: `${nameOf('courses', o.x.courseId)}${o.L ? ' — ' + o.L + ' guruh' : ''}` }))} />
      <b>{L ? `${nameOf('courses', cur.x.courseId)} ` : nameOf('courses', cur.x.courseId)}{L && <Badge tone="pri">{`${L} guruh`}</Badge>}</b>
      <span className="text-muted">{`O'qituvchi: ${nameOf('teachers', L === 'B' ? cur.x.teacherIdB : cur.x.teacherId, 'fullname')} · ${count} ta o'quvchi`}</span>
    </div>
  );
}

const seg = 'rounded-control border px-3 py-1.25';

export function MonthBar({ year, month, onYear, onMonth }: { year: number; month: number; onYear: (y: number) => void; onMonth: (m: number) => void }) {
  return (
    <div className="mb-3.5 flex items-center gap-2">
      <Select value={year} onChange={e => onYear(Number(e.target.value))} options={[year - 1, year, year + 1].map(y => ({ value: y, label: String(y) }))} />
      <div className="inline-flex flex-wrap gap-1.5">
        {MONTHS.map((m, i) => (
          <button key={m} type="button" className={`${seg} ${i === month ? 'border-primary bg-primary text-white' : 'border-seg-line bg-seg-bg text-primary'}`} onClick={() => onMonth(i)}>{m}</button>
        ))}
      </div>
    </div>
  );
}
