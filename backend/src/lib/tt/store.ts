// Dars jadvali moduli — baza qatlami (TZ 6-bo'lim jadvallari, CRM'ning records jadvalidan alohida, tt_ prefiksi bilan)
'use strict';
import { allPairs, pairKey } from './core';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS tt_rooms(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, floor INTEGER, capacity INTEGER, is_active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS tt_teachers(id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL UNIQUE, phone TEXT, is_active INTEGER NOT NULL DEFAULT 1, crm_teacher_id INTEGER);
CREATE TABLE IF NOT EXISTS tt_subjects(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, color TEXT);
CREATE TABLE IF NOT EXISTS tt_groups(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, course INTEGER, shift INTEGER, student_count INTEGER);
CREATE TABLE IF NOT EXISTS tt_periods(id INTEGER PRIMARY KEY AUTOINCREMENT, shift INTEGER NOT NULL, number INTEGER NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, UNIQUE(shift, number));
CREATE TABLE IF NOT EXISTS tt_lessons(
  id INTEGER PRIMARY KEY AUTOINCREMENT, lcup_id TEXT UNIQUE,
  subject_id INTEGER NOT NULL REFERENCES tt_subjects(id), teacher_id INTEGER REFERENCES tt_teachers(id), room_id INTEGER NOT NULL REFERENCES tt_rooms(id),
  subgroup TEXT, student_count INTEGER, start_time TEXT NOT NULL, end_time TEXT NOT NULL, valid_from TEXT, valid_to TEXT,
  status TEXT NOT NULL DEFAULT 'faol', reason TEXT, split_from INTEGER, version INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS tt_lesson_groups(lesson_id INTEGER NOT NULL REFERENCES tt_lessons(id), group_id INTEGER NOT NULL REFERENCES tt_groups(id), PRIMARY KEY(lesson_id, group_id));
CREATE TABLE IF NOT EXISTS tt_lesson_days(lesson_id INTEGER NOT NULL REFERENCES tt_lessons(id), weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7), PRIMARY KEY(lesson_id, weekday));
CREATE TABLE IF NOT EXISTS tt_lesson_overrides(id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id INTEGER NOT NULL REFERENCES tt_lessons(id), date TEXT NOT NULL,
  teacher_id INTEGER, room_id INTEGER, start_time TEXT, end_time TEXT, is_cancelled INTEGER NOT NULL DEFAULT 0, reason TEXT, created_at TEXT DEFAULT (datetime('now')), UNIQUE(lesson_id, date));
CREATE TABLE IF NOT EXISTS tt_audit_log(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, user_name TEXT, lesson_id INTEGER, action TEXT NOT NULL, old_value TEXT, new_value TEXT, reason TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS tt_tolerated(code TEXT NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, PRIMARY KEY(code, a, b));
CREATE TABLE IF NOT EXISTS tt_settings(key TEXT PRIMARY KEY, value TEXT);
CREATE INDEX IF NOT EXISTS tt_ov_date ON tt_lesson_overrides(date);
CREATE INDEX IF NOT EXISTS tt_audit_lesson ON tt_audit_log(lesson_id);
`;

function makeStore(db) {
  db.exec(SCHEMA);
  // CRM bilan bog'lash ustunlari (eski bazalarga ham qo'shiladi)
  for (const t of ['tt_rooms', 'tt_subjects', 'tt_groups']) if (!db.prepare(`PRAGMA table_info(${t})`).all().some(c => c.name === 'crm_id')) db.exec(`ALTER TABLE ${t} ADD COLUMN crm_id INTEGER`);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const run = (sql, ...a) => db.prepare(sql).run(...a);
  const tx = fn => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

  const norm = r => r && ({
    id: r.id, lcupId: r.lcup_id, subjectId: r.subject_id, teacherId: r.teacher_id, roomId: r.room_id, subgroup: r.subgroup || '',
    studentCount: r.student_count, start: r.start_time, end: r.end_time, validFrom: r.valid_from, validTo: r.valid_to,
    status: r.status, reason: r.reason, splitFrom: r.split_from, version: r.version, archived: !!r.archived, updatedAt: r.updated_at,
    groupIds: [], days: [],
  });
  function lessons({ archived = false } = {}) {
    const ls = all(`SELECT * FROM tt_lessons WHERE archived=? ORDER BY id`, archived ? 1 : 0).map(norm);
    const byId = new Map<any, any>(ls.map(l => [l.id, l]));
    for (const g of all('SELECT lesson_id, group_id FROM tt_lesson_groups ORDER BY rowid')) byId.get(g.lesson_id)?.groupIds.push(g.group_id);
    for (const d of all('SELECT lesson_id, weekday FROM tt_lesson_days ORDER BY weekday')) byId.get(d.lesson_id)?.days.push(d.weekday);
    return ls;
  }
  function lesson(id) {
    const l = norm(one('SELECT * FROM tt_lessons WHERE id=?', Number(id))); if (!l) return null;
    l.groupIds = all('SELECT group_id FROM tt_lesson_groups WHERE lesson_id=? ORDER BY rowid', l.id).map(x => x.group_id);
    l.days = all('SELECT weekday FROM tt_lesson_days WHERE lesson_id=? ORDER BY weekday', l.id).map(x => x.weekday);
    return l;
  }
  const meta = () => ({
    rooms: all('SELECT * FROM tt_rooms ORDER BY id'), teachers: all('SELECT * FROM tt_teachers ORDER BY full_name'),
    subjects: all('SELECT * FROM tt_subjects ORDER BY name'), groups: all('SELECT * FROM tt_groups ORDER BY id'),
    periods: all('SELECT * FROM tt_periods ORDER BY shift, number'), settings: Object.fromEntries(all('SELECT key, value FROM tt_settings').map(r => [r.key, r.value])),
  });
  function ctx(m = meta()) {
    const map = (arr) => new Map<any, any>(arr.map(r => [r.id, r]));
    return { rooms: map(m.rooms), teachers: map(m.teachers), subjects: map(m.subjects), groups: map(m.groups), periods: m.periods, tolerated: new Set<any>(all('SELECT code, a, b FROM tt_tolerated').map(t => `${t.code}:${t.a}:${t.b}`)) };
  }
  function writeLinks(id, l) {
    run('DELETE FROM tt_lesson_groups WHERE lesson_id=?', id); run('DELETE FROM tt_lesson_days WHERE lesson_id=?', id);
    for (const g of [...new Set<any>(l.groupIds)]) run('INSERT INTO tt_lesson_groups(lesson_id, group_id) VALUES(?,?)', id, g);
    for (const d of [...new Set<any>(l.days)].sort()) run('INSERT INTO tt_lesson_days(lesson_id, weekday) VALUES(?,?)', id, d);
  }
  function insertLesson(l) {
    const r = run(`INSERT INTO tt_lessons(lcup_id, subject_id, teacher_id, room_id, subgroup, student_count, start_time, end_time, valid_from, valid_to, status, reason, split_from)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`, l.lcupId ?? null, l.subjectId, l.teacherId || null, l.roomId, l.subgroup || null, l.studentCount ?? null, l.start, l.end, l.validFrom || null, l.validTo || null, l.status || 'faol', l.reason || null, l.splitFrom || null);
    const id = Number(r.lastInsertRowid); writeLinks(id, l); return id;
  }
  function updateLesson(id, l) {
    run(`UPDATE tt_lessons SET subject_id=?, teacher_id=?, room_id=?, subgroup=?, student_count=?, start_time=?, end_time=?, valid_from=?, valid_to=?, reason=?, version=version+1, updated_at=datetime('now') WHERE id=?`,
      l.subjectId, l.teacherId || null, l.roomId, l.subgroup || null, l.studentCount ?? null, l.start, l.end, l.validFrom || null, l.validTo || null, l.reason || null, id);
    writeLinks(id, l);
  }
  const setArchived = (id, v) => run(`UPDATE tt_lessons SET archived=?, version=version+1, updated_at=datetime('now') WHERE id=?`, v ? 1 : 0, id);
  // Holat: o'qituvchisiz — qoralama; importdan qolgan kesishuvda — tekshirilsin; qolgani — faol
  function recomputeStatuses() {
    const ls = lessons(); const inPair = new Set<any>(allPairs(ls).flatMap(p => [p.a, p.b]));
    for (const l of ls) { const s = !l.teacherId ? 'qoralama' : inPair.has(l.id) ? 'tekshirilsin' : 'faol'; if (s !== l.status) run('UPDATE tt_lessons SET status=? WHERE id=?', s, l.id); }
  }
  const tolerate = pairs => { for (const p of pairs) run('INSERT OR IGNORE INTO tt_tolerated(code, a, b) VALUES(?,?,?)', p.code, Math.min(p.a, p.b), Math.max(p.a, p.b)); };
  const currentPairKeys = (ls = lessons()) => new Set<any>(allPairs(ls).map(p => pairKey(p.code, p.a, p.b)));

  const ovNorm = o => o && ({ ...o, is_cancelled: !!o.is_cancelled });
  const overrides = (from, to) => all('SELECT * FROM tt_lesson_overrides WHERE (? IS NULL OR date>=?) AND (? IS NULL OR date<=?) ORDER BY date', from ?? null, from ?? null, to ?? null, to ?? null).map(ovNorm);
  const override = id => ovNorm(one('SELECT * FROM tt_lesson_overrides WHERE id=?', Number(id)));
  function upsertOverride(o) {
    run(`INSERT INTO tt_lesson_overrides(lesson_id, date, teacher_id, room_id, start_time, end_time, is_cancelled, reason) VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(lesson_id, date) DO UPDATE SET teacher_id=excluded.teacher_id, room_id=excluded.room_id, start_time=excluded.start_time, end_time=excluded.end_time, is_cancelled=excluded.is_cancelled, reason=excluded.reason`,
      o.lesson_id, o.date, o.teacher_id || null, o.room_id || null, o.start_time || null, o.end_time || null, o.is_cancelled ? 1 : 0, o.reason || null);
    return ovNorm(one('SELECT * FROM tt_lesson_overrides WHERE lesson_id=? AND date=?', o.lesson_id, o.date));
  }
  const deleteOverride = id => run('DELETE FROM tt_lesson_overrides WHERE id=?', Number(id));

  const audit = (user, lessonId, action, oldV, newV, reason) => run('INSERT INTO tt_audit_log(user_id, user_name, lesson_id, action, old_value, new_value, reason) VALUES(?,?,?,?,?,?,?)',
    user?.id ?? null, user?.fullname ?? null, lessonId ?? null, action, oldV == null ? null : JSON.stringify(oldV), newV == null ? null : JSON.stringify(newV), reason || null);
  const history = ({ lesson: lid, limit = 300 }: { lesson?: any; limit?: number } = {}) => all(`SELECT * FROM tt_audit_log WHERE (? IS NULL OR lesson_id=?) ORDER BY id DESC LIMIT ?`, lid ?? null, lid ?? null, Math.min(2000, Number(limit) || 300))
    .map(r => ({ ...r, old_value: r.old_value ? JSON.parse(r.old_value) : null, new_value: r.new_value ? JSON.parse(r.new_value) : null }));

  const setting = (k, v) => v === undefined ? one('SELECT value FROM tt_settings WHERE key=?', k)?.value : run('INSERT INTO tt_settings(key, value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', k, v);

  return { db, all, one, run, tx, meta, ctx, lessons, lesson, insertLesson, updateLesson, setArchived, recomputeStatuses, tolerate, currentPairKeys, overrides, override, upsertOverride, deleteOverride, audit, history, setting };
}

export { makeStore, SCHEMA };
