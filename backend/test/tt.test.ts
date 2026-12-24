// Dars jadvali moduli avtotestlari: node --test  (npm test)
'use strict';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import { DatabaseSync } from 'node:sqlite';
import * as C from '../src/lib/tt/core';
import { makeStore } from '../src/lib/tt/store';
import { runImport, verify } from '../src/lib/tt/importer';
import { readSheetRows } from '../src/lib/tt/xlsx';
import { BACKEND_ROOT } from '../src/paths';

const ROOT = BACKEND_ROOT;
const CSV = { roomsCsv: path.join(ROOT, 'import/schedule/rooms.csv'), lessonsCsv: path.join(ROOT, 'import/schedule/lessons.csv') };

// ---------------------------------------------------------------- Z-01 … Z-07 (sof funksiya)
describe('Ziddiyat qoidalari (lib/tt/core.js)', () => {
  const ctx = {
    rooms: new Map([[1, { id: 1, name: '2-qavat 10-xona', capacity: 30, is_active: 1 }], [2, { id: 2, name: '2-qavat 11-xona', capacity: 24, is_active: 1 }], [3, { id: 3, name: 'Aktov. zal 1', capacity: null, is_active: 1 }]]),
    teachers: new Map([[1, { id: 1, full_name: "Norboyev Ne'matbek" }], [2, { id: 2, full_name: 'Zafar Qurbonboyev' }]]),
    groups: new Map([[4, { id: 4, code: '4' }], [7, { id: 7, code: '7' }], [2, { id: 2, code: '2' }], [5, { id: 5, code: '5' }]]),
    subjects: new Map([[1, { id: 1, name: 'Matematika' }], [2, { id: 2, name: 'Ingliz tili' }]]),
    periods: [{ start_time: '08:30', end_time: '09:50' }, { start_time: '14:25', end_time: '15:45' }],
  };
  const L = (o) => ({ id: null, groupIds: [4], subgroup: '', teacherId: 1, roomId: 1, subjectId: 1, studentCount: 15, start: '14:25', end: '15:45', days: [1], ...o });
  const busy = L({ id: 10, groupIds: [7], roomId: 2 }); // Norboyev, 7-guruh, 11-xona, Du 14:25–15:45

  test("Z-01: o'qituvchi bir vaqtda ikki darsda — saqlanmaydi, xabar aniq", () => {
    const r = C.checkLesson(L({ roomId: 1 }), [busy], ctx);
    const e = r.errors.find(x => x.code === 'Z-01');
    assert.ok(e, 'Z-01 topilmadi');
    assert.equal(e.message, "Norboyev Ne'matbek Du 14:25–15:45 da 7-guruhda, 2-qavat 11-xonada band");
  });
  test("Z-01 istisno: qo'shma dars (bitta yozuv, bir necha guruh) o'zi bilan ziddiyat emas; tugagan daqiqada boshlansa ham ziddiyat yo'q", () => {
    const joint = L({ id: 11, groupIds: [2, 5], roomId: 1 });
    assert.equal(C.checkLesson(joint, [joint], ctx).errors.length, 0);
    assert.equal(C.checkLesson(L({ start: '15:45', end: '17:05' }), [busy], ctx).errors.length, 0);
  });
  test('Z-02: xona bir vaqtda ikki dars bilan band — saqlanmaydi', () => {
    const r = C.checkLesson(L({ teacherId: 2, groupIds: [4], roomId: 2 }), [busy], ctx);
    assert.deepEqual(r.errors.map(e => e.code), ['Z-02']);
    assert.match(r.errors[0].message, /2-qavat 11-xona Du 14:25–15:45 da 7-guruh Matematika darsi bilan band/);
  });
  test('Z-03: guruh bir vaqtda ikki darsda — saqlanmaydi; A va B kichik guruh — mumkin', () => {
    const a = L({ id: 20, groupIds: [2, 5], subgroup: 'A', teacherId: 2, roomId: 1, subjectId: 2 });
    assert.deepEqual(C.checkLesson(L({ groupIds: [2], subgroup: 'B', teacherId: 1, roomId: 2 }), [a], ctx).errors, []);
    assert.deepEqual(C.checkLesson(L({ groupIds: [2], subgroup: '', teacherId: 1, roomId: 2 }), [a], ctx).errors.map(e => e.code), ['Z-03']);
    assert.deepEqual(C.checkLesson(L({ groupIds: [5], subgroup: 'A', teacherId: 1, roomId: 2 }), [a], ctx).errors.map(e => e.code), ['Z-03']);
  });
  test("Z-04: o'quvchilar sig'imdan ko'p — ogohlantirish, sabab talab qilinadi", () => {
    const w = C.checkLesson(L({ roomId: 2, studentCount: 30, start: '08:30', end: '09:50' }), [], ctx).warnings.find(x => x.code === 'Z-04');
    assert.ok(w && w.needReason); assert.match(w.message, /30 nafar, 2-qavat 11-xona sig'imi 24/);
  });
  test("Z-05: o'qituvchi biriktirilmagan — ogohlantirish (qoralama)", () => {
    const r = C.checkLesson(L({ teacherId: null }), [busy], ctx);
    assert.ok(r.warnings.some(x => x.code === 'Z-05')); assert.equal(r.errors.filter(e => e.code === 'Z-01').length, 0);
  });
  test('Z-06: vaqt para jadvaliga mos emas — ogohlantirish', () => {
    assert.ok(C.checkLesson(L({ start: '14:30', end: '15:50' }), [], ctx).warnings.some(x => x.code === 'Z-06'));
    assert.ok(!C.checkLesson(L({}), [], ctx).warnings.some(x => x.code === 'Z-06'));
  });
  test("Z-07: xona sig'imi kiritilmagan — ogohlantirish, sozlamaga havola", () => {
    const w = C.checkLesson(L({ roomId: 3 }), [], ctx).warnings.find(x => x.code === 'Z-07');
    assert.ok(w); assert.equal(w.link, 'settings'); assert.ok(!C.checkLesson(L({ roomId: 3 }), [], ctx).warnings.some(x => x.code === 'Z-04'));
  });
  test("Shakl: davomiylik 15 daqiqa – 5 soat, qadam 5 daqiqa", () => {
    assert.ok(C.validateShape(L({ start: '08:30', end: '08:40' })).length);
    assert.ok(C.validateShape(L({ start: '08:30', end: '13:35' })).length);
    assert.ok(C.validateShape(L({ start: '08:32', end: '09:50' })).length);
    assert.equal(C.validateShape(L({ start: '08:30', end: '13:30' })).length, 0);
  });
});

// ---------------------------------------------------------------- Import
describe('Import (B-ilova CSV)', () => {
  let file, store;
  before(() => { file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tt-')), 'imp.db'); store = makeStore(new DatabaseSync(file)); });
  test('Sonlar TZ bilan mos: 74 yozuv, 218 dars, kunma-kun, juftlar 23/5/14, sig\'im 34', () => {
    const rep = runImport(store, CSV);
    assert.deepEqual(rep.verify.diffs, []);
    const g = rep.verify.got;
    assert.equal(g.records, 74); assert.equal(g.weekly, 218);
    assert.deepEqual(g.perDay, { 1: 35, 2: 38, 3: 41, 4: 34, 5: 32, 6: 38 });
    assert.deepEqual(g.pairs, { teacher: 23, room: 5, group: 14 });
    assert.equal(g.overCapacity, 34);
    assert.equal(rep.rooms.total, 15); assert.equal(rep.teachers.total, 22);
  });
  test('Qayta ishga tushirilsa takror yozuv yaratilmaydi', () => {
    const rep = runImport(store, CSV);
    for (const k of ['rooms', 'teachers', 'subjects', 'groups', 'lessons']) assert.equal(rep[k].added, 0, k);
    assert.equal(rep.lessons.total, 74); assert.ok(rep.verify.ok);
  });
  test("Ziddiyatli darslar o'chirilmaydi, «tekshirilsin» bilan kiradi; o'qituvchisiz dars — qoralama", () => {
    const ls = store.lessons();
    assert.ok(ls.filter(l => l.status === 'tekshirilsin').length > 0);
    assert.equal(ls.find(l => l.lcupId === '23089').status, 'qoralama'); // 106-107 Marketing
    assert.ok(store.one('SELECT COUNT(*) c FROM tt_tolerated').c > 0);
  });
  test("Guruh, fan va kichik guruh alohida maydonlarda (nom ichida emas)", () => {
    const l = store.lessons().find(x => x.lcupId === '23667');
    assert.equal(l.subgroup, 'A'); assert.equal(l.groupIds.length, 3);
    assert.deepEqual(l.groupIds.map(g => store.one('SELECT code FROM tt_groups WHERE id=?', g).code), ['104', '106', '110']);
  });
});

// ---------------------------------------------------------------- API (haqiqiy server.js orqali)
describe('API va qabul mezonlari', () => {
  let srv, base, dir, adminCookie, store, lcup;
  const MON = '2026-12-21';
  const req = async (method, url, body?, cookie = adminCookie) => {
    const r = await fetch(base + url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const buf = Buffer.from(await r.arrayBuffer());
    let json = null; try { json = JSON.parse(buf.toString()); } catch {}
    return { status: r.status, json, buf, headers: r.headers, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  before(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-api-'));
    const dbFile = path.join(dir, 'app.db');
    store = makeStore(new DatabaseSync(dbFile)); runImport(store, CSV);
    lcup = id => store.lessons().find(l => l.lcupId === String(id));
    Object.assign(process.env, { DB_PATH: dbFile, ADMIN_PHONE: '998900000001', ADMIN_PASSWORD: 'Sinov-parol-1', REQUIRE_PASSWORD: '0', NODE_ENV: 'test' });
    const handler = require('../src/server');
    srv = http.createServer(handler); await new Promise(r => srv.listen(0, r)); base = 'http://127.0.0.1:' + srv.address().port;
    const lg = await req('POST', '/api/login', { phone: '998900000001', password: 'Sinov-parol-1' }, null);
    assert.equal(lg.status, 200); adminCookie = lg.cookie;
  });
  after(() => srv?.close());

  test("Kunlik jadval va pastki qator: kunma-kun LC-UP soniga teng, o'rtacha bandlik 33/36/41/32/31/36%", async () => {
    const want = { 1: [35, 11, 33], 2: [38, 11, 36], 3: [41, 11, 41], 4: [34, 12, 32], 5: [32, 11, 31], 6: [38, 12, 36] };
    for (const d of Object.keys(want)) {
      const r = await req('GET', `/api/schedule?date=${C.addDays(MON, Number(d) - 1)}`);
      assert.equal(r.status, 200);
      assert.deepEqual([r.json.stats.lessons, r.json.stats.busyRooms, r.json.stats.occupancy], want[d], 'kun ' + d);
    }
    const all = await req('GET', '/api/schedule/all');
    assert.equal(all.json.lessons.length, 74); assert.equal(all.json.perms.edit, true);
  });
  test("Ziddiyatlar paneli TZ 2-bo'limdagi barcha misollarni topadi", async () => {
    const list = (await req('GET', '/api/conflicts')).json.filter(c => c.level === 'error');
    const has = (code, day, a, b) => list.some(c => c.code === code && c.day === day && c.lessons.includes(lcup(a).id) && c.lessons.includes(lcup(b).id));
    for (let d = 1; d <= 5; d++) { assert.ok(has('Z-01', d, 23843, 23848), 'Norboyev ' + d); assert.ok(has('Z-01', d, 23830, 23833), 'Qurbonboyev ' + d); }
    assert.ok(has('Z-01', 1, 22541, 23075), 'Abdujalilov Du');
    assert.ok(has('Z-02', 6, 22543, 22545), '15-xona Sha');
    assert.ok(has('Z-03', 6, 22552, 22553) && has('Z-03', 6, 22552, 22555) && has('Z-03', 6, 22553, 22555), '103-guruh Sha');
    for (const d of [3, 5]) assert.ok(has('Z-03', d, 23832, 23830) && has('Z-03', d, 23832, 23833), '2-5-guruh ' + d);
    assert.ok(!list.some(c => c.code === 'Z-03' && c.lessons.includes(lcup(23667).id) && c.lessons.includes(lcup(23683).id)), 'A/B ziddiyat emas');
  });
  test("O'qituvchisi band vaqtga surilsa saqlanmaydi, sababi aniq yoziladi (409)", async () => {
    const l = lcup(23837); // Norboyev, 3-6 Matematika, 13:00–14:20
    const r = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, action: 'move', changes: { start: '09:55', end: '11:15' } });
    assert.equal(r.status, 409); assert.equal(r.json.code, 'CONFLICT');
    assert.ok(r.json.conflicts.some(c => c.code === 'Z-01' && /^Norboyev Ne'matbek Choriyevich Du 09:55–11:15 da 104-106-110-guruhda, 2-qavat 11-xonada band$/.test(c.message)), JSON.stringify(r.json.conflicts.map(c => c.message)));
    assert.equal(lcup(23837).start, '13:00', "o'zgarmadi");
  });
  test('A va B kichik guruh bir vaqtda turli xona va o\'qituvchi bilan saqlanadi; kichik guruhsiz uchinchisi — yo\'q', async () => {
    const S = store.meta(); const g2 = S.groups.find(g => g.code === '2').id; const sub = S.subjects.find(s => s.name === 'Ingliz tili').id;
    const room = n => S.rooms.find(r => r.name === n).id, tch = n => S.teachers.find(t => t.full_name === n).id;
    const mk = (o) => ({ lesson: { groupIds: [g2], subjectId: sub, start: '08:30', end: '09:50', days: [7], studentCount: 12, ...o } });
    const a = await req('POST', '/api/lessons', mk({ subgroup: 'A', roomId: room('2-qavat 9-xona'), teacherId: tch('Zafar Qurbonboyev') }));
    const b = await req('POST', '/api/lessons', mk({ subgroup: 'B', roomId: room('2-qavat 1/10'), teacherId: tch('Gulomova Aziza O\'tkir qizi') }));
    assert.equal(a.status, 201, JSON.stringify(a.json)); assert.equal(b.status, 201, JSON.stringify(b.json));
    const c = await req('POST', '/api/lessons', mk({ subgroup: '', roomId: room('2-qavat 16-xona'), teacherId: tch('Maqsudova Madina') }));
    assert.equal(c.status, 409); assert.equal(c.json.conflicts[0].code, 'Z-03');
  });
  test("30 nafarli guruh 24 o'rinli xonaga qo'yilsa ogohlantirish chiqadi; sabab yozilsa saqlanadi", async () => {
    const S = store.meta(); const g = S.groups.find(x => x.code === '103'); assert.equal(g.student_count, 30);
    const body = { lesson: { groupIds: [g.id], subjectId: S.subjects.find(s => s.name === 'Tarix').id, roomId: S.rooms.find(r => r.name === '2-qavat 14-xona').id, teacherId: S.teachers.find(t => t.full_name === 'Maqsudova Madina').id, start: '13:00', end: '14:20', days: [7] } };
    const r = await req('POST', '/api/lessons', body);
    assert.equal(r.status, 409); assert.equal(r.json.code, 'NEED_REASON'); assert.match(r.json.error, /30 nafar, 2-qavat 14-xona sig'imi 24/);
    const ok = await req('POST', '/api/lessons', { ...body, reason: 'Vaqtincha, katta xona ta\'mirda' });
    assert.equal(ok.status, 201); assert.ok(ok.json.warnings.some(w => w.code === 'Z-04'));
  });
  test('«Toq kunlar»: Du, Chor, Ju darslari ko\'rinadi, kartada kunlari yoziladi', async () => {
    const r = await req('GET', '/api/schedule?mode=odd');
    const want = store.lessons().filter(l => l.days.some(d => [1, 3, 5].includes(d))).length;
    assert.ok(want > 0); assert.equal(r.json.items.length, want);
    assert.ok(r.json.items.every(i => i.shownDays.length && i.shownDays.every(d => [1, 3, 5].includes(d))));
    const even = await req('GET', '/api/schedule?mode=even');
    assert.ok(even.json.items.every(i => i.shownDays.every(d => [2, 4, 6].includes(d))));
  });
  test("«Faqat shu kun» tanlab ko'chirilgan dars boshqa kunlarda o'zgarmaydi", async () => {
    const l = lcup(22531); const before = { ...l }; // 102 Biologiya, Du–Sha 08:30, 16-xona
    const r9 = store.meta().rooms.find(r => r.name === '2-qavat 9-xona').id;
    const r = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, action: 'move', scope: 'day', day: 3, changes: { roomId: r9, start: '08:30', end: '09:50' } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const orig = store.lesson(l.id);
    assert.deepEqual(orig.days, [1, 2, 4, 5, 6]); assert.equal(orig.roomId, before.roomId); assert.equal(orig.start, before.start);
    assert.deepEqual(r.json.created.days, [3]); assert.equal(r.json.created.roomId, r9);
    const wed = await req('GET', `/api/schedule?date=${C.addDays(MON, 2)}`); const tue = await req('GET', `/api/schedule?date=${C.addDays(MON, 1)}`);
    assert.equal(wed.json.items.find(i => i.id === r.json.created.id).roomId, r9);
    assert.equal(tue.json.items.find(i => i.id === l.id).roomId, before.roomId);
    assert.equal(wed.json.stats.lessons, 41); assert.equal(tue.json.stats.lessons, 38);
  });
  test('Ctrl+Z oxirgi ko\'chirishni qaytaradi va bu tarixda ko\'rinadi', async () => {
    const l = lcup(23842); // 4-guruh Ingliz, 13:00–14:20, 15-xona → bo'sh 9-xonaga
    const r9 = store.meta().rooms.find(r => r.name === '2-qavat 9-xona').id;
    const mv = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, action: 'move', changes: { roomId: r9 } });
    assert.equal(mv.status, 200, JSON.stringify(mv.json));
    const un = await req('PATCH', `/api/lessons/${l.id}`, { version: mv.json.lesson.version, action: 'undo', changes: { start: l.start, end: l.end, roomId: l.roomId } });
    assert.equal(un.status, 200); assert.equal(store.lesson(l.id).roomId, l.roomId);
    const h = (await req('GET', `/api/schedule/history?lesson=${l.id}`)).json;
    assert.deepEqual(h.slice(0, 2).map(x => x.action), ['undo', 'move']);
    assert.equal(h[0].new_value.roomId, l.roomId); assert.equal(h[0].old_value.roomId, r9);
  });
  test("Importdagi kesishuvi bor darsni qaytarish (Ctrl+Z) ham ishlaydi", async () => {
    const l = lcup(22541); // Abdujalilov 101 Tarix Du 11:20 — 103 Tarix bilan kesishadi (tekshirilsin)
    assert.equal(l.status, 'tekshirilsin');
    const mv = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, action: 'move', changes: { start: '13:00', end: '14:20', roomId: store.meta().rooms.find(r => r.name === '2-qavat 9-xona').id } });
    assert.equal(mv.status, 200, JSON.stringify(mv.json)); assert.equal(store.lesson(l.id).status, 'faol');
    const back = { start: l.start, end: l.end, roomId: l.roomId };
    const plain = await req('PATCH', `/api/lessons/${l.id}`, { version: mv.json.lesson.version, action: 'move', changes: back });
    assert.equal(plain.status, 409, 'oddiy surish bilan yangi ziddiyat yaratilmaydi');
    const un = await req('PATCH', `/api/lessons/${l.id}`, { version: mv.json.lesson.version, action: 'undo', changes: back });
    assert.equal(un.status, 200, JSON.stringify(un.json)); assert.equal(store.lesson(l.id).status, 'tekshirilsin');
  });
  test('Ikki kishi bitta darsni o\'zgartirsa, ikkinchisiga «dars yangilangan» chiqadi (409 STALE)', async () => {
    const l = lcup(23847);
    const one = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, action: 'edit', changes: { studentCount: 14 } });
    assert.equal(one.status, 200);
    const two = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, action: 'edit', changes: { studentCount: 13 } });
    assert.equal(two.status, 409); assert.equal(two.json.code, 'STALE'); assert.equal(store.lesson(l.id).studentCount, 14);
  });
  test("Bir martalik almashtirish: aniq sanaga boshqa xona; band xonaga — 409", async () => {
    const l = lcup(22533); const date = C.addDays(MON, 3); // 102 Kimyo, Pay 09:55, 15-xona
    const r9 = store.meta().rooms.find(r => r.name === '2-qavat 9-xona').id, r16 = store.meta().rooms.find(r => r.name === '2-qavat 16-xona').id;
    const bad = await req('POST', `/api/lessons/${l.id}/overrides`, { date, roomId: r16, reason: 'Sinov' });
    assert.equal(bad.status, 409);
    const ok = await req('POST', `/api/lessons/${l.id}/overrides`, { date, roomId: r9, reason: "Xona ta'mirda" });
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    const day = await req('GET', `/api/schedule?date=${date}`); assert.equal(day.json.items.find(i => i.id === l.id).roomId, r9);
    const next = await req('GET', `/api/schedule?date=${C.addDays(date, 7)}`); assert.equal(next.json.items.find(i => i.id === l.id).roomId, l.roomId);
  });
  test('Excel fayldagi darslar soni ekrandagi son bilan bir xil (kun, toq kunlar, hafta, filtr)', async () => {
    const teacher = store.meta().teachers.find(t => t.full_name.startsWith('Abdujalilov')).id;
    for (const q of [`date=${MON}`, 'mode=odd', 'mode=week', `date=${C.addDays(MON, 2)}&teacher=${teacher}`, 'mode=week&q=103']) {
      const s = await req('GET', '/api/schedule?' + q); const x = await req('GET', '/api/schedule/export?format=xlsx&' + q);
      assert.equal(x.status, 200); assert.match(x.headers.get('content-type'), /spreadsheetml/);
      const rows = readSheetRows(x.buf).length - 1;
      assert.equal(rows, s.json.stats.lessons, q); assert.equal(Number(x.headers.get('x-rows')), rows);
    }
  });
  test("Bo'sh xona topish va xonalar samaradorligi (sig'imsiz xona faqat o'rin hisobidan chiqadi)", async () => {
    const f = await req('GET', '/api/rooms/free?day=1&start=08:30&end=09:50&seats=35');
    assert.equal(f.status, 200); assert.ok(f.json.free.some(r => r.name === '2-qavat-4 / Zal'));
    assert.ok(!f.json.free.some(r => r.name === '2-qavat 16-xona')); assert.ok(f.json.small.some(r => r.name === '2-qavat 9-xona'));
    const e = await req('GET', `/api/rooms/efficiency?from=${MON}&to=${C.addDays(MON, 5)}`);
    assert.equal(e.status, 200); const az = e.json.rooms.find(r => r.name === 'Aktov. zal 1');
    assert.equal(az.seatPct, null); assert.ok(az.timePct > 0); assert.ok(e.json.total.excluded.includes('Aktov. zal 1'));
    assert.ok(e.json.rooms.find(r => r.name === '2-qavat 9-xona').timePct >= 0);
  });
  test("O'qituvchi hisobi bilan kirganda tahrirlash imkoni yo'q, faqat o'z darslari ko'rinadi", async () => {
    const t = await req('POST', '/api/teachers', { fullname: "Norboyev Ne'matbek Choriyevich", phone: '+998 90 111-22-33', password: 'Oqituvchi-1' });
    assert.equal(t.status, 201);
    const lg = await req('POST', '/api/login', { phone: '901112233', password: 'Oqituvchi-1' }, null); assert.equal(lg.status, 200); assert.equal(lg.json.isTeacher, true);
    const all = await req('GET', '/api/schedule/all', null, lg.cookie);
    assert.equal(all.json.perms.edit, false);
    const nid = store.meta().teachers.find(x => x.full_name.startsWith('Norboyev')).id;
    assert.ok(all.json.lessons.length > 0 && all.json.lessons.every(l => l.teacherId === nid));
    const l = lcup(23843);
    const p = await req('PATCH', `/api/lessons/${l.id}`, { version: l.version, changes: { start: '16:00', end: '17:20' } }, lg.cookie);
    assert.equal(p.status, 403);
    assert.equal((await req('POST', '/api/lessons', { lesson: {} }, lg.cookie)).status, 403);
    assert.equal((await req('DELETE', `/api/lessons/${l.id}`, null, lg.cookie)).status, 403);
    assert.equal((await req('GET', '/api/schedule/history', null, lg.cookie)).status, 403);
    assert.equal((await req('PUT', `/api/schedule/rooms/${l.roomId}`, { capacity: 99 }, lg.cookie)).status, 403);
    const x = await req('GET', '/api/schedule/export?mode=week', null, lg.cookie); assert.equal(x.status, 200);
    assert.equal(readSheetRows(x.buf).length - 1, all.json.lessons.reduce((s, l) => s + l.days.length, 0));
  });
  test("Sozlamalar: sig'im va para vaqtlari administrator tomonidan o'zgaradi, tarixga yoziladi", async () => {
    const room = store.meta().rooms.find(r => r.name === 'Aktov. zal 2');
    const r = await req('PUT', `/api/schedule/rooms/${room.id}`, { capacity: 60 }); assert.equal(r.status, 200); assert.equal(r.json.record.capacity, 60);
    const bad = await req('PUT', `/api/schedule/rooms/${room.id}`, { capacity: -3 }); assert.equal(bad.status, 400);
    const h = (await req('GET', '/api/schedule/history')).json; assert.ok(h.some(x => x.action === 'settings:rooms'));
  });
  test("Jadvalni to'liq tozalash: darslar va LC-UP xonalari o'chadi, xona/o'qituvchi/guruh CRM'dan olinadi", async () => {
    const room = await req('POST', '/api/rooms', { name: '1-xona', capacity: 26 }); assert.equal(room.status, 201);
    const grp = await req('POST', '/api/groups', { name: '101-25' }); assert.equal(grp.status, 201);
    assert.equal((await req('POST', '/api/courses', { name: 'Matematika' })).status, 201);
    assert.equal((await req('POST', '/api/schedule/reset', {})).status, 400, "tasdiq so'zisiz tozalanmaydi");
    const r = await req('POST', '/api/schedule/reset', { confirm: 'TOZALASH' });
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.ok(r.json.before.lessons >= 74);
    const all = (await req('GET', '/api/schedule/all')).json;
    assert.equal(all.source, 'crm'); assert.equal(all.lessons.length, 0); assert.equal(all.conflicts.length, 0);
    assert.deepEqual(all.rooms.filter(x => x.is_active).map(x => [x.name, x.capacity]), [['1-xona', 26]]);
    assert.ok(!all.rooms.some(x => /Aktov|qavat/.test(x.name)), "LC-UP xona va zallari o'chdi");
    assert.ok(all.groups.some(g => g.code === '101-25')); assert.ok(all.teachers.some(x => x.full_name.startsWith('Norboyev') && x.crm_teacher_id));
    assert.equal(store.setting('source'), 'crm');
    // CRM xonasiga yangi dars qo'shiladi
    const sub = all.subjects.find(x => x.name === 'Matematika'); assert.ok(sub && sub.crm_id);
    { const c = await req('POST', '/api/lessons', { lesson: { groupIds: [all.groups.find(g => g.code === '101-25').id], subjectId: sub.id, roomId: all.rooms.find(x => x.name === '1-xona').id, start: '08:30', end: '09:50', days: [1], studentCount: 10 } }); assert.equal(c.status, 201, JSON.stringify(c.json)); }
    const h = (await req('GET', '/api/schedule/history')).json; assert.ok(h.some(x => x.action === 'reset'));
  });
});
