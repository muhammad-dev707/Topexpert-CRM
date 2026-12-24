// Dars jadvali moduli — sof mantiq (bazaga bog'liq emas): vaqt, kesishuv, ziddiyat qoidalari Z-01 … Z-07.
// Server ham, import skripti ham, avtotestlar ham shu funksiyalardan foydalanadi.
'use strict';

const DAY_SHORT = ['', 'Du', 'Se', 'Chor', 'Pay', 'Ju', 'Sha', 'Ya'];
const DAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const MIN_DUR = 15, MAX_DUR = 300; // daqiqa (F-13: 15 daqiqadan 5 soatgacha)

const toMin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); if (!m) return NaN; const h = +m[1], mm = +m[2]; return h < 24 && mm < 60 ? h * 60 + mm : NaN; };
const toHM = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
// Ikki dars bir kunda bo'lib, biri ikkinchisi tugashidan oldin boshlansa — kesishadi. Tugagan daqiqada boshlansa — ziddiyat yo'q.
const overlaps = (a, b) => toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);
const commonDays = (a, b) => (a.days || []).filter(d => (b.days || []).includes(d));
const sharedGroups = (a, b) => (a.groupIds || []).filter(g => (b.groupIds || []).includes(g));
// Turli kichik guruh (A va B) — bir guruhning bir vaqtdagi ikki darsi ziddiyat emas
const differentSub = (a, b) => !!(a.subgroup && b.subgroup && a.subgroup !== b.subgroup);
const pairKey = (code, a, b) => `${code}:${Math.min(a, b)}:${Math.max(a, b)}`;

// ---- Nomlar (xabar matni uchun)
const nm = (map, id, k = 'name') => { const r = id == null ? null : map?.get?.(Number(id)); return r ? (r[k] || r.name || r.full_name || '') : ''; };
const groupsLabel = (l, ctx) => (l.groupIds || []).map(g => nm(ctx.groups, g, 'code')).filter(Boolean).join('-') || '?';
const roomLoc = name => /xona$/i.test(name) ? name + 'da' : name + ' xonasida'; // «2-qavat 11-xona» → «2-qavat 11-xonada»
const timeLabel = (l, d) => `${DAY_SHORT[d]} ${l.start}–${l.end}`;

// ---- Tekshiruv: bitta dars (yangi yoki o'zgargan) boshqa darslar ichida
// cand/others: { id, groupIds[], subgroup, teacherId, roomId, subjectId, studentCount, start, end, days[] }
// ctx: { rooms, teachers, groups, subjects: Map(id → yozuv), periods: [{start_time,end_time}], tolerated: Set(pairKey) }
// Natija: errors — saqlanmaydi (Z-01..Z-03), known — importdan qolgan «tekshirilsin» juftlari, warnings — Z-04..Z-07.
function validateShape(c) {
  const e = [];
  const s = toMin(c.start), en = toMin(c.end);
  if (Number.isNaN(s) || Number.isNaN(en)) e.push("Vaqt noto'g'ri (SS:DD ko'rinishida bo'lsin)");
  else {
    const dur = en - s;
    if (dur < MIN_DUR) e.push(`Dars davomiyligi kamida ${MIN_DUR} daqiqa bo'lishi kerak`);
    if (dur > MAX_DUR) e.push(`Dars davomiyligi ${MAX_DUR / 60} soatdan oshmasin`);
    if (s % 5 || en % 5) e.push('Vaqt 5 daqiqa qadam bilan beriladi');
  }
  if (!c.days || !c.days.length) e.push('Kamida bitta kun tanlang');
  else if (c.days.some(d => !(d >= 1 && d <= 7))) e.push("Kun 1–7 oralig'ida bo'lsin");
  if (!c.roomId) e.push('Xona tanlanmagan');
  if (!c.subjectId) e.push('Fan tanlanmagan');
  if (!c.groupIds || !c.groupIds.length) e.push('Kamida bitta guruh tanlang');
  if (c.subgroup && !/^[AB]$/.test(c.subgroup)) e.push('Kichik guruh A yoki B bo\'ladi');
  return e;
}

function checkLesson(cand, others, ctx) {
  const errors = [], known = [], warnings = [];
  const tol = ctx.tolerated || new Set();
  for (const o of others) {
    if (o.id != null && o.id === cand.id) continue;
    if (!overlaps(cand, o)) continue;
    for (const d of commonDays(cand, o)) {
      const hits = [];
      if (cand.teacherId && cand.teacherId === o.teacherId)
        hits.push({ code: 'Z-01', type: 'teacher', message: `${nm(ctx.teachers, o.teacherId, 'full_name')} ${timeLabel(o, d)} da ${groupsLabel(o, ctx)}-guruhda, ${roomLoc(nm(ctx.rooms, o.roomId))} band` });
      if (cand.roomId && cand.roomId === o.roomId)
        hits.push({ code: 'Z-02', type: 'room', message: `${nm(ctx.rooms, o.roomId)} ${timeLabel(o, d)} da ${groupsLabel(o, ctx)}-guruh ${nm(ctx.subjects, o.subjectId)} darsi bilan band` });
      const sg = sharedGroups(cand, o);
      if (sg.length && !differentSub(cand, o))
        hits.push({ code: 'Z-03', type: 'group', message: `${sg.map(g => nm(ctx.groups, g, 'code')).join(', ')}-guruh ${timeLabel(o, d)} da ${nm(ctx.subjects, o.subjectId)} darsida (${roomLoc(nm(ctx.rooms, o.roomId))})` });
      for (const h of hits) {
        const item = { ...h, day: d, otherId: o.id, other: o };
        (cand.id != null && o.id != null && tol.has(pairKey(h.code, cand.id, o.id)) ? known : errors).push(item);
      }
    }
  }
  const room = ctx.rooms?.get?.(Number(cand.roomId));
  if (room) {
    if (room.capacity == null || room.capacity === '') warnings.push({ code: 'Z-07', message: `${room.name} sig'imi kiritilmagan. Sozlamalarda kiriting`, link: 'settings' });
    else if (Number(cand.studentCount) > Number(room.capacity)) warnings.push({ code: 'Z-04', needReason: true, message: `O'quvchilar ${cand.studentCount} nafar, ${room.name} sig'imi ${room.capacity} o'rin` });
  }
  if (!cand.teacherId) warnings.push({ code: 'Z-05', message: "O'qituvchi biriktirilmagan — dars qoralama sifatida saqlanadi" });
  const ps = ctx.periods || [];
  if (ps.length && !(ps.some(p => p.start_time === cand.start) && ps.some(p => p.end_time === cand.end)))
    warnings.push({ code: 'Z-06', message: `${cand.start}–${cand.end} para vaqtlariga mos emas` });
  return { errors, known, warnings };
}

// ---- Barcha kesishgan juftlar (ziddiyatlar paneli va import tekshiruvi uchun)
// Bitta juft bir necha turda sanalishi mumkin (TZ 2-bo'lim). Har kun alohida sanaladi.
function allPairs(lessons) {
  const out = [];
  for (let i = 0; i < lessons.length; i++) for (let j = i + 1; j < lessons.length; j++) {
    const a = lessons[i], b = lessons[j];
    if (!overlaps(a, b)) continue;
    for (const d of commonDays(a, b)) {
      if (a.teacherId && a.teacherId === b.teacherId) out.push({ code: 'Z-01', type: 'teacher', day: d, a: a.id, b: b.id });
      if (a.roomId && a.roomId === b.roomId) out.push({ code: 'Z-02', type: 'room', day: d, a: a.id, b: b.id });
      if (sharedGroups(a, b).length && !differentSub(a, b)) out.push({ code: 'Z-03', type: 'group', day: d, a: a.id, b: b.id });
    }
  }
  return out;
}
// Sig'imdan oshgan darslar (har kun alohida): sig'im noma'lum xonalar hisobga kirmaydi
const overCapacity = (lessons, rooms) => lessons.flatMap(l => { const r = rooms.get(Number(l.roomId)); return r && r.capacity != null && Number(l.studentCount) > Number(r.capacity) ? l.days.map(d => ({ id: l.id, day: d })) : []; });

// ---- Sana: Toshkent vaqti (UTC+5, yozgi vaqt yo'q)
const tashToday = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
const weekdayOf = date => { const g = new Date(date + 'T00:00:00Z').getUTCDay(); return g === 0 ? 7 : g; };
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const mondayOf = d => addDays(d, 1 - weekdayOf(d));

// Sanadagi amaldagi darslar: kun, amal muddati va bir martalik almashtirishlar hisobga olinadi
function effectiveOn(date, lessons, overrides) {
  const wd = weekdayOf(date);
  const ov = new Map<any, any>(overrides.filter(o => o.date === date).map(o => [o.lesson_id, o]));
  return lessons.filter(l => l.days.includes(wd) && (!l.validFrom || l.validFrom <= date) && (!l.validTo || l.validTo >= date)).map(l => {
    const o = ov.get(l.id); if (!o) return l;
    return { ...l, override: o, cancelled: !!o.is_cancelled, teacherId: o.teacher_id ?? l.teacherId, roomId: o.room_id ?? l.roomId, start: o.start_time || l.start, end: o.end_time || l.end };
  });
}

// Kesishgan oraliqlarni birlashtirib band daqiqalarni sanash («ustma-ust darslar bir marta sanaladi»)
function unionMinutes(intervals) {
  const xs = intervals.map(([s, e]) => [s, e]).filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0]);
  let tot = 0, cs = -1, ce = -1;
  for (const [s, e] of xs) { if (s > ce) { if (ce > cs) tot += ce - cs; cs = s; ce = e; } else ce = Math.max(ce, e); }
  if (ce > cs) tot += ce - cs;
  return tot;
}

export { DAY_SHORT, DAY_FULL, MIN_DUR, MAX_DUR, toMin, toHM, overlaps, commonDays, sharedGroups, differentSub, pairKey, validateShape, checkLesson, allPairs, overCapacity, tashToday, weekdayOf, isDate, addDays, mondayOf, effectiveOn, unionMinutes, roomLoc };
