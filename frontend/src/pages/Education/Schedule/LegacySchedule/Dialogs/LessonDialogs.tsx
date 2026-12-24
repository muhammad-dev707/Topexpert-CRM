// Dars qo'shish (butun semestrga) va darsni o'zgartirish (faqat shu kunga / semestr oxirigacha) oynalari
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { addDays } from '@/utils/formatters';
import { api } from '@/services/api';
import { by, load, nameOf, save, store } from '@/services/store';
import { groupSubjects } from '@/utils/helpers';
import { toast } from '@/components/common/toast';
import type { ClassSubject, Group } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Modal, openDialog } from '@/components/common/Modal';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { SLOTS, WDAYS, clashBase, clashMsg, clashOnDate, fd, sameCellBusy, sems, slotLabel, strip, type TRec } from '../model';
import { actBtn } from './MoveLesson';

type G = Group & { roomId?: number };
type Sub = ClassSubject & { teacherIdB?: number };

function lessonFields(groupId: number, withSlot: boolean) {
  const subs = groupSubjects(groupId) as Sub[];
  const courseOpts = (subs.length ? subs.map(x => x.courseId) : (store.data.courses || []).map(c => c.id)).map(id => ({ value: id, label: nameOf('courses', id) }));
  const F: FieldDef[] = [
    { key: 'courseId', label: 'Fan', type: 'select', options: courseOpts, numeric: true, required: true },
    { key: 'sub', label: 'Kichik guruh (A/B fanlar uchun)', type: 'select', options: [{ value: 'A', label: 'A guruh' }, { value: 'B', label: 'B guruh' }], placeholder: 'Butun sinf' },
    { key: 'teacherId', label: "O'qituvchi", type: 'select', ref: 'teachers', refLabel: 'fullname', required: true },
    { key: 'roomId', label: 'Xona', type: 'select', ref: 'rooms', required: true },
    ...(withSlot ? [{ key: 'slot', label: 'Para', type: 'select', numeric: true, options: SLOTS.map((_, i) => ({ value: i + 1, label: slotLabel(i + 1) })), required: true } as FieldDef] : []),
  ];
  return { subs, courseOpts, F };
}

// fan tanlansa — o'qituvchi guruhdagi fan biriktiruvidan qo'yiladi (variantlarda bo'lmasa — bo'sh, eski select kabi)
const syncTeacher = (v: FormValues, subs: Sub[]): FormValues => {
  const cs = subs.find(x => String(x.courseId) === v.courseId); if (!cs) return v;
  const tid = cs.split && v.sub === 'B' ? cs.teacherIdB : cs.teacherId; if (!tid) return v;
  return { ...v, teacherId: (store.data.teachers || []).some(t => String(t.id) === String(tid)) ? String(tid) : '' };
};

// eski modal() kabi: ochilganda birinchi maydonga fokus
function Focus({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus(); }, []);
  return <div ref={ref}>{children}</div>;
}

function useLessonForm(F: FieldDef[], init: Record<string, unknown>, subs: Sub[], syncNow: boolean) {
  const [values, setValues] = useState<FormValues>(() => { const v = initialValues(F, init); return syncNow ? syncTeacher(v, subs) : v; });
  const onChange = (nv: FormValues) => setValues(nv.courseId !== values.courseId || nv.sub !== values.sub ? syncTeacher(nv, subs) : nv);
  return { values, onChange };
}

// Yangi dars — butun semestrga
export function addLesson(rec: { sem: number; groupId: number; day: string; slot: number }, after: () => void) {
  const g = by<G>('groups', rec.groupId); const { subs, courseOpts, F } = lessonFields(rec.groupId, false);
  const fields: FieldDef[] = [...F,
    { key: 'allWeek', label: 'Barcha dars kunlariga qo\'llash (Dushanba–Shanba)', type: 'checkbox', full: true, default: true },
    { key: 'allGroups', label: 'Barcha guruhlarga qo\'llash', type: 'checkbox', full: true, default: true }];
  function View({ close }: { close: () => void }) {
    const { values, onChange } = useLessonForm(fields, { roomId: g?.roomId, courseId: courseOpts[0]?.value, allWeek: true, allGroups: true }, subs, true);
    const ok = async () => {
      const form = readValues(fields, values);
      const allWeek = form.allWeek;
      const allGroups = form.allGroups;
      delete form.allWeek;
      delete form.allGroups;
      const days = allWeek ? WDAYS : [rec.day];
      const groups = allGroups ? store.data.groups.map(group => group.id) : [rec.groupId];
      const records: TRec[] = [];
      for (const groupId of groups) {
        for (const day of days) records.push({ ...rec, ...form, groupId, day } as unknown as TRec);
      }
      let added = 0;
      let skipped = 0;
      for (const d of records) {
        if (sameCellBusy(d)) { skipped++; continue; }
        const c = clashBase(d, null, null); if (c) { skipped++; continue; }
        await save('timetable', d);
        added++;
      }
      toast(`${added} ta dars qo\'shildi${skipped ? `, ${skipped} tasi band yoki toqnashgan uchun qo\'shilmadi` : ''}`, added ? 'ok' : 'err'); after();
    };
    return (
      <Modal title={`${g?.name || ''} — ${rec.day}, ${slotLabel(rec.slot)}`} okText="Semestrga qo'shish" onClose={close} onOk={ok}>
        <Focus>
          <p className="mt-0 text-muted">Tanlangan dars <b>{`${rec.sem}-semestr`}</b> davomida avtomatik takrorlanadi.</p>
          <FormFields fields={fields} values={values} onChange={onChange} />
        </Focus>
      </Modal>
    );
  }
  openDialog(close => <View close={close} />);
}

const H = 'text-tab';
const HB = 'mt-3.5 block text-tab';
const ROW = 'mt-2 flex flex-wrap gap-2';

// Darsni o'zgartirish: so'raydi — faqat shu kunga yoki semestr oxirigacha
export function editLesson(r: TRec | undefined, date: string, sem: number, after: () => void) {
  if (!r) return;
  const g = by<G>('groups', r.groupId); const { subs, F } = lessonFields(r.groupId, true);
  const one = !!r.date;
  const semStart = sems()[sem - 1].from;
  function View({ close }: { close: () => void }) {
    const { values, onChange } = useLessonForm(F, r as Record<string, unknown>, subs, false);
    const form = () => readValues(F, values);
    const act = (fn: () => Promise<void>) => async () => { try { await fn(); await load(); close(); after(); } catch (e) { toast((e as Error).message, 'err'); } };
    const R = r as TRec;
    // faqat shu kun: asosiy dars o'zgarmaydi, shu sanaga alohida yozuv
    const actOne = async () => {
      const d = { ...strip(R), ...form(), sem, date, baseId: R.id, from: null, to: null } as TRec;
      const c = clashOnDate(d, date, [R.id]); if (c) throw new Error(clashMsg(c, d));
      await api('/api/timetable', 'POST', d); toast(`Faqat ${fd(date)} kuni o'zgartirildi`, 'ok');
    };
    // semestr oxirigacha: eski dars shu kundan oldin tugaydi, yangisi shu kundan boshlanadi
    const actRest = async () => {
      const d = { ...R, ...form() } as TRec;
      if (sameCellBusy({ ...d, from: date }, [R.id])) throw new Error('Bu vaqtda guruhda boshqa dars bor');
      const c = clashBase(d, date, R.to, [R.id]); if (c) throw new Error(clashMsg(c, d));
      if (date <= (R.from || semStart)) await api(`/api/timetable/${R.id}`, 'PUT', d);
      else { await api(`/api/timetable/${R.id}`, 'PUT', { ...R, to: addDays(date, -1) }); await api('/api/timetable', 'POST', { ...strip(d), from: date, to: R.to || null }); }
      toast(`${fd(date)} dan semestr oxirigacha o'zgartirildi`, 'ok');
    };
    const delOne = async () => { await api('/api/timetable', 'POST', { sem, groupId: R.groupId, day: R.day, slot: R.slot, courseId: R.courseId, date, baseId: R.id, cancel: true }); toast(`${fd(date)} kuni dars bekor qilindi`); };
    const delRest = async () => {
      if (date <= (R.from || semStart)) await api(`/api/timetable/${R.id}?hard=1`, 'DELETE');
      else await api(`/api/timetable/${R.id}`, 'PUT', { ...R, to: addDays(date, -1) });
      toast(`${fd(date)} dan dars olib tashlandi`);
    };
    const saveOne = async () => { const d = { ...R, ...form() } as TRec; const c = clashOnDate(d, date, [R.id, R.baseId]); if (c) throw new Error(clashMsg(c, d)); await api(`/api/timetable/${R.id}`, 'PUT', d); toast('Saqlandi', 'ok'); };
    const copyAll = async () => {
      const d = { ...R, ...form() } as TRec;
      const semRange = sems()[sem - 1];
      let added = 0;
      let skipped = 0;
      for (const group of store.data.groups) {
        for (const day of WDAYS) {
          const copy: TRec = { ...d, groupId: group.id, day, from: semRange.from, to: semRange.to, date: null, baseId: null };
          delete copy.date;
          delete copy.baseId;
          if (sameCellBusy(copy, [R.id])) { skipped++; continue; }
          const c = clashBase(copy, semRange.from, semRange.to, [R.id]);
          if (c) { skipped++; continue; }
          await save('timetable', copy);
          added++;
        }
      }
      toast(`${added} ta dars qo\'shildi${skipped ? `, ${skipped} tasi band yoki mavjud` : ''}`, added ? 'ok' : 'err');
    };
    const undoOne = async () => { await api(`/api/timetable/${R.id}?hard=1`, 'DELETE'); toast('Asl dars qaytarildi'); };
    const cancelOne = async () => { await api('/api/timetable', 'POST', { sem, groupId: R.groupId, day: R.day, slot: R.slot, courseId: R.courseId, teacherId: R.teacherId, roomId: R.roomId, sub: R.sub, date, baseId: R.id, cancel: true }); toast(`${fd(date)} kuni dars bekor qilindi`); };
    return (
      <Modal title={`${g?.name || ''} — ${R.day}, ${fd(date)}`} footer={false} onClose={close}>
        <Focus>
          {one && <p><Badge tone="warn">{`Bu dars faqat ${fd(date)} uchun o'zgartirilgan`}</Badge></p>}
          <FormFields fields={F} values={values} onChange={onChange} />
          <div className="mt-4 border-t border-line pt-3">
            <b className={H}>{one ? 'Amal' : "O'zgarishni qayerga qo'llaymiz?"}</b>
            {one ? (
              <div className={ROW}>
                <button type="button" className={actBtn('primary')} onClick={act(saveOne)}>{`Saqlash (${fd(date)})`}</button>
                <button type="button" className={actBtn()} onClick={act(undoOne)}>Asl darsga qaytarish</button>
                <button type="button" className={actBtn('danger')} onClick={act(cancelOne)}>Shu kuni dars yo'q</button>
              </div>
            ) : (
              <>
                <div className={ROW}>
                  <button type="button" className={actBtn('primary')} onClick={act(actOne)}>{`Faqat shu kunga (${fd(date)})`}</button>
                  <button type="button" className={actBtn('ok')} onClick={act(actRest)}>{`Semestr oxirigacha (${fd(date)} dan)`}</button>
                </div>
                <b className={HB}>Barcha haftalar va guruhlar</b>
                <div className={ROW}><button type="button" className={actBtn('primary')} onClick={act(copyAll)}>Barcha kun va guruhlarga qo'llash</button></div>
                <b className={HB}>O'chirish</b>
                <div className={ROW}>
                  <button type="button" className={actBtn()} onClick={act(delOne)}>{`Faqat ${fd(date)} kuni bekor qilish`}</button>
                  <button type="button" className={actBtn('danger')} onClick={act(delRest)}>Semestr oxirigacha o'chirish</button>
                </div>
              </>
            )}
          </div>
        </Focus>
      </Modal>
    );
  }
  openDialog(close => <View close={close} />);
}
