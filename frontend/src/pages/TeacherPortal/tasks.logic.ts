// Rahbariyat o'qituvchiga bergan vazifalar (tasks kolleksiyasi, teacherId bilan).
// Holat: new (yangi) → accepted (qabul qilindi) → done (bajarildi). O'qituvchi o'zgartirishi — /api/ops/teacherTask orqali.
import { op, store } from '@/services/store';
import { dayMonth, today, type Rec } from './teacher.logic';

export type TaskStatus = 'new' | 'accepted' | 'done';
export interface TeacherTask {
  id: number;
  title: string;
  note?: string;
  due?: string;
  teacherId: number;
  status?: TaskStatus;
  done?: boolean;
  createdBy?: string;
  createdAt?: string;
  acceptedAt?: string;
  doneAt?: string;
  doneNote?: string;
}

export const taskStatus = (t: TeacherTask): TaskStatus => t.status || (t.done ? 'done' : 'new');
export const STATUS_LABEL: Record<TaskStatus, string> = { new: 'Yangi', accepted: 'Qabul qilindi', done: 'Bajarildi' };
export const STATUS_TONE: Record<TaskStatus, 'info' | 'warn' | 'ok'> = { new: 'info', accepted: 'warn', done: 'ok' };

export const tasksOf = (teacherId: number): TeacherTask[] =>
  (((store.data as unknown as Record<string, Rec[]>).tasks || []) as unknown as TeacherTask[]).filter(t => Number(t.teacherId) === Number(teacherId));

// Tartib: bajarilmaganlar avval (muddati yaqini birinchi), keyin bajarilganlar (oxirgisi birinchi)
export const sortTasks = (list: TeacherTask[]) => list.slice().sort((a, b) => {
  const da = taskStatus(a) === 'done', db = taskStatus(b) === 'done';
  if (da !== db) return da ? 1 : -1;
  if (da) return String(b.doneAt || '').localeCompare(String(a.doneAt || ''));
  return String(a.due || '9999').localeCompare(String(b.due || '9999'));
});

export const isOverdue = (t: TeacherTask) => taskStatus(t) !== 'done' && !!t.due && t.due < today();
export const dueText = (t: TeacherTask) => {
  if (!t.due) return 'Muddatsiz';
  if (taskStatus(t) === 'done') return `Muddat: ${dayMonth(t.due)}`;
  const d = today();
  return t.due === d ? 'Bugun' : t.due < d ? `Muddati o'tgan · ${dayMonth(t.due)}` : `Muddat: ${dayMonth(t.due)}`;
};

export const acceptTask = (id: number) => op('teacherTask', { id, action: 'accept' });
export const finishTask = (id: number, note: string) => op('teacherTask', { id, action: 'done', note });
