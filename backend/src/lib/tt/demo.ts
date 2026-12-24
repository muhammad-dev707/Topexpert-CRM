// Dars jadvaliga demo ma'lumot: mavjud (CRM'dagi) guruhlarga «DEMO · …» fanlar va haftalik darslar.
// Hamma demo darslar lcup_id = 'DEMO-…' bilan belgilanadi — removeDemo() faqat shularni o'chiradi.
'use strict';

const SUBJECTS = [['Kimyo', '#3b82f6'], ['Biologiya', '#10b981'], ['Matematika', '#f59e0b'], ['Informatika', '#8b5cf6'], ['Ingliz tili', '#ef4444'],
  ["Ona tili va adabiyot", '#06b6d4'], ['Fizika', '#ec4899'], ["O'zbekiston tarixi", '#84cc16'], ['Laboratoriya amaliyoti', '#f97316'], ['Jismoniy tarbiya', '#14b8a6']];
const PREFIX = 'DEMO · ';

function seedDemo(store, { tag = 'demo', from = '2026-12-21', to = '2027-06-30', days = [1, 2, 3, 4, 5], perDay = 3 } = {}) {
  return store.tx(() => {
    const subj = SUBJECTS.map(([n, c]) => {
      const name = PREFIX + n; const ex = store.one('SELECT id FROM tt_subjects WHERE name=?', name);
      return ex ? ex.id : Number(store.run('INSERT INTO tt_subjects(name, color) VALUES(?,?)', name, c).lastInsertRowid);
    });
    const groups = store.all('SELECT * FROM tt_groups ORDER BY code');
    const rooms = store.all('SELECT * FROM tt_rooms WHERE is_active=1 ORDER BY id');
    const teachers = store.all('SELECT * FROM tt_teachers WHERE is_active=1 ORDER BY id');
    const periods = store.all('SELECT * FROM tt_periods ORDER BY shift, number');
    if (!groups.length || !rooms.length || !periods.length) throw new Error(`demo uchun yetarli ma'lumot yo'q (guruh ${groups.length}, xona ${rooms.length}, para ${periods.length})`);
    const shifts = [...new Set<any>(periods.map(p => p.shift))];
    // smenasi belgilanmagan guruhlar smenalarga navbat bilan bo'linadi
    const shiftOf = (g, i) => (shifts.includes(g.shift) ? g.shift : shifts[i % shifts.length]);
    // band joylar: mavjud (arxivlanmagan) darslar ham hisobga olinadi — demo ular bilan to'qnashmaydi
    const occ = []; // { d, s, e, room, teacher, groups }
    const mins = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
    for (const l of store.all('SELECT id, room_id, teacher_id, start_time, end_time FROM tt_lessons WHERE archived=0')) {
      const gs = store.all('SELECT group_id g FROM tt_lesson_groups WHERE lesson_id=?', l.id).map(r => r.g);
      for (const r of store.all('SELECT weekday d FROM tt_lesson_days WHERE lesson_id=?', l.id)) occ.push({ d: r.d, s: mins(l.start_time), e: mins(l.end_time), room: l.room_id, teacher: l.teacher_id, groups: gs });
    }
    const clash = (d, p, f) => occ.some(o => o.d === d && o.s < mins(p.end_time) && mins(p.start_time) < o.e && f(o));
    const take = (d, p, room, teacher, gid) => occ.push({ d, s: mins(p.start_time), e: mins(p.end_time), room, teacher, groups: [gid] });
    let added = 0, noTeacher = 0, skipped = 0, n = 0;
    groups.forEach((g, gi) => {
      const ps = periods.filter(p => p.shift === shiftOf(g, gi)).slice(0, perDay);
      for (const d of days) ps.forEach((p, pi) => {
        if (clash(d, p, o => o.groups.includes(g.id))) { skipped++; return; } // guruhning shu vaqtda darsi bor
        const fits = r => !r.capacity || g.student_count == null || r.capacity >= g.student_count; // avval guruh sig'adigan xonalar
        const order = rooms.map((_, j) => rooms[(gi + pi + j) % rooms.length]); const free = r => !clash(d, p, o => o.room === r.id);
        const room = order.find(r => fits(r) && free(r)) || order.find(free);
        if (!room) { skipped++; return; } // bo'sh xona qolmadi — bu para o'tkazib yuboriladi (to'qnashuv bo'lmasin)
        const t = teachers.map((_, j) => teachers[(gi * 3 + pi + d + j) % teachers.length]).find(x => !clash(d, p, o => o.teacher === x.id));
        take(d, p, room.id, t?.id || null, g.id); if (!t) noTeacher++;
        const s = subj[(gi + d * perDay + pi) % subj.length];
        store.insertLesson({ lcupId: `DEMO-${tag}-${++n}`, subjectId: s, teacherId: t?.id || null, roomId: room.id, studentCount: g.student_count ?? null,
          start: p.start_time, end: p.end_time, validFrom: from, validTo: to, status: t ? 'faol' : 'qoralama', reason: 'DEMO', groupIds: [g.id], days: [d] });
        added++;
      });
    });
    store.recomputeStatuses();
    store.audit({ id: 0, name: 'Tizim (TT_DEMO_ONCE)' }, null, 'demo', null, { added, groups: groups.length, subjects: subj.length }, "Demo darslar qo'shildi");
    return { added, groups: groups.length, rooms: rooms.length, teachers: teachers.length, subjects: subj.length, noTeacher, skipped };
  });
}

function removeDemo(store) {
  return store.tx(() => {
    const ids = store.all("SELECT id FROM tt_lessons WHERE lcup_id LIKE 'DEMO-%'").map(r => r.id);
    for (const t of ['tt_lesson_groups', 'tt_lesson_days', 'tt_lesson_overrides']) for (const id of ids) store.run(`DELETE FROM ${t} WHERE lesson_id=?`, id);
    for (const id of ids) store.run('DELETE FROM tt_lessons WHERE id=?', id);
    const used = new Set<any>(store.all('SELECT DISTINCT subject_id s FROM tt_lessons').map(r => r.s));
    let subjects = 0; for (const s of store.all('SELECT id FROM tt_subjects WHERE name LIKE ?', PREFIX + '%')) if (!used.has(s.id)) { store.run('DELETE FROM tt_subjects WHERE id=?', s.id); subjects++; }
    store.recomputeStatuses();
    store.audit({ id: 0, name: 'Tizim (TT_DEMO_REMOVE_ONCE)' }, null, 'demo-remove', { lessons: ids.length }, null, "Demo darslar o'chirildi");
    return { lessons: ids.length, subjects };
  });
}

export { seedDemo, removeDemo, PREFIX };
