// O'qituvchilar bo'limining hisob-kitoblari (eski teachers.js dagi bilan aynan bir xil)
import { branchList, groupStudents, teacherGroupIds, teacherWeight, groupSubjects } from '@/utils/helpers';
import { money } from '@/utils/formatters';
import { nameOf, store } from '@/services/store';
import { staffFields } from '../Staff/staff';
import { sum } from '@/utils/format';
import type { Group, Teacher } from '@/utils/types';

export const teacherFields = () => staffFields('teacher');

// O'qituvchi dars beradigan guruhlardagi barcha o'quvchilar (takrorlanmasdan)
export const teacherStudents = (tid: number): Set<number> => {
  const g = teacherGroupIds(tid);
  return new Set(store.data.enrollments.filter(e => g.has(e.groupId)).map(e => e.studentId));
};

export interface TeacherShare {
  total: number; // guruhlaridagi to'lovlar (o'qituvchi ulushi og'irligi bilan)
  share: number; // o'qituvchiga tegishli summa
  paid: number;  // to'langan ish haqi
  rest: number;  // qoldiq
}

// Ustoz ulushi: guruh talabalari to'lovlari × foiz (yoki oylik)
export function teacherShare(t: Teacher): TeacherShare {
  const gids = [...teacherGroupIds(t.id)];
  const total = Math.round(sum(store.data.payments.filter(p => p.groupId !== undefined && gids.includes(p.groupId)), p => p.amount * teacherWeight(t.id, p.groupId)));
  const share = t.salaryType === 'Foiz' ? Math.round((total * (Number(t.salary) || 0)) / 100) : t.salaryType === 'Oylik' ? Number(t.salary) || 0 : 0;
  const paid = sum(store.data.salaries.filter(s => s.ownerType === 'teacher' && s.ownerId === t.id), s => s.amount);
  return { total, share, paid, rest: share - paid };
}

export const teacherBranch = (t: Teacher) => t.branch || branchList()[0];

export const teacherGroups = (t: Teacher): Group[] => {
  const ids = teacherGroupIds(t.id);
  return store.data.groups.filter(g => ids.has(g.id));
};

// Kartadagi ko'rsatkichlar
export interface TeacherStats {
  students: number;
  groups: number;
  retention: number;
  attendance: number;
  avgGrade: string;
}
export function teacherStats(t: Teacher, groups: Group[]): TeacherStats {
  const inGroups = (gid: number) => groups.some(g => g.id === gid);
  const students = teacherStudents(t.id).size;
  const att = store.data.attendance.filter(a => inGroups(a.groupId));
  const attendance = att.length ? Math.round((att.filter(a => a.status === 'Keldi').length / att.length) * 100) : 0;
  const grades = (store.data.grades || []).filter(a => inGroups(a.groupId) && a.grade).map(a => Number(a.grade));
  const avgGrade = grades.length ? (sum(grades) / grades.length).toFixed(1) : '—';
  const retention = 100 - Math.round((store.data.removals.filter(r => inGroups(r.groupId)).length / Math.max(1, students)) * 100);
  return { students, groups: groups.length, retention, attendance, avgGrade };
}

// Guruhda o'qituvchi dars beradigan fanlar: «Matematika (A)»
export const teacherSubjectsIn = (t: Teacher, g: Group): string[] =>
  groupSubjects(g.id)
    .filter(x => x.teacherId === t.id || (x.split && x.teacherIdB === t.id))
    .map(x => nameOf('courses', x.courseId) + (x.split ? (x.teacherId === t.id ? ' (A)' : ' (B)') : ''));

export const groupStudentCount = (g: Group) => groupStudents(g.id).length;

// Maosh: «30%» yoki «5 000 000» + turi
export const salaryText = (t: Teacher) => `${t.salaryType === 'Foiz' ? t.salary + '%' : money(t.salary)} ${t.salaryType || ''}`;
