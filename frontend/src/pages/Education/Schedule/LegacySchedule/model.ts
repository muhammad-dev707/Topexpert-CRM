// Eski dars jadvali (O'quv bo'limi): 4 ta semestr, haftalik ko'rinish (aniq sanalar bilan).
// timetable yozuvlari:
//  asosiy dars:  { sem, groupId, day, slot, courseId, sub, teacherId, roomId, from?, to? } — semestr davomida har hafta
//  bir kunlik:   { date:'YYYY-MM-DD', baseId?, cancel?, ...maydonlar } — faqat shu sanada (asosiy darsni almashtiradi)
import { addDays } from '@/utils/formatters';
import { holidayOn, semesters } from '@/utils/helpers';
import { nameOf, store } from '@/services/store';
import type { BaseRecord } from '@/utils/types';

export interface TRec extends BaseRecord {
  sem?: number; groupId: number; day: string; slot: number; courseId: number; sub?: string; teacherId?: number | null; teacherIdB?: number | null; roomId?: number | null;
  from?: string | null; to?: string | null; date?: string | null; baseId?: number | null; cancel?: boolean;
}
export type Mode = 'group' | 'teacher' | 'room';

export const WDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
export const SLOTS = [['08:30', '09:50'], ['10:00', '11:20'], ['11:30', '12:50'], ['13:30', '14:50'], ['15:00', '16:20'], ['16:30', '17:50'], ['18:00', '19:20'], ['19:30', '20:50'], ['21:00', '22:20']];
const COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#e0e7ff', '#ccfbf1', '#ffedd5', '#f3e8ff', '#e2e8f0', '#fee2e2'];
const DARK = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#a855f7', '#64748b', '#ef4444'];
// fan rangi (ma'lumotdan hisoblanadi)
export const colorOf = (cid: unknown) => COLORS[(Number(cid) || 0) % COLORS.length];
export const darkOf = (cid: unknown) => DARK[(Number(cid) || 0) % DARK.length];
export const TT = () => (store.data.timetable || []) as TRec[];
export const SET = () => ((store.data.settings || [])[0] || {}) as BaseRecord;

export const sems = semesters;
export const fd = (iso?: string | null) => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '—';
export const fdm = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
export const mondayOf = (iso: string) => { const d = new Date(iso + 'T00:00:00'); return addDays(iso, -((d.getDay() + 6) % 7)); };
export const semOfRec = (r: TRec) => Number(r.sem) || 1;
export const slotLabel = (s: number) => `${s}-para (${SLOTS[s - 1][0]}–${SLOTS[s - 1][1]})`;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const strip = ({ id, _archived, _archivedAt, _createdAt, createdAt, ...rest }: TRec) => rest;
export const dayIdx = (d: string) => (new Date(d + 'T00:00:00').getDay() + 6) % 7;

// Berilgan sanadagi haqiqiy darslar: asosiy darslar + shu kunga qilingan o'zgarishlar
export function lessonsOn(date: string, day: string, sem: number): TRec[] {
  if (holidayOn(date)) return [];
  const all = TT();
  const ov = all.filter(r => r.date === date);
  const hidden = new Set(ov.map(o => o.baseId).filter(Boolean));
  const base = all.filter(r => !r.date && !r.cancel && semOfRec(r) === sem && r.day === day && (!r.from || r.from <= date) && (!r.to || date <= r.to) && !hidden.has(r.id));
  return [...base, ...ov.filter(o => !o.cancel)].filter(r => !holidayOn(date, r.groupId)); // guruhning o'z dam olishi
}
export const overlap = (a1?: string | null, a2?: string | null, b1?: string | null, b2?: string | null) => (a1 || '0000') <= (b2 || '9999') && (b1 || '0000') <= (a2 || '9999');
const hit = (rec: TRec, x: TRec) => x.groupId !== rec.groupId && Number(x.slot) === Number(rec.slot) && (
  (rec.teacherId && (x.teacherId === rec.teacherId || x.teacherIdB === rec.teacherId)) ||
  (rec.teacherIdB && (x.teacherId === rec.teacherIdB || x.teacherIdB === rec.teacherIdB)) ||
  (rec.roomId && x.roomId === rec.roomId)
);
export const clashOnDate = (rec: TRec, date: string, ignore: unknown[] = []) => lessonsOn(date, rec.day, rec.sem!).find(x => !ignore.includes(x.id) && hit(rec, x));
export const clashBase = (rec: TRec, from?: string | null, to?: string | null, ignore: unknown[] = []) => TT().find(x => !x.date && !ignore.includes(x.id) && semOfRec(x) === rec.sem && x.day === rec.day && overlap(x.from, x.to, from, to) && hit(rec, x));
export const clashMsg = (c: TRec, d: TRec) => `${c.teacherId === d.teacherId ? "O'qituvchi" : 'Xona'} band: ${nameOf('groups', c.groupId)} — ${nameOf('courses', c.courseId)} (${nameOf('rooms', c.roomId ?? undefined)})`;
export function sameCellBusy(rec: TRec, ignore: unknown[] = []) {
  const same = TT().filter(x => !x.date && !ignore.includes(x.id) && x.groupId === rec.groupId && semOfRec(x) === rec.sem && x.day === rec.day && Number(x.slot) === Number(rec.slot) && overlap(x.from, x.to, rec.from, rec.to));
  return same.length && (!rec.sub || same.some(x => !x.sub || x.sub === rec.sub));
}

// Semestr haftalari (dushanbalar) va oylari
export const weeksOf = (sem: { from: string; to: string }) => { const out: string[] = []; for (let w = mondayOf(sem.from); w <= sem.to; w = addDays(w, 7)) out.push(w); return out; };
export const monthsOf = (sem: { from: string; to: string }) => { const out: string[] = []; let [y, m] = sem.from.slice(0, 7).split('-').map(Number); const end = sem.to.slice(0, 7); for (;;) { const k = `${y}-${String(m).padStart(2, '0')}`; out.push(k); if (k >= end || out.length > 24) break; m++; if (m > 12) { m = 1; y++; } } return out; };
const MONTH_FULL = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
export const monthName = (ym: string) => `${MONTH_FULL[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
