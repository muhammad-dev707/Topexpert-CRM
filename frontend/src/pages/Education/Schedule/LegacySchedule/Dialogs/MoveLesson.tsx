// Ko'chirishni tasdiqlash: "Rostdan ham ko'chirmoqchimisiz?" — faqat shu kunga / semestr oxirigacha
import { addDays } from '@/utils/formatters';
import { api } from '@/services/api';
import { load, nameOf } from '@/services/store';
import { toast } from '@/components/common/toast';
import { buttonClass } from '@/components/common/Button';
import { Modal, openDialog } from '@/components/common/Modal';
import { SLOTS, clashBase, clashMsg, clashOnDate, fd, lessonsOn, sameCellBusy, sems, strip, type TRec } from '../model';

export interface MoveTo { date: string; day: string; slot: number; roomId?: number }

export const BTNS = 'mt-4 flex flex-wrap gap-2';
export const actBtn = (v: 'default' | 'primary' | 'ok' | 'danger' = 'default') => buttonClass(v, 'md', 'print:hidden');

export function moveLesson(items: TRec[], fromDate: string, to: MoveTo, sem: number, after: () => void) {
  const r0 = items[0];
  const roomChange = to.roomId != null && Number(to.roomId) !== Number(r0.roomId);
  if (Number(r0.slot) === to.slot && r0.day === to.day && fromDate === to.date && !roomChange) return;
  const patch = { day: to.day, slot: to.slot, ...(roomChange ? { roomId: to.roomId } : {}) };
  const ignore = items.flatMap(x => [x.id, x.baseId].filter(Boolean));
  const allOne = items.every(x => x.date);
  const gnames = [...new Set(items.map(x => nameOf('groups', x.groupId)))].join(', ');
  const where = (day: string, date: string, slot: number, roomId: unknown) => `${day}, ${fd(date)} · ${slot}-para (${SLOTS[slot - 1][0]}–${SLOTS[slot - 1][1]}) · ${nameOf('rooms', roomId as number)}`;
  const groupBusyOn = (x: TRec) => lessonsOn(to.date, to.day, sem).find(y => !ignore.includes(y.id) && y.groupId === x.groupId && Number(y.slot) === to.slot && (!x.sub || !y.sub || y.sub === x.sub));

  // avval hammasini tekshiramiz, keyin yozamiz
  const one = async () => {
    for (const x of items) {
      const d = { ...x, ...patch, sem } as TRec;
      if (groupBusyOn(x)) throw new Error(`${nameOf('groups', x.groupId)}: bu vaqtda boshqa dars bor`);
      const c = clashOnDate(d, to.date, ignore); if (c) throw new Error(clashMsg(c, d));
    }
    for (const x of items) {
      if (x.date) await api(`/api/timetable/${x.id}`, 'PUT', { ...x, ...patch, date: to.date });
      else if (to.date === fromDate) await api('/api/timetable', 'POST', { ...strip(x), ...patch, sem, date: to.date, baseId: x.id, from: null, to: null });
      else {
        await api('/api/timetable', 'POST', { sem, groupId: x.groupId, day: x.day, slot: x.slot, courseId: x.courseId, teacherId: x.teacherId, roomId: x.roomId, sub: x.sub, date: fromDate, baseId: x.id, cancel: true });
        await api('/api/timetable', 'POST', { ...strip(x), ...patch, sem, date: to.date, from: null, to: null });
      }
    }
    toast(`Dars faqat ${fd(to.date)} kuni ko'chirildi`, 'ok');
  };
  const rest = async () => {
    const semStart = sems()[sem - 1].from;
    for (const x of items) {
      const d = { ...x, ...patch } as TRec;
      if (sameCellBusy({ ...d, from: fromDate }, ignore)) throw new Error(`${nameOf('groups', x.groupId)}: bu vaqtda boshqa dars bor`);
      const c = clashBase(d, fromDate, x.to, ignore); if (c) throw new Error(clashMsg(c, d));
    }
    for (const x of items) {
      const d = { ...x, ...patch } as TRec;
      if (fromDate <= (x.from || semStart)) await api(`/api/timetable/${x.id}`, 'PUT', d);
      else { await api(`/api/timetable/${x.id}`, 'PUT', { ...x, to: addDays(fromDate, -1) }); await api('/api/timetable', 'POST', { ...strip(d), from: fromDate, to: x.to || null }); }
    }
    toast(`Dars ${fd(fromDate)} dan semestr oxirigacha ko'chirildi`, 'ok');
  };

  openDialog(close => {
    const act = (fn: () => Promise<void>) => async () => {
      try { await fn(); } catch (e) { return toast((e as Error).message, 'err'); }
      await load(); close(); after();
    };
    return (
      <Modal title="Darsni ko'chirish" footer={false} onClose={close}>
        <p className="mt-0 text-tt15"><b>Rostdan ham darsni ko'chirmoqchimisiz?</b></p>
        <div className="rounded-stat border border-tt-border bg-soft px-3.5 py-3 text-tab">
          <div><b>{gnames}</b>{` — ${nameOf('courses', r0.courseId)}${r0.sub ? ` (${r0.sub})` : ''}`}</div>
          <div className="mt-1.5 text-hint line-through">{where(r0.day, fromDate, Number(r0.slot), r0.roomId)}</div>
          <div className="my-0.5 font-bold text-primary">↓</div>
          <div className="font-semibold text-primary">{where(to.day, to.date, to.slot, roomChange ? to.roomId : r0.roomId)}</div>
        </div>
        <div className={BTNS}>
          {allOne
            ? <button type="button" className={actBtn('primary')} onClick={act(one)}>Ha, ko'chirish</button>
            : <>
              <button type="button" className={actBtn('primary')} onClick={act(one)}>{`Ha, faqat ${fd(to.date)} kuni`}</button>
              <button type="button" className={actBtn('ok')} onClick={act(rest)}>{`Ha, ${fd(fromDate)} dan semestr oxirigacha`}</button>
            </>}
          <button type="button" className={actBtn()} onClick={close}>Yo'q, bekor qilish</button>
        </div>
      </Modal>
    );
  });
}
