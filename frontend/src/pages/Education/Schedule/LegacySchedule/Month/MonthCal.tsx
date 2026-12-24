// Oylik kalendar: har kunda shu kungi darslar (para tartibida)
import { addDays, todayISO } from '@/utils/formatters';
import { holidayOn } from '@/utils/helpers';
import { nameOf } from '@/services/store';
import { WDAYS, colorOf, lessonsOn, monthName, mondayOf, slotLabel, type Mode } from '../model';
import { HOL, ONE, TT_TABLE, TT_TD_BASE, TT_TH } from '../ui';

interface Props { ym: string; sem: { from: string; to: string }; semNo: number; keyOf: 'groupId' | 'teacherId' | 'roomId'; id: string; mode: Mode; onEdit: (id: number, date: string) => void }

const CELL = `${TT_TD_BASE} h-24 min-w-30`;
// chegara: bugun — 2px ko'k, aks holda 1px (semestrda — uzuq chiziq)
const edge = (today: boolean, style: string) => today ? 'border-2 border-solid border-primary' : `border border-tt-border ${style}`;
const DAY = 'mb-0.5 text-tiny font-bold text-hint';

export function MonthCal({ ym, sem, semNo, keyOf, id, mode, onEdit }: Props) {
  const first = ym + '-01'; const t = todayISO();
  const start = mondayOf(first);
  const weeks: string[] = [];
  for (let w = start; w.slice(0, 7) <= ym; w = addDays(w, 7)) weeks.push(w);
  const dayCell = (date: string) => {
    if (date.slice(0, 7) !== ym) return <td key={date} className={`${CELL} border-0 bg-transparent`} />;
    const inSem = date >= sem.from && date <= sem.to;
    const day = WDAYS[(new Date(date + 'T00:00:00').getDay() + 6) % 7];
    const rs = inSem ? lessonsOn(date, day, semNo).filter(x => String(x[keyOf]) === id).sort((a, b) => a.slot - b.slot || String(a.sub || '').localeCompare(String(b.sub || ''))) : [];
    const hol = holidayOn(date);
    const today = date === t;
    if (hol) return <td key={date} className={`${CELL} bg-tt-amber-bg ${edge(today, 'border-dashed')}`}><div className={DAY}>{Number(date.slice(8))}</div><div className={HOL}>Dam olish</div><small className="text-muted">{hol.name}</small></td>;
    return (
      <td key={date} className={`${CELL} ${inSem ? 'bg-tt-gut' : 'bg-tt-stripe'} ${edge(today, inSem ? 'border-dashed' : 'border-solid')}`}>
        <div className={DAY}>{Number(date.slice(8))}</div>
        {rs.map(r => (
          <div
            key={r.id}
            className={`mb-0.5 max-w-tt-sel cursor-pointer truncate rounded-tag px-1.25 py-0.5 text-tiny leading-tt-card hover:brightness-95 ${r.date ? ONE : ''}`}
            style={{ background: colorOf(r.courseId) }}
            title={`${slotLabel(r.slot)} · ${nameOf('courses', r.courseId)}${mode !== 'teacher' ? ' · ' + nameOf('teachers', r.teacherId ?? undefined, 'fullname') : ''}${mode !== 'room' ? ' · ' + nameOf('rooms', r.roomId ?? undefined) : ''}${mode !== 'group' ? ' · ' + nameOf('groups', r.groupId) : ''}`}
            onClick={() => onEdit(r.id, date)}
          >
            <b>{`${r.slot}.`}</b>{` ${nameOf('courses', r.courseId)}${r.sub ? ` (${r.sub})` : ''}${mode !== 'group' ? ' ' : ''}`}{mode !== 'group' ? <small>{nameOf('groups', r.groupId)}</small> : null}
          </div>
        ))}
      </td>
    );
  };
  return (
    <>
      <h4 className="mx-0 mt-3.5 mb-2">{monthName(ym)}</h4>
      <div className="overflow-x-auto">
        <table className={TT_TABLE}>
          <thead><tr>{WDAYS.map(d => <th key={d} className={TT_TH}>{d}</th>)}</tr></thead>
          <tbody>{weeks.map(w => <tr key={w}>{WDAYS.map((_, i) => dayCell(addDays(w, i)))}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
