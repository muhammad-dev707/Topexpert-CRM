// Semestr bo'yicha oynalar: boshqa semestrga o'tkazish, semestr sanalari, avtomatik to'ldirish
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '@/services/api';
import { by, load, nameOf, save, store } from '@/services/store';
import { groupSubjects, balanceSubgroups } from '@/utils/helpers';
import { toast } from '@/components/common/toast';
import type { ClassSubject, Group } from '@/utils/types';
import { Modal, openDialog } from '@/components/common/Modal';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { SET, SLOTS, TT, WDAYS, fd, semOfRec, sems, strip, type TRec } from '../model';

// forma oynasi: eski modal() kabi birinchi maydonga fokus, «Saqlash»da onOk(qiymatlar)
function FormModal({ title, okText, intro, fields, init, onOk, close }: {
  title: string; okText?: string; intro?: ReactNode; fields: FieldDef[]; init: Record<string, unknown>;
  onOk: (d: Record<string, unknown>) => Promise<unknown>; close: () => void;
}) {
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, init));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus(); }, []);
  return (
    <Modal title={title} okText={okText} onClose={close} onOk={() => onOk(readValues(fields, values))}>
      <div ref={ref}>{intro}<FormFields fields={fields} values={values} onChange={setValues} /></div>
    </Modal>
  );
}
const INTRO = 'mt-0 text-muted';

// Semestr jadvalini boshqa semestrga nusxalash
export function copyModal(gid: number, sem: number, after: () => void) {
  const F: FieldDef[] = [{ key: 'to', label: "Qaysi semestrga o'tkazamiz", type: 'select', numeric: true, required: true, options: [1, 2, 3, 4].filter(n => n !== sem).map(n => ({ value: n, label: `${n}-semestr (${fd(sems()[n - 1].from)} – ${fd(sems()[n - 1].to)})` })) },
    { key: 'scope', label: 'Qaysi guruhlar', type: 'select', required: true, options: [{ value: 'one', label: `Faqat ${nameOf('groups', gid)}` }, { value: 'all', label: 'Barcha guruhlar' }] }];
  const onOk = async (raw: Record<string, unknown>) => {
    const d = raw as { to: number; scope: string };
    const end = sems()[sem - 1].to;
    const src = TT().filter(x => !x.date && semOfRec(x) === sem && (d.scope === 'all' || x.groupId === gid) && (!x.to || x.to >= end));
    let n = 0, skip = 0; const made: TRec[] = [];
    for (const x of src) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { from, to, ...rest } = strip(x); const rec = { ...rest, sem: d.to } as TRec;
      const busy = [...TT(), ...made].some(y => !y.date && y.groupId === rec.groupId && semOfRec(y) === rec.sem && y.day === rec.day && Number(y.slot) === Number(rec.slot) && (!rec.sub || !y.sub || y.sub === rec.sub));
      if (busy) { skip++; continue; }
      await api('/api/timetable', 'POST', rec); made.push(rec); n++;
    }
    await load(); toast(`${n} ta dars ${d.to}-semestrga o'tkazildi${skip ? `, ${skip} tasi o'sha vaqt band bo'lgani uchun o'tmadi` : ''}`, n ? 'ok' : 'err'); after();
  };
  openDialog(close => (
    <FormModal title={`${sem}-semestr jadvalini o'tkazish`} okText="O'tkazish" fields={F} init={{ to: sem < 4 ? sem + 1 : 1, scope: 'one' }} onOk={onOk} close={close}
      intro={<p className={INTRO}>Haftalik darslar (semestr oxiridagi holati) yangi semestrga nusxalanadi. Bir kunlik o'zgarishlar o'tmaydi. Yangi semestrda shu vaqtda dars bo'lsa, o'tkazib yuboriladi.</p>} />
  ));
}

export function semModal(after: () => void) {
  const F: FieldDef[] = sems().flatMap((_, i) => [{ key: `f${i}`, label: `${i + 1}-semestr boshlanishi`, type: 'date', required: true } as FieldDef, { key: `t${i}`, label: `${i + 1}-semestr tugashi`, type: 'date', required: true } as FieldDef]);
  const init: Record<string, unknown> = {}; sems().forEach((s, i) => { init[`f${i}`] = s.from; init[`t${i}`] = s.to; });
  const onOk = async (d: Record<string, unknown>) => {
    const arr = [0, 1, 2, 3].map(i => ({ from: d[`f${i}`] as string, to: d[`t${i}`] as string }));
    arr.forEach((s, i) => { if (s.to <= s.from) throw new Error(`${i + 1}-semestr: tugash sanasi boshlanishdan keyin bo'lsin`); if (i && s.from <= arr[i - 1].to) throw new Error(`${i + 1}-semestr oldingisi tugagandan keyin boshlansin`); });
    await save('settings', { ...SET(), semesters: arr }); toast('Saqlandi', 'ok'); after();
  };
  openDialog(close => <FormModal title="Semestr sanalari" fields={F} init={init} onOk={onOk} close={close} />);
}

// Fan soatlari bo'yicha bo'sh kataklarga tarqatadi (bitta guruh yoki barcha guruhlar)
export function autoFillModal(gid: number, sem: number, after: () => void) {
  const F: FieldDef[] = [{ key: 'scope', label: 'Qaysi guruhlarga to\'ldiramiz?', type: 'select', required: true, options: [
    { value: 'one', label: `Faqat ${nameOf('groups', gid)}` },
    { value: 'all', label: 'Barcha guruhlar' },
  ] }];
  openDialog(close => (
    <FormModal title="Avtomatik dars jadvali" okText="To'ldirish" fields={F} init={{ scope: 'one' }} close={close}
      onOk={async d => { await autoFill(d.scope === 'all' ? null : gid, sem, after); }}
      intro={<p className={INTRO}>Talaba A/B guruhlari, o'qituvchi va xona bandligi hisobga olinadi. Mavjud darslar saqlanadi. Guruhga fan biriktirilmagan bo'lsa, barcha kurslar bo'yicha to'ldiriladi.</p>} />
  ));
}

type G = Group & { roomId?: number };
interface Plan { courseId: number; teacherId?: number | null; teacherIdB?: number | null; hours?: number; split?: boolean }
type Rec = { sem: number; groupId: number; day: string; slot: number; courseId: number; teacherId?: number | null; teacherIdB?: number | null; roomId?: number | null; sub?: string };

export async function autoFill(gid: number | null, sem: number, after: () => void) {
  const D = store.data;
  const groups = (gid ? [by<G>('groups', gid)].filter(Boolean) : (D.groups as G[]).filter(g => groupSubjects(g.id).length)) as G[];
  if (!groups.length) return toast('Avtomatik to\'ldirish uchun guruh yoki fan topilmadi', 'err');
  const pending: Rec[] = [];
  const base = (): Rec[] => [...(TT().filter(x => !x.date && semOfRec(x) === sem) as unknown as Rec[]), ...pending];

  const sameGroupBusy = (rec: Rec, at: Rec[]) => at.some(y => {
    if (y.groupId !== rec.groupId || y.day !== rec.day || Number(y.slot) !== Number(rec.slot)) return false;
    if (!rec.sub) return true;
    if (!y.sub) return true;
    return y.sub === rec.sub;
  });

  let added = 0, skipped = 0;
  for (const g of groups) {
    if (!g) continue;
    let subs = groupSubjects(g.id) as unknown as Plan[];
    if (!subs.length) {
      const dir = by<{ id: number; plan?: Plan[] }>('directions', g.directionId);
      if (dir?.plan?.length) subs = dir.plan.map(p => ({ courseId: p.courseId, teacherId: p.teacherId || g.teacherId || null, teacherIdB: p.teacherIdB || null, hours: p.hours || 2, split: !!p.split }));
      else subs = (D.courses || []).map(c => ({ courseId: c.id, teacherId: g.teacherId || null, teacherIdB: null, hours: 2, split: false }));
    }

    for (const x of subs) {
      const have = base().filter(y => y.groupId === g.id && y.courseId === x.courseId && (x.split ? y.sub !== 'B' : !y.sub)).length;
      const queueCount = Math.max(0, (Number(x.hours) || 2) - have);

      for (let lesson = 0; lesson < queueCount; lesson++) {
        let placed = false;
        for (let slot = 1; slot <= SLOTS.length && !placed; slot++) for (const day of WDAYS) {
          const at = base().filter(y => y.day === day && Number(y.slot) === slot);
          if (at.some(y => y.groupId === g.id && y.courseId === x.courseId)) continue;

          const usedTeacherIds = new Set(at.map(y => y.teacherId).filter(Boolean));
          const usedRoomIds = new Set(at.map(y => y.roomId).filter(Boolean));
          const teacherA = x.teacherId || g.teacherId || D.teachers.find(t => !usedTeacherIds.has(t.id))?.id || D.teachers[0]?.id || null;
          const roomA = g.roomId || (D.rooms || []).find(r => !usedRoomIds.has(r.id))?.id || (D.rooms || [])[0]?.id || null;
          const rec: Rec = { sem, groupId: g.id, day, slot, courseId: x.courseId, teacherId: teacherA, roomId: roomA, sub: '' };

          if (x.split) {
            const teacherB = x.teacherIdB || teacherA;
            if (!teacherA || !teacherB || !roomA) continue;
            const usedRooms = new Set(at.map(y => y.roomId).filter(Boolean));
            usedRooms.add(roomA);
            const roomB = (D.rooms || []).find(r => r.id !== roomA && !usedRooms.has(r.id));
            if (!roomB) continue;

            const lessonsA = { ...rec, sub: 'A' };
            const lessonsB = { ...rec, sub: 'B', teacherId: teacherB, roomId: roomB.id };
            if (sameGroupBusy(lessonsA, at) || sameGroupBusy(lessonsB, at)) continue;
            if (at.some(y => y.teacherId === teacherA || y.teacherId === teacherB || y.roomId === roomA || y.roomId === roomB.id)) continue;

            pending.push(lessonsA, lessonsB);
          } else {
            if (!rec.teacherId || !rec.roomId) continue;
            if (sameGroupBusy(rec, at)) continue;
            if (at.some(y => y.teacherId === rec.teacherId || y.roomId === rec.roomId)) continue;
            pending.push(rec);
          }

          placed = true;
          added++;
          break;
        }
        if (!placed) skipped++;
      }
    }
  }

  for (const g of groups) {
    if ((groupSubjects(g.id) as ClassSubject[]).some(x => x.split)) await balanceSubgroups(g.id);
  }
  for (const r of pending) await api('/api/timetable', 'POST', r);
  await load();
  toast(`${added} ta dars qo'shildi${skipped ? `, ${skipped} tasiga bo'sh vaqt topilmadi` : ''}`, added ? 'ok' : 'err');
  after();
}
