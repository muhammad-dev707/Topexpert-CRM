// Xodimlar davomati hisob-kitoblari: ish vaqti, kechikish, ishlagan vaqt (Boshqaruv hisobotlari ham ishlatadi)
// workerAttendance yozuvi: { workerId | teacherId, date, came:'HH:MM', left:'HH:MM' }
import { nameOf, store } from '@/services/store';
import type { BaseRecord } from '@/utils/types';

export interface WorkerAtt extends BaseRecord {
  workerId?: number;
  teacherId?: number;
  date: string;
  came?: string;
  left?: string;
}

export interface StaffPerson {
  key: string;
  id: number;
  kind: 'worker' | 'teacher';
  fullname: string;
  role: string;
}

const settings = () => ((store.data.settings || [])[0] || {}) as Record<string, any>;
export const workTimes = () => { const s = settings(); return { start: (s.workStart as string) || '09:00', end: (s.workEnd as string) || '17:30' }; };
export const toMin = (hm: unknown): number | null => { const [h, m] = String(hm || '').split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null; };
export const durTxt = (min: number | null | undefined) => (min == null ? '—' : `${Math.floor(min / 60)} soat ${String(min % 60).padStart(2, '0')} daq`);
export const lateMin = (a: Partial<WorkerAtt> | undefined, start = workTimes().start) => { const c = toMin(a?.came), s = toMin(start); return c != null && c > Number(s) ? c - Number(s) : 0; };
export const workedMin = (a: Partial<WorkerAtt> | undefined) => { const c = toMin(a?.came), l = toMin(a?.left); return c != null && l != null && l > c ? l - c : null; };

export const staffPeople = (): StaffPerson[] => [
  ...store.data.workers.map(w => ({ key: 'w' + w.id, id: w.id, kind: 'worker' as const, fullname: w.fullname, role: (w.position as string) || nameOf('roles', w.roleId as number) })),
  ...store.data.teachers.map(t => ({ key: 't' + t.id, id: t.id, kind: 'teacher' as const, fullname: t.fullname, role: "O'qituvchi" })),
];

const records = () => (store.data.workerAttendance || []) as WorkerAtt[];
const mine = (p: StaffPerson) => (a: WorkerAtt) => (p.kind === 'teacher' ? a.teacherId === p.id : a.workerId === p.id && !a.teacherId);
export const attOf = (p: StaffPerson, date: string) => records().find(a => a.date === date && mine(p)(a));
export const recsOf = (p: StaffPerson, from: string, to: string) => records().filter(a => a.date >= from && a.date <= to && mine(p)(a)).sort((x, y) => x.date.localeCompare(y.date));
