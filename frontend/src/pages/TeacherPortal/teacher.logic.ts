// O'qituvchi kabineti: hisob-kitoblar (server o'qituvchiga faqat o'z guruhlari ma'lumotini beradi —
// store.data da shu guruhlar, o'quvchilar, davomat va baholar bor). Dars jadvali /api/schedule/all dan olinadi.
import { api } from '@/services/api';
import { archive, by, nameOf, save, store } from '@/services/store';
import { groupStudents, teacherGroupIds } from '@/utils/helpers';

export type Rec = Record<string, any>;

// ---- Sana (Toshkent vaqti, UTC+5 — server davomat vaqtini shu bo'yicha tekshiradi)
export const tashNow = () => new Date(Date.now() + 5 * 3600e3);
export const today = () => tashNow().toISOString().slice(0, 10);
export const nowMin = () => { const d = tashNow(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const addDays = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const weekday = (d: string) => ((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1; // 1 = Dushanba
export const mondayOf = (d: string) => addDays(d, 1 - weekday(d));
export const DAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export const DAY_SHORT = ['', 'Dush', 'Sesh', 'Chor', 'Pay', 'Juma', 'Shan', 'Yak'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const MON_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
export const dayMonth = (d: string) => `${Number(d.slice(8, 10))}-${MONTHS[Number(d.slice(5, 7)) - 1]}`;
export const dayMon = (d: string) => `${Number(d.slice(8, 10))}-${MON_SHORT[Number(d.slice(5, 7)) - 1]}`;
export const toMin = (t: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : NaN; };

// ---- Guruhlar, fanlar, o'quvchilar
export const me = () => store.user!;
export const myGroups = (): Rec[] => {
  const ids = teacherGroupIds(me().id);
  return ((store.data.groups || []) as Rec[]).filter(g => ids.has(g.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'uz', { numeric: true }));
};
export const groupName = (gid: unknown) => nameOf('groups', gid) || '—';
// Guruh nomining qisqa qismi: «101-guruh Laborant | 26/28» → «101-guruh Laborant»
export const groupCode = (gid: unknown) => groupName(gid).split('|')[0].trim();

// O'qituvchining shu guruhdagi fanlari (A/B kichik guruh bilan). Fan biriktirilmagan sinf rahbari — umumiy (fan yo'q)
export interface Subj { key: string; courseId: number | null; L: string; label: string }
export function mySubjects(gid: number): Subj[] {
  const tid = me().id;
  const cs = ((store.data.classSubjects || []) as Rec[]).filter(x => x.groupId === gid);
  const out: Subj[] = [];
  for (const x of cs) {
    const name = nameOf('courses', x.courseId) || 'Fan';
    if (!x.split && x.teacherId === tid) out.push({ key: String(x.courseId), courseId: x.courseId, L: '', label: name });
    if (x.split && x.teacherId === tid) out.push({ key: `${x.courseId}:A`, courseId: x.courseId, L: 'A', label: `${name} (A)` });
    if (x.split && x.teacherIdB === tid) out.push({ key: `${x.courseId}:B`, courseId: x.courseId, L: 'B', label: `${name} (B)` });
  }
  if (!out.length) out.push({ key: 'all', courseId: cs.length === 1 ? cs[0].courseId : null, L: '', label: cs.length === 1 ? nameOf('courses', cs[0].courseId) : 'Umumiy' });
  return out;
}
const subOf = (e: Rec, courseId: number | null) => (courseId != null ? (e.sub || {})[courseId] || '' : '');
// Guruh (va kichik guruh) o'quvchilari, alifbo tartibida
export function studentsOf(gid: number, s?: Subj): Rec[] {
  return groupStudents(gid)
    .filter(e => !s?.L || subOf(e, s.courseId) === s.L)
    .map(e => ({ ...e.student, enr: e }) as Rec)
    .sort((a, b) => String(a.fullname).localeCompare(String(b.fullname), 'uz'));
}
export const myStudentIds = () => new Set(myGroups().flatMap(g => groupStudents(g.id).map(e => e.studentId)));
export const initials = (name: string) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

// ---- Davomat va baholar
const list = (c: string) => ((store.data as unknown as Record<string, Rec[]>)[c] || []);
const subjEq = (r: Rec, s?: Subj) => !s || String(r.subjectId ?? '') === String(s.courseId ?? '');
export const attOf = (gid: number, s?: Subj) => list('attendance').filter(a => a.groupId === gid && subjEq(a, s));
export const gradesOf = (gid: number, s?: Subj) => list('grades').filter(g => g.groupId === gid && subjEq(g, s));
export const isPresent = (a: Rec) => a.status === 'Keldi';
// Davomat foizi: kelganlar / belgilanganlar
export function attPct(rows: Rec[]): number | null {
  const n = rows.filter(a => a.status).length; if (!n) return null;
  return Math.round(rows.filter(isPresent).length / n * 100);
}
export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const fmtAvg = (v: number | null) => (v == null ? '—' : v.toFixed(1).replace('.', ','));
export const fmtPct = (v: number | null) => (v == null ? '—' : `${v}%`);

// O'quvchi ko'rsatkichlari (shu o'qituvchining guruhlarida)
export function studentStats(sid: number, gid?: number) {
  const att = list('attendance').filter(a => a.studentId === sid && (gid == null || a.groupId === gid));
  const gr = list('grades').filter(g => g.studentId === sid && (gid == null || g.groupId === gid));
  const a = avg(gr.map(g => Number(g.grade)).filter(Boolean));
  const absent = att.filter(x => x.status === 'Kelmadi').length;
  return { att, grades: gr, avg: a, attPct: attPct(att), absent, excused: att.filter(x => x.status === 'Sababli').length, late: att.filter(x => x.late).length };
}
// Holat: yordam kerak (o'rtacha < 3 yoki 3+ sababsiz), kuzatuvda (o'rtacha < 3,5 yoki davomat < 85%), yaxshi
export function studentState(st: ReturnType<typeof studentStats>): { label: string; tone: 'ok' | 'warn' | 'bad' | 'default' } {
  if (!st.att.length && !st.grades.length) return { label: "Ma'lumot yo'q", tone: 'default' };
  if ((st.avg != null && st.avg < 3) || st.absent >= 3) return { label: 'Yordam kerak', tone: 'bad' };
  if ((st.avg != null && st.avg < 3.5) || (st.attPct != null && st.attPct < 85)) return { label: 'Kuzatuvda', tone: 'warn' };
  return { label: 'Yaxshi', tone: 'ok' };
}

// Davomat yozish. UI holatlari: Keldi | Kechikdi | Yo'q (sababli/sababsiz).
// Bazada: Keldi, Keldi + late (kechikdi — kelgan hisoblanadi, baho qo'yiladi), Sababli, Kelmadi.
export type Mark = 'Keldi' | 'Kechikdi' | 'Sababli' | 'Kelmadi';
export const markOf = (a?: Rec): Mark | '' => (!a ? '' : a.status === 'Keldi' ? (a.late ? 'Kechikdi' : 'Keldi') : (a.status as Mark));
export async function saveMark(gid: number, s: Subj, sid: number, date: string, m: Mark) {
  const a = attOf(gid, s).find(x => x.studentId === sid && x.date === date);
  if (markOf(a) === m) return;
  const status = m === 'Kechikdi' ? 'Keldi' : m;
  if (status !== 'Keldi') { const g = gradesOf(gid, s).find(x => x.studentId === sid && x.date === date); if (g) await archive('grades', g.id); }
  await save('attendance', { ...(a || { groupId: gid, studentId: sid, date, subjectId: s.courseId, sub: s.L || null }), status, late: m === 'Kechikdi' });
}
export async function saveGrade(gid: number, s: Subj, sid: number, date: string, v: number | null) {
  const g = gradesOf(gid, s).find(x => x.studentId === sid && x.date === date);
  if (g) { if (v == null) await archive('grades', g.id); else await save('grades', { ...g, grade: v }); }
  else if (v != null) await save('grades', { groupId: gid, studentId: sid, subjectId: s.courseId, date, grade: v });
}

// ---- Dars jadvali (/api/schedule/all — server o'qituvchiga faqat o'z darslarini beradi)
export interface Lesson { id: number; date: string; start: string; end: string; para: number | null; groupIds: number[]; subject: string; room: string; cancelled: boolean }
interface TT { lessons: Rec[]; overrides: Rec[]; groups: Rec[]; subjects: Rec[]; rooms: Rec[]; periods: Rec[] }
let ttCache: { at: number; p: Promise<TT> } | null = null;
export function loadTT(): Promise<TT> {
  if (!ttCache || Date.now() - ttCache.at > 60000) {
    ttCache = { at: Date.now(), p: api<TT>('/api/schedule/all').catch(() => ({ lessons: [], overrides: [], groups: [], subjects: [], rooms: [], periods: [] })) };
  }
  return ttCache.p;
}
export function lessonsOn(tt: TT, date: string): Lesson[] {
  const wd = weekday(date);
  const gmap = new Map(tt.groups.map(g => [g.id, g.crm_id]));
  const ov = new Map(tt.overrides.filter(o => o.date === date).map(o => [o.lesson_id, o]));
  return tt.lessons
    .filter(l => (l.days || []).includes(wd) && (!l.validFrom || l.validFrom <= date) && (!l.validTo || l.validTo >= date))
    .map(l => {
      const o = ov.get(l.id) || {};
      const start = o.start_time || l.start, end = o.end_time || l.end;
      const per = tt.periods.find(p => p.start_time === start);
      return {
        id: l.id, date, start, end, para: per ? per.number : null,
        groupIds: (l.groupIds || []).map((g: number) => Number(gmap.get(g))).filter(Boolean),
        subject: tt.subjects.find(s => s.id === l.subjectId)?.name || '',
        room: tt.rooms.find(r => r.id === (o.room_id ?? l.roomId))?.name || '',
        cancelled: !!o.is_cancelled,
      };
    })
    .sort((a, b) => toMin(a.start) - toMin(b.start));
}
export const lessonGroups = (l: Lesson) => l.groupIds.map(groupCode).join(', ') || '—';
// Darsning holati: davomat va baho qo'yilganmi
export function lessonDone(l: Lesson) {
  const att = list('attendance').filter(a => l.groupIds.includes(a.groupId) && a.date === l.date);
  const gr = list('grades').filter(g => l.groupIds.includes(g.groupId) && g.date === l.date);
  return { att: att.length > 0, grade: gr.length > 0 };
}

export const teacherRec = () => by('teachers', me().id) as Rec | undefined;
export const subjectNames = () => [...new Set(myGroups().flatMap(g => mySubjects(g.id).filter(s => s.courseId != null).map(s => nameOf('courses', s.courseId))))].filter(Boolean);

// Jadvalni Excel ochadigan CSV qilib yuklab berish (UTF-8 BOM, «;» ajratuvchi)
export function downloadCsv(name: string, rows: string[][]) {
  const q = (v: string) => (/[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(c => q(String(c ?? ''))).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
