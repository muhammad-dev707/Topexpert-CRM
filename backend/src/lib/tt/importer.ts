// B-ilova CSV'larini (rooms.csv, lessons.csv) bazaga yuklash. Qayta ishga tushsa takror yozuv yaratmaydi:
// xona/o'qituvchi/fan/guruh nomi bo'yicha, dars lcup_id bo'yicha topiladi; borlari o'zgartirilmaydi (qo'lda kiritilgan tuzatishlar saqlanadi).
'use strict';
import fs from 'fs';
import { allPairs, overCapacity, toMin } from './core';

// Kutilgan natija (TZ, 22.12.2026 holati) — import shu sonlar bilan tekshiriladi
const EXPECTED = { records: 74, weekly: 218, perDay: { 1: 35, 2: 38, 3: 41, 4: 34, 5: 32, 6: 38 }, pairs: { teacher: 23, room: 5, group: 14 }, overCapacity: 34 };
// Standart para vaqtlari (vaqtincha qaror; Sozlamalardan o'zgaradi)
const DEFAULT_PERIODS = [[1, 1, '08:30', '09:50'], [1, 2, '09:55', '11:15'], [1, 3, '11:20', '12:40'], [2, 4, '13:00', '14:20'], [2, 5, '14:25', '15:45'], [2, 6, '15:50', '17:20']];
// Bir fanning turli yozilishi bitta nomga keltiriladi (TZ 2-bo'lim: «Matem»/«Matematika», «Bio»/«Biologiya»)
const SUBJECT_ALIAS = { matem: 'Matematika', 'matem.': 'Matematika', bio: 'Biologiya', 'bio.': 'Biologiya' };
const PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1', '#14b8a6', '#a855f7', '#0ea5e9', '#e11d48', '#65a30d'];

function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  text = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  const [head, ...data] = rows.filter(r => r.some(x => x.trim() !== ''));
  return data.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}
const floorOf = name => { const m = /^(\d+)-qavat/i.exec(name); return m ? Number(m[1]) : null; };
const subjectName = s => SUBJECT_ALIAS[s.trim().toLowerCase()] || s.trim();

function runImport(store, { roomsCsv, lessonsCsv }) {
  const rooms = parseCSV(fs.readFileSync(roomsCsv, 'utf8'));
  const lessons = parseCSV(fs.readFileSync(lessonsCsv, 'utf8'));
  const rep: Record<string, any> = { rooms: { added: 0 }, teachers: { added: 0 }, subjects: { added: 0 }, groups: { added: 0 }, periods: { added: 0 }, lessons: { added: 0 }, problems: [] };
  return store.tx(() => {
    const idOf = (table, col, val, ins, bucket) => {
      const r = store.one(`SELECT id FROM ${table} WHERE ${col}=?`, val);
      if (r) return r.id;
      rep[bucket].added++; return Number(ins().lastInsertRowid);
    };
    for (const r of rooms) {
      if (!r.name) continue;
      const cap = r.capacity === '' ? null : Number(r.capacity);
      if (cap != null && !(cap > 0)) rep.problems.push(`${r.name}: sig'im noto'g'ri (${r.capacity})`);
      idOf('tt_rooms', 'name', r.name, () => store.run('INSERT INTO tt_rooms(name, floor, capacity) VALUES(?,?,?)', r.name, floorOf(r.name), cap > 0 ? cap : null), 'rooms');
    }
    if (!store.one('SELECT COUNT(*) c FROM tt_periods').c) for (const p of DEFAULT_PERIODS) { store.run('INSERT INTO tt_periods(shift, number, start_time, end_time) VALUES(?,?,?,?)', ...p); rep.periods.added++; }
    const nSub = () => store.one('SELECT COUNT(*) c FROM tt_subjects').c;
    const imported = [];
    for (const r of lessons) {
      const roomId = store.one('SELECT id FROM tt_rooms WHERE name=?', r.room)?.id;
      if (!roomId) { rep.problems.push(`Dars ${r.lcup_id}: «${r.room}» xonasi rooms.csv da yo'q`); continue; }
      const subjectId = idOf('tt_subjects', 'name', subjectName(r.subject), () => store.run('INSERT INTO tt_subjects(name, color) VALUES(?,?)', subjectName(r.subject), PALETTE[nSub() % PALETTE.length]), 'subjects');
      const teacherId = r.teacher ? idOf('tt_teachers', 'full_name', r.teacher, () => store.run('INSERT INTO tt_teachers(full_name) VALUES(?)', r.teacher), 'teachers') : null;
      const groupIds = r.groups.split(';').map(s => s.trim()).filter(Boolean).map(code => idOf('tt_groups', 'code', code, () => store.run('INSERT INTO tt_groups(code) VALUES(?)', code), 'groups'));
      const days = [...new Set<any>([...String(r.weekdays)].map(Number))].filter(d => d >= 1 && d <= 7).sort();
      if (Number.isNaN(toMin(r.start)) || Number.isNaN(toMin(r.end)) || toMin(r.end) <= toMin(r.start)) rep.problems.push(`Dars ${r.lcup_id}: vaqt noto'g'ri ${r.start}–${r.end}`);
      const ex = store.one('SELECT id FROM tt_lessons WHERE lcup_id=?', r.lcup_id);
      if (ex) { imported.push(ex.id); continue; }
      const id = store.insertLesson({ lcupId: r.lcup_id, subjectId, teacherId, roomId, subgroup: r.subgroup || '', studentCount: r.students === '' ? null : Number(r.students), start: r.start, end: r.end, groupIds, days, status: teacherId ? 'faol' : 'qoralama' });
      rep.lessons.added++; imported.push(id);
    }
    // Guruh smenasi va o'quvchilar soni: guruh yolg'iz (bo'linmagan) o'tadigan darslardan olinadi
    const ls = store.lessons();
    for (const g of store.all('SELECT * FROM tt_groups')) {
      const mine = ls.filter(l => l.groupIds.includes(g.id));
      const solo = mine.filter(l => l.groupIds.length === 1 && !l.subgroup).map(l => l.studentCount).filter(n => n != null);
      const shift2 = mine.filter(l => toMin(l.start) >= 13 * 60).length;
      if (g.student_count == null && solo.length) store.run('UPDATE tt_groups SET student_count=? WHERE id=?', Math.max(...solo), g.id);
      if (g.shift == null && mine.length) store.run('UPDATE tt_groups SET shift=? WHERE id=?', shift2 * 2 > mine.length ? 2 : 1, g.id);
    }
    // Import paytidagi ziddiyatlar o'chirilmaydi: «tekshirilsin» belgisi bilan qoladi, juftlar eslab qolinadi (Ctrl+Z uchun)
    store.tolerate(allPairs(ls));
    store.recomputeStatuses();
    for (const [k, t] of [['rooms', 'tt_rooms'], ['teachers', 'tt_teachers'], ['subjects', 'tt_subjects'], ['groups', 'tt_groups'], ['lessons', 'tt_lessons']]) rep[k].total = store.one('SELECT COUNT(*) c FROM ' + t).c;
    rep.verify = verify(store);
    return rep;
  });
}

// Bazadagi holatni kutilgan sonlar bilan solishtirish (CSV emas — bazaning o'zi o'qiladi)
function verify(store) {
  const ls = store.lessons().filter(l => l.lcupId);
  const ctx = store.ctx();
  const perDay = {}; let weekly = 0;
  for (const l of ls) for (const d of l.days) { perDay[d] = (perDay[d] || 0) + 1; weekly++; }
  const pairs = { teacher: 0, room: 0, group: 0 };
  for (const p of allPairs(ls)) pairs[p.type]++;
  const got = { records: ls.length, weekly, perDay, pairs, overCapacity: overCapacity(ls, ctx.rooms).length };
  const diffs = [];
  const cmp = (k, a, b) => { if (a !== b) diffs.push(`${k}: kutilgan ${b}, bazada ${a}`); };
  cmp('Dars yozuvlari', got.records, EXPECTED.records); cmp('Haftalik darslar', got.weekly, EXPECTED.weekly);
  for (const d of Object.keys(EXPECTED.perDay)) cmp(`Kun ${d}`, got.perDay[d] || 0, EXPECTED.perDay[d]);
  for (const k of Object.keys(EXPECTED.pairs)) cmp(`Kesishuv (${k})`, got.pairs[k], EXPECTED.pairs[k]);
  cmp("Sig'imdan oshgan", got.overCapacity, EXPECTED.overCapacity);
  return { ok: !diffs.length, got, expected: EXPECTED, diffs };
}

export { runImport, verify, parseCSV, EXPECTED, DEFAULT_PERIODS };
