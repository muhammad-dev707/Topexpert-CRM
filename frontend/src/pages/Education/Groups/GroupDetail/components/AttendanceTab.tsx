// «Davomat (fan)» tabi: oy bo'yicha jadval — katakni bosib ✓ / S / ✕, sanani bosib butun guruhni belgilash yoki dam olish
import type { MouseEvent, ReactNode } from 'react';
import { archive, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Button } from '@/components/common/Button';
import { confirmDialog } from '@/components/common/Modal';
import { Empty } from '../../../components/Empty';
import { MONTHS, attState, fdate, holidayOn, lessonDates, type Enr, type Rec } from '../../../lib/core';
import { holidayModal } from '../../../lib/actions';
import type { attOps } from '../groupDetail.logic';
import { ATT_LBL, attPop } from './AttPopup';
import { AttTimerBar } from './AttTimerBar';

const th = 'px-2.5 py-1 text-center text-label font-medium text-hint';
const dayBtn = 'cursor-pointer rounded-badge border-0 bg-transparent px-1.5 py-0.5 font-[inherit] text-inherit hover:bg-lvl-bg hover:text-primary';
const cell = 'm-auto grid h-6 w-9.5 place-items-center rounded-att border-[1.5px] text-small';
const CELL: Record<string, string> = {
  '': 'cursor-pointer border-att-cell bg-white text-white',
  y: 'cursor-pointer border-att-cell bg-att-y text-white',
  n: 'cursor-pointer border-att-n bg-att-n text-white',
  s: 'cursor-pointer border-att-s bg-att-s text-white',
};
const MARK: Record<string, string> = { y: '✓', n: '✕', s: 'S', '': '' };
const dayLabel = (d: string) => `${d.slice(8)} ${MONTHS[Number(d.slice(5, 7)) - 1].toLowerCase()}`;

interface Props {
  group: Rec;
  sts: (Enr & { student: Rec })[];
  year: number;
  month: number;
  ops: ReturnType<typeof attOps>;
  refresh: () => void;
  monthBar: ReactNode;
}

export function AttendanceTab({ group: g, sts: asts, year, month, ops, refresh, monthBar }: Props) {
  const attDates = lessonDates(g, year, month, true);
  const holOf = (d: string) => holidayOn(d, g.id);
  const canHol = !store.user?.isTeacher;
  const edS: Record<string, boolean> = {};
  const edOk = (d: string) => (edS[d] ??= attState(d, g.id).ok); // davomat vaqti qulfi (o'qituvchilar uchun)

  const pickCell = (e: MouseEvent<HTMLDivElement>, sid: number, d: string) => {
    e.stopPropagation();
    attPop(e.currentTarget, ops.att(sid, d)?.status || '', async v => { await ops.setAtt(sid, d, v); refresh(); });
  };
  const pickDay = (e: MouseEvent<HTMLButtonElement>, d: string) => {
    e.stopPropagation();
    attPop(e.currentTarget, '', async v => {
      if (v === '__hol') return holidayModal(refresh, { groupId: g.id, date: d });
      await Promise.all(asts.map(x => ops.setAtt(x.studentId, d, v)));
      toast(v ? `${fdate(d)}: ${asts.length} ta o'quvchi — ${ATT_LBL[v].toLowerCase()}` : `${fdate(d)}: davomat tozalandi`, 'ok');
      refresh();
    }, true, canHol);
  };
  const cancelHol = (e: MouseEvent, d: string) => {
    e.stopPropagation();
    const h = holOf(d); if (!h) return;
    confirmDialog(`«${h.name}» dam olishi bekor qilinadi${h.to && h.to !== h.date ? ` (${fdate(h.date)} — ${fdate(h.to)} — butun oraliq)` : ''}${h.groupId ? '' : ' — bu barcha guruhlar uchun umumiy dam olish'}`, async () => {
      await archive('holidays', h.id); toast('Dam olish bekor qilindi', 'ok'); refresh();
    });
  };
  const holTag = <div className="mt-0.5 inline-block rounded-full bg-warn-l px-1 py-px text-hol font-semibold text-warn-ink">Dam olish</div>;

  return (
    <>
      <AttTimerBar group={g} refresh={refresh} />
      {canHol && <div className="mb-1.5 flex justify-end"><Button size="sm" icon="calDays" onClick={() => holidayModal(refresh, { groupId: g.id })}>Dam olish kunlari</Button></div>}
      {monthBar}
      {attDates.length ? (
        <>
          <div className="overflow-x-auto">
            <table className="border-separate border-spacing-x-0 border-spacing-y-1.5 text-body">
              <thead>
                <tr>
                  <th className={`${th} text-left!`}>TALABALAR</th>
                  {attDates.map(d => {
                    const h = holOf(d);
                    if (h) return (
                      <th key={d} className={th} title={h.name}>
                        {canHol ? <button type="button" className={dayBtn} title="Dam olishni bekor qilish" onClick={e => cancelHol(e, d)}>{dayLabel(d)}{holTag}</button> : <>{dayLabel(d)}{holTag}</>}
                      </th>
                    );
                    return <th key={d} className={th}>{edOk(d) ? <button type="button" className={dayBtn} title="Shu kun barcha o'quvchilarni belgilash" onClick={e => pickDay(e, d)}>{dayLabel(d)}</button> : dayLabel(d)}</th>;
                  })}
                </tr>
              </thead>
              <tbody>
                {asts.map((e, i) => (
                  <tr key={e.id}>
                    <td className="min-w-57.5 py-2 pr-3.5 pl-1">{`${i + 1} ${e.student.fullname}`}</td>
                    {attDates.map(d => {
                      const h = holOf(d);
                      if (h) return <td key={d} className="px-1.5 py-0 text-center"><div className={`${cell} cursor-not-allowed border-att-hol bg-soft-2 text-faint`} title={`Dam olish: ${h.name}`}>—</div></td>;
                      const a = ops.att(e.studentId, d);
                      const k = a ? (a.status === 'Keldi' ? 'y' : a.status === 'Kelmadi' ? 'n' : 's') : '';
                      const fut = !edOk(d);
                      return (
                        <td key={d} className="px-1.5 py-0 text-center">
                          <div className={`${cell} ${CELL[k]} ${fut ? 'cursor-default! opacity-35' : ''}`} onClick={ev => { if (fut) { ev.stopPropagation(); return; } pickCell(ev, e.studentId, d); }}>{MARK[k]}</div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-small text-muted">Katakni bosing — ✓ keldi, S sababli, ✕ kelmadi yoki tozalash. Sanani bosing — shu kun barcha o'quvchilarni birdaniga belgilash yoki kunni dam olish qilish.</p>
        </>
      ) : <Empty>Bu oyda dars kunlari yo'q</Empty>}
    </>
  );
}
