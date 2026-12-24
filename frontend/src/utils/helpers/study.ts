// O'quv bo'limi hisob-kitoblari: guruh va talabalar, fanlar, semestrlar, A/B guruhlar, status, dars kunlari
import { api } from '@/services/api';
import { by, putLocal, store } from '@/services/store';
import { DAYS_JS } from '../constants';
import { todayISO } from '../formatters';

type Rec = Record<string, any>;
type Row = Record<string, any> & { id: number };

export const studentGroups = (sid: number): (Row & { group: Row })[] =>
  (store.data.enrollments as Row[]).filter(e => e.studentId === sid).map(e => ({ ...e, group: by('groups', e.groupId) })).filter(e => e.group) as (Row & { group: Row })[];
export const groupStudents = (gid: number): (Row & { student: Row })[] =>
  ((store.data.enrollments || []) as Row[]).filter(e => e.groupId === gid).map(e => ({ ...e, student: by('students', e.studentId) })).filter(e => e.student) as (Row & { student: Row })[];
export const groupSubjects = (gid: number): Row[] => (store.data.classSubjects || []).filter(x => x.groupId === gid);

// O'qituvchi dars beradigan guruhlar: sinf rahbari yoki fan o'qituvchisi
export const teacherGroupIds = (tid: number): Set<number> => {
  const s = new Set((store.data.groups || []).filter(g => g.teacherId === tid).map(g => g.id));
  (store.data.classSubjects || []).forEach((x: Rec) => {
    if (x.teacherId === tid || (x.split && x.teacherIdB === tid)) s.add(x.groupId);
  });
  return s;
};

// Semestrlar (Sozlamalar yoki standart) — dars jadvali bilan umumiy
const DEF_SEMS = [
  { from: '2026-09-02', to: '2027-01-15' },
  { from: '2027-01-26', to: '2027-06-30' },
  { from: '2027-09-02', to: '2028-01-15' },
  { from: '2028-01-26', to: '2028-06-30' },
];
export const semesters = (): { from: string; to: string }[] => {
  const st: Rec = (store.data.settings || [])[0] || {};
  return st.semesters && st.semesters.length === 4 ? st.semesters : DEF_SEMS;
};
export const currentSem = (t = todayISO()): number => Math.max(1, semesters().findIndex(s => t <= s.to) + 1);

// Guruh fanining haftalik darslari (para) — joriy semestr dars jadvalidan sanaladi. A/B bo'lsa { a, b }
export function subjectWeekly(x: Rec, sem = currentSem()): { n: number; a?: number; b?: number } {
  const recs = (store.data.timetable || []).filter((r: Rec) => !r.date && !r.cancel && r.groupId === x.groupId && r.courseId === x.courseId && (Number(r.sem) || 1) === sem) as Rec[];
  if (!x.split) return { n: recs.length };
  return { n: recs.filter(r => r.sub !== 'B').length, a: recs.filter(r => r.sub !== 'B').length, b: recs.filter(r => r.sub === 'B').length };
}
// Guruh to'lovlaridan o'qituvchi ulushi koeffitsienti (fan soatlari nisbati)
export const teacherWeight = (tid: number, gid: number | undefined): number => {
  const cs = groupSubjects(Number(gid));
  if (!cs.length) return by('groups', gid)?.teacherId === tid ? 1 : 0;
  const H = (x: Rec) => subjectWeekly(x).n || Number(x.hours) || 1;
  const tot = cs.reduce((t, x) => t + H(x), 0);
  const mine = cs.reduce((t, x) => t + (x.split ? H(x) * ((x.teacherId === tid ? 0.5 : 0) + (x.teacherIdB === tid ? 0.5 : 0)) : x.teacherId === tid ? H(x) : 0), 0);
  return mine / tot;
};

// Fan A/B guruhga bo'linadigan bo'lsa — o'quvchi qaysi kichik guruhda ekani
export const subOf = (enr: Rec, courseId: number): string => (enr.sub || {})[courseId] || '';
// Daraja bali (0-100) va chegara: ball >= chegara -> A (kuchli), aks holda B (boshlang'ich)
export const scoreOf = (enr: Rec, courseId: number): number | null => {
  const v = (enr.score || {})[courseId];
  return v === undefined || v === null || v === '' ? null : Number(v);
};
export const thresholdOf = (x: Rec | undefined): number => Number(x?.threshold) || 60;
export const levelOf = (score: number | null, thr: number): string => (score === null ? '' : score >= thr ? 'A' : 'B');
// A/B fanlarda kichik guruhi yo'q o'quvchilarni BALIGA qarab joylaydi; bali yo'qlar "taqsimlanmagan" qoladi
export async function balanceSubgroups(gid: number, { force = false } = {}): Promise<number | undefined> {
  const subs = groupSubjects(gid).filter(x => x.split);
  if (!subs.length) return;
  const ens = store.data.enrollments.filter(e => e.groupId === gid) as Rec[];
  const patch = new Map<number, Rec>();
  for (const x of subs) {
    for (const e of ens) {
      if (!force && subOf(e, x.courseId)) continue;
      const L = levelOf(scoreOf(e, x.courseId), thresholdOf(x));
      if (L && L !== subOf(e, x.courseId)) patch.set(e.id, { ...(patch.get(e.id) || e.sub || {}), [x.courseId]: L });
    }
  }
  for (const [id, sub] of patch) putLocal('enrollments', await api(`/api/enrollments/${id}`, 'PUT', { sub }));
  return patch.size;
}

// Akademik qarzdorlik — o'qishdagi (fan bo'yicha) qarz; moliyaviy balansga BOG'LIQ EMAS
export const isAcadDebt = (s: Rec | undefined): boolean => !!(s && s.acadDebt && (s.acadDebt.courses || []).length);
// Status avtomatik aniqlanadi:
//  arxivda -> Chetlashgan; akademik ta'til buyrug'i bor -> Akademik ta'til;
//  guruhda aktiv -> O'qimoqda; faqat sinovda -> Sinov darsida; aks holda (yangi qo'shilgan) -> Boshqa
export function studentStatus(sid: number, rec?: Rec): string {
  const s: Rec | undefined = rec || by('students', sid);
  if (!s || s._archivedAt || s.archived) return 'Chetlashgan';
  if (s.leave && s.leave.orderNo) return "Akademik ta'til";
  const es = store.data.enrollments.filter(e => e.studentId === sid);
  if (es.some(e => e.status === 'Aktiv')) return "O'qimoqda";
  if (es.some(e => e.status === 'Sinov')) return 'Sinov darsida';
  if (es.some(e => e.status === 'Muzlatilgan')) return "Akademik ta'til";
  return 'Boshqa';
}

// Dam olish / bayram: { name, date, to? } — umumiy (groupId yo'q) yoki faqat bitta guruh uchun. gid berilmasa — faqat umumiylar
export const holidayOn = (date: string, gid: number | string | null = null): Rec | undefined =>
  (store.data.holidays || []).find((h: Rec) => h.date && date >= h.date && date <= (h.to || h.date) && (!h.groupId || (gid != null && Number(h.groupId) === Number(gid))));
// Guruhning oydagi dars kunlari (dam olishlarsiz, agar withHolidays berilmasa)
export function lessonDates(group: Rec, year: number, month: number, withHolidays = false): string[] {
  const out: string[] = [];
  const days: string[] = group.days || [];
  const n = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= n; d++) {
    const dt = new Date(Date.UTC(year, month, d));
    const iso = dt.toISOString().slice(0, 10);
    if (days.includes(DAYS_JS[dt.getUTCDay()]) && (withHolidays || !holidayOn(iso, group.id))) out.push(iso);
  }
  return out;
}
