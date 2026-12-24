// Haftalik jadval: qatorlar — paralar, ustunlar — kunlar (aniq sanalar bilan)
import { by, nameOf } from '@/services/store';
import { holidayOn } from '@/utils/helpers';
import { Badge } from '@/components/common/Badge';
import { SLOTS, WDAYS, colorOf, fdm, lessonsOn, type TRec } from '../model';
import { DROP_OVER, dragProps, dropProps, type Resolve } from '../drag';
import { HOL, ONE, TD_IN, TD_OFF, TT_TABLE, TT_TD, TT_TH, TT_TH_ON, type St } from '../ui';

interface Props {
  st: St; t: string; dates: string[]; inSem: (d: string) => boolean; keyOf: 'groupId' | 'teacherId' | 'roomId'; isAll: boolean;
  resolve: Resolve; draw: () => void; onEdit: (id: number, date: string) => void; onAdd: (di: number, slot: number) => void;
}

export function WeekTable({ st, t, dates, inSem, keyOf, isAll, resolve, draw, onEdit, onAdd }: Props) {
  const cell = (di: number, s: number) => {
    const date = dates[di];
    if (!inSem(date)) return <td key={di} className={`${TD_OFF} h-18.5`} title="Semestrdan tashqari" />;
    const hol = holidayOn(date, keyOf === 'groupId' && !isAll ? st.id : null);
    if (hol) return <td key={di} className={`${TT_TD} h-18.5 border-dashed bg-tt-amber-bg`} title={hol.name}>{s === 1 ? <><div className={HOL}>Dam olish</div><small className="text-muted">{hol.name}</small></> : null}</td>;
    const rs = lessonsOn(date, WDAYS[di], st.sem).filter(x => String(x[keyOf]) === st.id && Number(x.slot) === s);
    const canAdd = st.mode === 'group' && (rs.length === 0 || (rs.length === 1 && rs[0].sub));
    return (
      <td key={di} className={`${TD_IN} h-18.5 ${DROP_OVER}`} {...dropProps({ day: di, slot: s }, resolve, st.sem, draw)}>
        {rs.map(r => <Lesson key={r.id} r={r} date={date} mode={st.mode} onEdit={onEdit} />)}
        {canAdd ? <button type="button" className="min-h-7.5 w-full cursor-pointer rounded-badge border-none bg-transparent text-tt20 text-faint hover:bg-primary-l hover:text-primary print:hidden" title="Dars qo'shish (butun semestrga)" onClick={() => onAdd(di, s)}>+</button> : null}
      </td>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className={TT_TABLE}>
        <thead><tr>
          <th className={`${TT_TH} w-tt-para`}>Para</th>
          {WDAYS.map((d, i) => (
            <th key={d} className={dates[i] === t || dates[i] === st.date ? TT_TH_ON : TT_TH}>
              {d}<br /><small className="text-muted">{fdm(dates[i])}</small>{holidayOn(dates[i]) ? <><br /><span className={HOL}>Dam olish</span></> : null}
            </th>
          ))}
        </tr></thead>
        <tbody>{SLOTS.map(([a, b], i) => (
          <tr key={i}>
            <th className={`${TT_TH} text-left`}><b>{`${i + 1}-para`}</b><br /><small className="text-muted">{`${a}–${b}`}</small></th>
            {WDAYS.map((_, di) => cell(di, i + 1))}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Lesson({ r, date, mode, onEdit }: { r: TRec; date: string; mode: St['mode']; onEdit: (id: number, date: string) => void }) {
  // eski satr bitta matn bo'lagi: «guruh · o'qituvchi · xona»
  const pre = mode !== 'group' ? nameOf('groups', r.groupId) + ' · ' : '';
  const post = mode !== 'room' ? ' · ' + nameOf('rooms', r.roomId ?? undefined) : '';
  const noT = mode !== 'teacher' && !by('teachers', r.teacherId ?? undefined);
  return (
    <div
      className={`mb-0.75 cursor-grab rounded-tt7 px-2 py-1.5 text-field leading-tt-card hover:outline-2 hover:outline-primary hover:outline-solid data-dragging:opacity-35 ${r.date ? ONE : ''}`}
      style={{ background: colorOf(r.courseId) }}
      {...dragProps(String(r.id), date)}
      onClick={() => onEdit(r.id, date)}
    >
      <b className="block text-tt-ink">{r.sub || r.date ? `${nameOf('courses', r.courseId)} ` : nameOf('courses', r.courseId)}{r.sub ? <Badge tone="pri">{r.sub}</Badge> : null}{r.date ? <>{r.sub ? ' ' : null}<Badge tone="warn">shu kun</Badge></> : null}</b>
      <small className="text-tiny text-subtle">
        {noT ? <>{pre || null}<span className="text-bad">O'qituvchi yo'q</span>{post || null}</> : pre + (mode !== 'teacher' ? nameOf('teachers', r.teacherId ?? undefined, 'fullname') : '') + post}
      </small>
    </div>
  );
}
