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
  salaries: [{ id: 60, ownerType: 'teacher', ownerId: 7, amount: 5 }, { id: 61, ownerType: 'teacher', ownerId: 8, amount: 9 }, { id: 62, ownerType: 'worker', ownerId: 7, amount: 1 }],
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
  assert.equal(o.teachers[0].rate, 50);
  assert.deepEqual(o.salaries.map(s => s.id), [60]);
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
