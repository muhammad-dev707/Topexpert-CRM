// Dars jadvali: ma'lumot (/api/schedule/all), holat va sof hisob-kitoblar (eski timetable.js bilan aynan bir xil qoidalar)
export const DS = ['', 'Du', 'Se', 'Chor', 'Pay', 'Ju', 'Sha', 'Ya'];
export const DF = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export const OY = ['', 'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const toMin = (t: unknown) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : NaN; };
export const toHM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const r5 = (m: number) => Math.round(m / 5) * 5;
export const wd = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay() || 7;
export const addD = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const monday = (d: string) => addD(d, 1 - wd(d));
export const ddmm = (d: string) => d.slice(8, 10) + '.' + d.slice(5, 7);
export const overlap = (a: { start: string; end: string }, b: { start: string; end: string }) => toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);
export const tashNowMin = () => { const d = new Date(Date.now() + 5 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const longDate = (d: string) => `${+d.slice(8, 10)}-${OY[+d.slice(5, 7)]}`;
export const PPM = { v: { 15: 1.6, 30: 1.0, 60: 0.7 }, h: { 15: 3.2, 30: 2.0, 60: 1.3 } } as const;
export const LANE = { v: 150, h: 58 }, GUT = { v: 74, h: 170 };
export const ACTIONS: Record<string, string> = { create: "Qo'shildi", move: "Ko'chirildi", resize: 'Davomiylik', edit: 'Tahrirlandi', split: 'Kunga ajratildi', archive: "O'chirildi", restore: 'Tiklandi', undo: 'Bekor qilindi (Ctrl+Z)', redo: 'Qayta bajarildi', override: 'Bir martalik almashtirish', override_delete: "Almashtirish o'chirildi" };
export const BUSY_T: Record<string, string> = { 'Z-01': "O'qituvchi band", 'Z-02': 'Xona band', 'Z-03': 'Guruh band' };

export interface Room { id: number; name: string; floor: number | null; capacity: number | null; is_active: number | boolean }
export interface Teacher { id: number; full_name: string; phone?: string | null; is_active: number | boolean; crm_teacher_id?: number | null }
export interface Subject { id: number; name: string; color?: string }
export interface Group { id: number; code: string; course?: number | null; shift?: number | null; student_count?: number | null }
export interface Period { id?: number; shift: number; number: number; start_time: string; end_time: string }
export interface Override { id: number; lesson_id: number; date: string; teacher_id: number | null; room_id: number | null; start_time: string | null; end_time: string | null; is_cancelled: number | boolean; reason?: string; note?: string }
export interface Lesson {
  id: number; lcupId?: string | null; subjectId: number; teacherId: number | null; roomId: number; subgroup: string; studentCount: number | null;
  start: string; end: string; validFrom: string | null; validTo: string | null; status: string; reason: string | null; version: number;
  groupIds: number[]; days: number[]; passed?: number | null;
}
// Ekrandagi dars (sanaga bog'liq o'zgarishlar bilan)
export interface Item extends Lesson { day?: number; date?: string; override?: Override; cancelled?: boolean; shownDays?: number[]; _lane?: number }
export interface Conflict { level: string; code: string; type: string; day: number; lessons: number[]; message?: string }
export interface Perms { role: string; view: string; edit: boolean; settings: boolean; export: string | false; history: boolean }
export interface TTData {
  rooms: Room[]; teachers: Teacher[]; subjects: Subject[]; groups: Group[]; periods: Period[];
  settings: { term_start: string; term_end: string; work_start: string; work_end: string };
  source: string; lessons: Lesson[]; overrides: Override[]; conflicts: Conflict[]; perms: Perms; today: string; own: number[] | null;
}
export type View = 'day' | 'week' | 'month' | 'sem' | 'odd' | 'even';
export type WkKind = 'group' | 'teacher' | 'room';
export interface Filters { teacher: string; room: string; subject: string; floor: string; shift: string; withLessons: boolean; onlyConflicts: boolean }
export const emptyFilters = (): Filters => ({ teacher: '', room: '', subject: '', floor: '', shift: '', withLessons: false, onlyConflicts: false });

// Holat sahifadan chiqib qaytganda ham saqlanadi (eski modul darajasidagi st kabi)
export const st = { view: 'day' as View, date: '', dir: 'v' as 'v' | 'h', zoom: 30 as 15 | 30 | 60, q: '', f: emptyFilters(), wk: { kind: 'group' as WkKind, id: '' }, mode: 'time' as 'time' | 'para', mPara: 0, _scrolled: false };

export let D: TTData = null as unknown as TTData;
export const M = {
  rooms: new Map<number, Room>(), teachers: new Map<number, Teacher>(), subjects: new Map<number, Subject>(), groups: new Map<number, Group>(),
  les: new Map<number, Lesson>(), err: new Map<number, Set<number>>(), errAll: new Set<number>(),
};

export async function call(method: string, url: string, body?: unknown): Promise<{ status: number; ok: boolean; j: any }> {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { location.hash = '#/login'; throw new Error('401'); }
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, j };
}
export async function reload() {
  const r = await call('GET', '/api/schedule/all'); if (!r.ok) throw new Error(r.j.error || 'Jadval yuklanmadi');
  D = r.j;
  M.rooms = new Map(D.rooms.map(x => [x.id, x])); M.teachers = new Map(D.teachers.map(x => [x.id, x]));
  M.subjects = new Map(D.subjects.map(x => [x.id, x])); M.groups = new Map(D.groups.map(x => [x.id, x]));
  M.les = new Map(D.lessons.map(l => [l.id, l]));
  M.err = new Map(); M.errAll = new Set();
  for (const c of D.conflicts) if (c.level === 'error') { if (!M.err.has(c.day)) M.err.set(c.day, new Set()); c.lessons.forEach(i => { M.err.get(c.day)!.add(i); M.errAll.add(i); }); }
}
export const gCode = (l: { groupIds: number[] }) => l.groupIds.map(g => M.groups.get(g)?.code || '?').join('-');
export const subj = (id: number | null | undefined) => M.subjects.get(id as number)?.name || '?';
export const tName = (id: number | null | undefined) => M.teachers.get(id as number)?.full_name || '';
export const tShort = (id: number | null | undefined) => { const n = tName(id); return n ? n.split(/\s+/).slice(0, 2).join(' ') : ''; };
export const rName = (id: number | null | undefined) => M.rooms.get(id as number)?.name || '?';
export const lessonLabel = (l: Lesson) => `${gCode(l)}-guruh · ${subj(l.subjectId)}${l.subgroup ? ' ' + l.subgroup : ''}`;

export function effectiveOn(date: string): Item[] {
  const w = wd(date); const ov = new Map(D.overrides.filter(o => o.date === date).map(o => [o.lesson_id, o]));
  return D.lessons.filter(l => l.days.includes(w) && (!l.validFrom || l.validFrom <= date) && (!l.validTo || l.validTo >= date)).map(l => {
    const o = ov.get(l.id); return o ? { ...l, override: o, cancelled: !!o.is_cancelled, teacherId: o.teacher_id ?? l.teacherId, roomId: o.room_id ?? l.roomId, start: o.start_time || l.start, end: o.end_time || l.end } : l;
  });
}
export type Params = Record<string, string>;
// Ekrandagi va Excel'dagi tanlov bir xil parametrlar bilan (lib/tt/api.js filterLessons bilan bir xil qoida)
export function params(): Params {
  const p: Params = { mode: ['month', 'sem'].includes(st.view) ? 'week' : st.view, q: st.q.trim(), teacher: st.f.teacher, room: st.f.room, subject: st.f.subject, floor: st.f.floor, shift: st.f.shift, onlyConflicts: st.f.onlyConflicts ? '1' : '' };
  if (st.view === 'day') p.date = st.date;
  if (['week', 'month', 'sem'].includes(st.view) && st.wk.id && D.perms.view !== 'own') p[st.wk.kind] = st.wk.id;
  return p;
}
const shiftOf = (l: Item) => { const s2 = Math.min(...D.periods.filter(p => p.shift === 2).map(p => toMin(p.start_time)), Infinity); return toMin(l.start) >= (s2 === Infinity ? 780 : s2) ? 2 : 1; };
export function pass(l: Item, p: Params) {
  const q = (p.q || '').toLowerCase();
  const text = () => [...l.groupIds.map(g => M.groups.get(g)?.code), subj(l.subjectId), tName(l.teacherId)].join(' ').toLowerCase();
  return (!p.teacher || l.teacherId === +p.teacher) && (!p.room || l.roomId === +p.room) && (!p.subject || l.subjectId === +p.subject) && (!p.group || l.groupIds.includes(+p.group))
    && (!p.floor || String(M.rooms.get(l.roomId)?.floor ?? '-') === p.floor) && (!p.shift || shiftOf(l) === +p.shift) && (!p.onlyConflicts || M.errAll.has(l.id)) && (!q || text().includes(q));
}
export function viewItems(p = params()): Item[] {
  if (st.view === 'day') { const w = wd(st.date); return effectiveOn(st.date).filter(l => pass(l, p)).map(l => ({ ...l, day: w, date: st.date })); }
  if (st.view === 'odd' || st.view === 'even') { const set = st.view === 'odd' ? [1, 3, 5] : [2, 4, 6]; return D.lessons.filter(l => l.days.some(d => set.includes(d)) && pass(l, p)).map(l => ({ ...l, shownDays: l.days.filter(d => set.includes(d)) })); }
  if (st.view === 'month' || st.view === 'sem') { const r = rangeOf(); const out: Item[] = []; for (let d = r.from; d <= r.to; d = addD(d, 1)) { const w = wd(d); for (const l of effectiveOn(d)) if (pass(l, p)) out.push({ ...l, day: w, date: d }); } return out; }
  return D.lessons.filter(l => pass(l, p)).flatMap(l => l.days.map(d => ({ ...l, day: d })));
}
// Oy: 1-kundan oxirgi kungacha. Semestr: sozlamalardagi muddat, bo'lmasa 1-semestr 1-sentabr–31-dekabr, 2-semestr 1-yanvar–30-iyun
export function semOf(d: string) {
  const S = D.settings; if (S.term_start && S.term_end && d >= S.term_start && d <= S.term_end) return { from: S.term_start, to: S.term_end, name: 'Semestr' };
  const y = +d.slice(0, 4), m = +d.slice(5, 7);
  if (m >= 9) return { from: `${y}-09-01`, to: `${y}-12-31`, name: '1-semestr' };
  if (m >= 7) return { from: `${y}-07-01`, to: `${y}-08-31`, name: 'Yozgi davr' };
  return { from: `${y}-01-01`, to: `${y}-06-30`, name: '2-semestr' };
}
export function rangeOf(d = st.date): { from: string; to: string; name?: string } {
  if (st.view === 'month') { const from = d.slice(0, 8) + '01'; const nx = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 1)).toISOString().slice(0, 10); return { from, to: addD(nx, -1) }; }
  return semOf(d);
}
// F-07 (LC-UP hisobi bilan bir xil): darslar, o'quvchilar, band xonalar, o'rtacha bandlik = dars daqiqalari ÷ (faol xonalar × ish vaqti)
export function stats(items: Item[]) {
  const live = items.filter(l => !l.cancelled); const active = D.rooms.filter(r => r.is_active).length || 1;
  const days = live.some(l => l.shownDays) ? 3 : new Set(live.map(l => l.day ?? 0)).size || 1; const work = Math.max(1, toMin(D.settings.work_end) - toMin(D.settings.work_start));
  const mins = live.reduce((s, l) => s + (toMin(l.end) - toMin(l.start)) * (l.shownDays ? l.shownDays.length : 1), 0);
  return { lessons: live.length, students: live.reduce((s, l) => s + (Number(l.studentCount) || 0), 0), busyRooms: new Set(live.map(l => l.roomId)).size, rooms: active, occupancy: Math.round(mins / (active * work * days) * 100) };
}
// Ziddiyatlar ekranda ko'rsatilmaydi (foydalanuvchi qarori); yangi ziddiyatli dars baribir saqlanmaydi
export const SHOW_CONFLICTS = false as boolean;
export const isConflict = (it: Item) => SHOW_CONFLICTS && (it.day ? !!M.err.get(it.day)?.has(it.id) : (it.shownDays || it.days).some(d => M.err.get(d)?.has(it.id)));
export const overCap = (it: Item) => { const r = M.rooms.get(it.roomId); return r && r.capacity != null && Number(it.studentCount) > r.capacity ? r.capacity : 0; };

export const narrow = () => window.innerWidth < 700;
export const PER = () => [...D.periods].sort((a, b) => toMin(a.start_time) - toMin(b.start_time));
// Dars qaysi paraga tushadi: eng ko'p ustma-ust tushgani, bo'lmasa boshlanishi eng yaqini
export function paraOf(l: { start: string; end: string }): Period {
  const s = toMin(l.start), e = toMin(l.end); let best: Period | null = null, bv = -Infinity;
  for (const p of PER()) { const a = toMin(p.start_time), b = toMin(p.end_time); const o = Math.min(e, b) - Math.max(s, a); const v = o > 0 ? o : -Math.abs(s - a) - 1; if (v > bv) { bv = v; best = p; } }
  return best || { shift: 1, number: 0, start_time: l.start, end_time: l.end };
}
export function curPara(date = st.date) {
  if (date !== D.today) return null; const n = tashNowMin();
  return PER().find(p => toMin(p.start_time) <= n && n <= toMin(p.end_time)) || null;
}
export const nextPara = () => { const n = tashNowMin(); return curPara(D.today) || PER().find(p => toMin(p.start_time) > n) || PER()[0]; };
export const tipOf = (it: Item) => [lessonLabel(it), tName(it.teacherId) || "O'qituvchi biriktirilmagan", `${it.start}–${it.end}`, rName(it.roomId), `${it.studentCount ?? '?'} o'quvchi`, it.status === 'tekshirilsin' ? 'Holat: tekshirilsin (importdagi kesishuv)' : '', it.override ? `Bir martalik: ${it.override.reason || ''}` : ''].filter(Boolean).join('\n');
export const roomsSorted = () => [...D.rooms].sort((a, b) => (a.floor ?? 99) - (b.floor ?? 99) || a.name.localeCompare(b.name, 'uz', { numeric: true }));
export const showSun = () => D.lessons.some(l => l.days.includes(7));
export const hm = (min: number) => `${Math.floor(min / 60)} soat${min % 60 ? ' ' + (min % 60) + ' daq' : ''}`;

// Treklar: kun — xonalar; haftalik — kunlar. Har trekda ustma-ust darslar yonma-yon (yo'laklar)
export interface Track { key: number; label: string; sub: string; unknown?: boolean; items: Item[]; lanes: number; off: number; size: number }
export function tracksOf(items: Item[]): Track[] {
  let tracks: Track[];
  if (st.view === 'week') {
    const days = [1, 2, 3, 4, 5, 6]; if (items.some(i => i.day === 7)) days.push(7);
    tracks = days.map(d => ({ key: d, label: DF[d], sub: '', items: items.filter(i => i.day === d), lanes: 1, off: 0, size: 0 }));
  } else {
    const p = params();
    let rooms = D.rooms.filter(r => r.is_active || items.some(i => i.roomId === r.id));
    if (p.room) rooms = rooms.filter(r => r.id === +p.room);
    if (p.floor) rooms = rooms.filter(r => String(r.floor ?? '-') === p.floor);
    if (st.f.withLessons) rooms = rooms.filter(r => items.some(i => i.roomId === r.id));
    rooms.sort((a, b) => (a.floor ?? 99) - (b.floor ?? 99) || a.name.localeCompare(b.name, 'uz', { numeric: true }));
    tracks = rooms.map(r => ({ key: r.id, label: r.name, sub: r.capacity == null ? "sig'im noma'lum" : r.capacity + " o'rin", unknown: r.capacity == null, items: items.filter(i => i.roomId === r.id), lanes: 1, off: 0, size: 0 }));
  }
  for (const t of tracks) {
    const ends: number[] = []; t.items.sort((a, b) => toMin(a.start) - toMin(b.start) || a.id - b.id);
    for (const it of t.items) { let k = ends.findIndex(e => e <= toMin(it.start)); if (k < 0) { k = ends.length; ends.push(0); } ends[k] = toMin(it.end); it._lane = k; }
    t.lanes = Math.max(1, ends.length);
  }
  return tracks;
}
