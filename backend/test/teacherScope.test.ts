// O'qituvchi kabineti: faqat o'z guruhlari ma'lumoti ko'rinishi va yozilishi avtotestlari
'use strict';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scopeForTeacher, teacherGroupIds, teacherMayWrite } from '../src/lib/teacherScope';

const data = {
  groups: [{ id: 1, teacherId: 7 }, { id: 2, teacherId: 8 }, { id: 3, teacherId: 8 }],
  classSubjects: [{ id: 10, groupId: 3, courseId: 5, teacherId: 9, split: true, teacherIdB: 7 }],
  enrollments: [{ id: 20, groupId: 1, studentId: 100, monthlyPrice: 500 }, { id: 21, groupId: 2, studentId: 101 }, { id: 22, groupId: 3, studentId: 102 }],
  students: [{ id: 100, fullname: 'A', balance: -5, passport: 'X', contract: 9, parentPhone: '+1' }, { id: 101, fullname: 'B' }, { id: 102, fullname: 'C' }],
  teachers: [{ id: 7, fullname: 'Men', rate: 50 }, { id: 8, fullname: 'Boshqa' }],
  payments: [{ id: 30, studentId: 100, amount: 1 }],
  attendance: [{ id: 40, groupId: 1, studentId: 100 }, { id: 41, groupId: 2, studentId: 101 }],
  courses: [{ id: 5, name: 'Fan' }],
  teacherNotes: [{ id: 50, groupId: 1, studentId: 100, teacherId: 7 }, { id: 51, groupId: 1, studentId: 100, teacherId: 9 }],
};

test("o'qituvchi guruhlari: sinf rahbari va B kichik guruh o'qituvchisi", () => {
  assert.deepEqual([...teacherGroupIds(7, data)].sort(), [1, 3]);
});

test("faqat o'z guruhlari, o'quvchilari va o'z kartasi; moliya yo'q", () => {
  const o = scopeForTeacher(7, data);
  assert.deepEqual(o.groups.map(g => g.id), [1, 3]);
  assert.deepEqual(o.students.map(s => s.id), [100, 102]);
  assert.equal(o.students[0].balance, undefined);
  assert.equal(o.students[0].passport, undefined);
  assert.equal(o.students[0].contract, undefined);
  assert.equal(o.students[0].parentPhone, '+1');
  assert.equal(o.enrollments[0].monthlyPrice, undefined);
  assert.deepEqual(o.teachers.map(t => t.id), [7]);
  assert.equal(o.teachers[0].rate, undefined);
  assert.deepEqual(o.payments, []);
  assert.deepEqual(o.attendance.map(a => a.id), [40]);
  assert.deepEqual(o.teacherNotes.map(a => a.id), [50]);
  assert.equal(o.courses.length, 1);
});

test("yozish: faqat o'z guruhi va shu guruh o'quvchisi", () => {
  assert.equal(teacherMayWrite(7, 'attendance', { groupId: 1, studentId: 100 }, data), null);
  assert.ok(teacherMayWrite(7, 'attendance', { groupId: 2, studentId: 101 }, data));
  assert.ok(teacherMayWrite(7, 'attendance', { groupId: 1, studentId: 101 }, data));
  assert.ok(teacherMayWrite(7, 'payments', { groupId: 1 }, data));
  assert.ok(teacherMayWrite(7, 'teacherNotes', { groupId: 1, studentId: 100, teacherId: 9 }, data));
});

test("ish haqi: o'qituvchi faqat o'z qatorini, bonus/jarimasini va kelgan vaqtini ko'radi", () => {
  const d = {
    ...data,
    payrolls: [{ id: 60, month: '2026-12', status: 'draft', total: 999, warnings: ['maxfiy'],
      units: [{ teacherId: 7, groupId: 1, amount: 100, warnings: ['w'] }, { teacherId: 8, groupId: 2, amount: 200 }],
      teachers: [{ teacherId: 7, amount: 100, net: 80 }, { teacherId: 8, amount: 200, net: 200 }] }],
    bonuses: [{ id: 70, teacherId: 7, amount: -20 }, { id: 71, teacherId: 8, amount: 5 }, { id: 72, workerId: 1, amount: 9 }],
    workerAttendance: [{ id: 80, teacherId: 7, came: '09:00' }, { id: 81, teacherId: 8, came: '09:00' }, { id: 82, workerId: 7, came: '09:00' }],
    salaryTariffs: [{ id: 90, amount: 1 }], auditLog: [{ id: 91 }],
  };
  const s = scopeForTeacher(7, d);
  assert.equal(s.payrolls.length, 1);
  const p = s.payrolls[0];
  assert.deepEqual(p.units.map((u: any) => u.teacherId), [7]);
  assert.equal(p.units[0].warnings, undefined);
  assert.deepEqual(p.teachers.map((t: any) => t.teacherId), [7]);
  assert.equal(p.total, undefined); assert.equal(p.warnings, undefined);
  assert.deepEqual(s.bonuses.map((b: any) => b.id), [70]);
  assert.deepEqual(s.workerAttendance.map((a: any) => a.id), [80]);
  assert.deepEqual(s.salaryTariffs, []); assert.deepEqual(s.auditLog, []);
  assert.deepEqual(scopeForTeacher(9, d).payrolls, []);
});

test("vazifalar: o'qituvchi faqat o'ziga berilganlarini ko'radi", () => {
  const s = scopeForTeacher(7, { ...data, tasks: [{ id: 1, teacherId: 7, title: 'A' }, { id: 2, teacherId: 8, title: 'B' }, { id: 3, assigneeId: 7, title: 'Xodim' }] });
  assert.deepEqual(s.tasks.map((t: any) => t.id), [1]);
});
