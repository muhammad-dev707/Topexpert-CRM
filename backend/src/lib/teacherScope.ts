// O'qituvchi kabineti: o'qituvchi faqat o'ziga biriktirilgan guruhlar va ularning o'quvchilarini ko'radi.
// Sof funksiyalar (bazaga bog'liq emas) — server ham, avtotestlar ham shu yerdan foydalanadi.
'use strict';

type Rec = Record<string, any>;
type Data = Record<string, Rec[]>;

// O'qituvchiga umuman yuborilmaydigan (yoki o'zi bilan cheklangan) bo'limlardan tashqari — umumiy ma'lumotnomalar
const REFERENCE = new Set(['courses', 'directions', 'rooms', 'holidays', 'settings']);
// Guruh bo'yicha cheklanadigan yozuvlar
const BY_GROUP = new Set(['attendance', 'grades', 'exams', 'classSubjects', 'timetable', 'teacherNotes']);
// O'qituvchi yoza oladigan bo'limlar (faqat o'z guruhlarida)
export const TEACHER_WRITE = new Set(['attendance', 'grades', 'exams', 'teacherNotes']);
// O'qituvchi bajara oladigan amallar (/api/ops)
export const TEACHER_OPS = new Set(['coins', 'teacherTask']);
// O'quvchi kartasidan o'qituvchiga faqat shu maydonlar yuboriladi (moliya, pasport, manzil — yo'q)
const STUDENT_KEEP = ['id', 'fullname', 'phone', 'birth', 'gender', 'father', 'mother', 'parentPhone', 'motherPhone', 'telegram', 'email', 'school', 'course', 'coins', 'crystals', 'avatar', 'photo', 'createdAt', '_archived', '_archivedAt', '_createdAt'];
const ENR_HIDE = ['monthlyPrice', 'yearly', 'chargedMonth', 'discount', 'contractId'];
const SELF_HIDE = ['rate', 'salary', 'workForm'];

const same = (a: any, b: any) => a != null && b != null && Number(a) === Number(b);

// O'qituvchi dars beradigan guruhlar: sinf rahbari (groups.teacherId) yoki fan o'qituvchisi (classSubjects)
export function teacherGroupIds(tid: number, data: Data): Set<number> {
  const s = new Set<number>((data.groups || []).filter(g => same(g.teacherId, tid)).map(g => Number(g.id)));
  for (const x of data.classSubjects || []) if (same(x.teacherId, tid) || (x.split && same(x.teacherIdB, tid))) s.add(Number(x.groupId));
  return s;
}

const omit = (r: Rec, keys: string[]) => { const o = { ...r }; for (const k of keys) delete o[k]; return o; };
const pick = (r: Rec, keys: string[]) => Object.fromEntries(keys.filter(k => k in r).map(k => [k, r[k]]));

// Butun bazadan o'qituvchiga tegishli qismini ajratish
export function scopeForTeacher(tid: number, data: Data): Data {
  const G = teacherGroupIds(tid, data);
  const enr = (data.enrollments || []).filter(e => G.has(Number(e.groupId)));
  const S = new Set(enr.map(e => Number(e.studentId)));
  const out: Data = {};
  for (const col of Object.keys(data)) {
    const rows = data[col] || [];
    if (REFERENCE.has(col)) out[col] = rows;
    else if (col === 'groups') out[col] = rows.filter(g => G.has(Number(g.id))).map(g => omit(g, ['price', 'monthlyPrice']));
    else if (col === 'enrollments') out[col] = enr.map(e => omit(e, ENR_HIDE));
    else if (col === 'students') out[col] = rows.filter(s => S.has(Number(s.id))).map(s => pick(s, STUDENT_KEEP));
    else if (col === 'teachers') out[col] = rows.filter(t => same(t.id, tid)).map(t => omit(t, SELF_HIDE));
    else if (BY_GROUP.has(col)) out[col] = rows.filter(r => G.has(Number(r.groupId)) && (col !== 'teacherNotes' || same(r.teacherId, tid)));
    // Ish haqi: faqat o'zining qatori va guruhlari (boshqa o'qituvchilar, ogohlantirishlar, jami summa — yuborilmaydi)
    else if (col === 'payrolls') out[col] = rows.map(p => ({
      id: p.id, month: p.month, status: p.status, calculatedAt: p.calculatedAt, approvedAt: p.approvedAt, minPct: p.minPct, lateRule: p.lateRule,
      units: (p.units || []).filter((u: Rec) => same(u.teacherId, tid)).map((u: Rec) => omit(u, ['warnings'])),
      teachers: (p.teachers || []).filter((t: Rec) => same(t.teacherId, tid)),
    })).filter(p => p.units.length || p.teachers.length);
    // Rahbariyat bergan vazifalar — faqat shu o'qituvchiga berilganlari
    else if (col === 'tasks') out[col] = rows.filter(r => same(r.teacherId, tid));
    else if (col === 'bonuses' || col === 'workerAttendance') out[col] = rows.filter(r => same(r.teacherId, tid));
    else if (col === 'attUnlocks') out[col] = rows.filter(x => (!x.teacherId || same(x.teacherId, tid)) && (!x.groupId || G.has(Number(x.groupId))));
    else out[col] = [];
  }
  return out;
}

// Yozishdan oldin: yozuv o'qituvchining o'z guruhiga (va shu guruh o'quvchisiga) tegishlimi
export function teacherMayWrite(tid: number, col: string, rec: Rec, data: Data): string | null {
  if (!TEACHER_WRITE.has(col)) return "Bu bo'limni o'zgartirishga ruxsatingiz yo'q";
  const G = teacherGroupIds(tid, data);
  if (!G.has(Number(rec.groupId))) return "Bu guruh sizga biriktirilmagan";
  if (rec.studentId != null && !(data.enrollments || []).some(e => same(e.groupId, rec.groupId) && same(e.studentId, rec.studentId)))
    return "O'quvchi bu guruhda emas";
  if (col === 'teacherNotes' && rec.teacherId != null && !same(rec.teacherId, tid)) return "Boshqa o'qituvchining izohi";
  return null;
}
