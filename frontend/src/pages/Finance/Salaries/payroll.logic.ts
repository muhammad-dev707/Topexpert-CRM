// O'qituvchilar ish haqi — avtomatik hisob natijalari (hisob-kitob serverda, backend/src/payroll.ts), tariflar, hisobotlar.
import { by, store } from '@/services/store';
import { esc, money } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import type { BaseRecord, Role, Teacher } from '@/utils/types';

export const QUAL: Record<string, string> = { diplom_sert: 'Diplom + sertifikat', diplom: 'Faqat diplom', yoq: "Diplom yo'q" };
export const FORMULA: Record<string, string> = { per_student: "O'quvchilar × tarif", per_student_lesson: "O'quvchilar × darslar × tarif" };
const DEFAULT_CATS: [string, string][] = [['spetsial', 'Spetsial fan'], ['oddiy', 'Oddiy fan (3-para)'], ['tarix', 'Tarix'], ['onatili', 'Ona tili']];
const MONTH_UZ = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
export const monthLabel = (m?: string | null) => (m ? `${m.slice(0, 4)}-yil ${MONTH_UZ[Number(m.slice(5, 7)) - 1]}` : '');
export const dt = (s?: string) => (s ? String(s).slice(0, 16).replace('T', ' ') : '—');

export interface PayrollStudent {
  id: number;
  name: string;
  total: number;
  present: number;
  pct: number | null;
  counted: boolean;
  reason: string;
}

export interface PayrollUnit {
  teacherId: number | null;
  teacherName: string;
  qualification?: string;
  groupId: number;
  groupName: string;
  courseId: number;
  courseName: string;
  sub?: string;
  categoryName?: string;
  formula?: string;
  tariffAmount?: number;
  lessons: number;
  total: number;
  counted: number;
  notCounted: number;
  amount: number;
  students: PayrollStudent[];
  warnings: string[];
}

export interface Payroll extends BaseRecord {
  month: string;
  status: 'draft' | 'approved';
  units: PayrollUnit[];
  warnings: string[];
  total: number;
  calculatedAt?: string;
  calculatedBy?: string;
  approvedAt?: string;
  approvedBy?: string;
  // O'qituvchi bo'yicha yakun: kechikish jarimasi, bonus/jarimalar, qo'lga tegadigan summa (server hisoblaydi)
  teachers?: PayrollTeacher[];
  lateRule?: { penalty: number; grace: number };
}

export interface PayrollTeacher {
  teacherId: number | null;
  amount: number;
  lates?: { date: string; start: string; came: string; min: number; fine: number }[];
  lateFine?: number;
  bonus?: number;
  fine?: number;
  net?: number;
}
// O'qituvchining oy yakuni (eski hisoblarda kechikish/bonus yo'q — ish haqining o'zi)
export const adjOf = (p: Payroll | undefined, r: TeacherRow) => {
  const t = (p?.teachers || []).find(x => Number(x.teacherId || 0) === Number(r.teacherId || 0));
  const lateFine = t?.lateFine || 0, bonus = t?.bonus || 0, fine = t?.fine || 0;
  return { lates: t?.lates?.length || 0, lateFine, extra: bonus - fine, net: Math.max(0, r.amount - lateFine - fine + bonus) };
};

export interface Tariff extends BaseRecord {
  category: string;
  categoryName: string;
  qualification: string;
  formula: string;
  amount: number;
  from: string;
  active?: boolean;
}

export interface AuditRow extends BaseRecord {
  at: string;
  by?: string;
  action: string;
  month?: string | null;
  details?: string;
}

// Ruxsat: lavozimida «Ish haqi hisob-kitobi» bo'lgan xodim (o'qituvchi emas). Server ham shu qoidani tekshiradi.
export const canPayroll = () => {
  const u = store.user as (typeof store.user & { roleId?: number }) | null;
  return !!u && !u.isTeacher && ((by<Role & { permissions?: string[] }>('roles', u.roleId)?.permissions) || []).includes('salary');
};

// Fan turlari (Fanlar formasi uchun): tariflardagi turlar + standart turlar
export const salaryCats = () => {
  const m = new Map(DEFAULT_CATS);
  for (const t of (store.data.salaryTariffs || []) as Tariff[]) m.set(t.category, t.categoryName);
  return [...m].map(([value, label]) => ({ value, label }));
};
export const catName = (c: string) => salaryCats().find(x => x.value === c)?.label || '';

export const tariffText = (u: PayrollUnit) => (u.tariffAmount ? `${money(u.tariffAmount)}${u.formula === 'per_student_lesson' ? ' /dars' : ''}` : '—');
export const unitName = (u: PayrollUnit) => `${u.courseName}${u.sub ? ` (${u.sub})` : ''}`;

// O'qituvchi bo'yicha yig'indi (filtrlangan bo'limlardan)
export interface TeacherRow {
  id: number;
  teacherId: number | null;
  name: string;
  qual: string;
  courses: Set<string>;
  cats: Set<string>;
  groups: Set<string>;
  students: number;
  counted: number;
  notCounted: number;
  lessons: number;
  amount: number;
  units: PayrollUnit[];
}
export function teacherRows(units: PayrollUnit[]): TeacherRow[] {
  const m = new Map<number, TeacherRow>();
  for (const u of units) {
    const k = u.teacherId || 0;
    const x = m.get(k) || { id: k, teacherId: u.teacherId, name: u.teacherName, qual: '', courses: new Set(), cats: new Set(), groups: new Set(), students: 0, counted: 0, notCounted: 0, lessons: 0, amount: 0, units: [] };
    if (u.qualification) x.qual = u.qualification;
    x.courses.add(unitName(u)); x.cats.add(u.categoryName || '—'); x.groups.add(u.groupName);
    x.students += u.total; x.counted += u.counted; x.notCounted += u.notCounted; x.lessons += u.lessons; x.amount += u.amount; x.units.push(u);
    m.set(k, x);
  }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export const qualOfTeacher = (t?: Teacher) => (!t ? '' : t.diplomaStatus === 'Bor' ? (t.certificateStatus === 'Bor' ? 'diplom_sert' : 'diplom') : 'yoq');
export const join = (s: Set<string>) => [...s].join(', ');
export const unitTariffs = (r: TeacherRow) => [...new Set(r.units.map(tariffText))].join(', ');

// ---- Hisobot (bir o'qituvchi) — PDF (chop etish oynasi) uchun HTML
export function reportHTML(p: Payroll, tr: TeacherRow) {
  const rowsKV = (u: PayrollUnit): [string, unknown][] => [["O'qituvchi", tr.name], ['Fan', unitName(u)], ['Fan turi', u.categoryName || '—'], ['Malaka darajasi', u.qualification ? QUAL[u.qualification] : '—'], ['Guruh', u.groupName], ["O'tilgan darslar", u.lessons], ["Jami o'quvchilar", u.total], ['Hisobga olinganlar', u.counted], ['Hisobga olinmaganlar', u.notCounted], ['Tarif', tariffText(u) + (u.formula ? ` (${FORMULA[u.formula]})` : '')], ['Jami ish haqi', money(u.amount) + " so'm"]];
  return `<h2>Ish haqi hisoboti — ${esc(monthLabel(p.month))}</h2>
    <p><b>${esc(tr.name)}</b>${tr.teacherId ? ` · Malaka: ${esc(QUAL[qualOfTeacher(by<Teacher>('teachers', tr.teacherId))] || '—')}` : ''} · Holat: ${p.status === 'approved' ? `tasdiqlangan (${esc(p.approvedBy || '')}, ${dt(p.approvedAt)})` : 'qoralama'}</p>
    ${tr.units.map(u => `<h3>${esc(u.groupName)} — ${esc(unitName(u))}</h3>
      <table><tr><th>Ko'rsatkich</th><th>Natija</th></tr>${rowsKV(u).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join('')}</table>
      <table style="margin-top:8px"><tr><th>#</th><th>O'quvchi</th><th>Jami dars</th><th>Kelgan</th><th>Davomat</th><th>Hisob</th></tr>${u.students.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.name)}</td><td>${s.total}</td><td>${s.present}</td><td>${s.pct == null ? '—' : s.pct + '%'}</td><td>${s.counted ? 'Ha' : "Yo'q" + (s.reason ? ' — ' + esc(s.reason) : '')}</td></tr>`).join('')}</table>`).join('')}
    <h3>Oylik umumiy summa: ${money(tr.amount)} so'm</h3>`;
}

// Oylik jadval — PDF uchun HTML
export function payrollHTML(month: string, approved: boolean, tot: number, trs: TeacherRow[]) {
  return `<h2>O'qituvchilar ish haqi — ${esc(monthLabel(month))}</h2><p>Holat: ${approved ? 'tasdiqlangan' : 'qoralama'} · Jami: <b>${money(tot)} so'm</b></p><table><tr><th>#</th><th>O'qituvchi</th><th>Fan</th><th>Fan turi</th><th>Malaka</th><th>Guruhlar</th><th>O'quvchilar</th><th>≥70%</th><th>&lt;70%</th><th>Darslar</th><th>Tarif</th><th>Ish haqi</th></tr>${trs.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(join(r.courses))}</td><td>${esc(join(r.cats))}</td><td>${esc(QUAL[r.qual] || '—')}</td><td>${esc(join(r.groups))}</td><td>${r.students}</td><td>${r.counted}</td><td>${r.notCounted}</td><td>${r.lessons}</td><td>${unitTariffs(r)}</td><td>${money(r.amount)}</td></tr>`).join('')}<tr><th colspan="11" style="text-align:right">Oylik umumiy summa</th><th>${money(tot)}</th></tr></table>`;
}

export function printReport(title: string, html: string) {
  const w = window.open('', '_blank');
  if (!w) return toast("Brauzer yangi oynani blokladi — bu sayt uchun pop-up'larga ruxsat bering", 'err');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px;color:#111}h2{margin:0 0 6px}h3{margin:18px 0 6px;font-size:14px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:4px 6px;text-align:left}th{background:#eee}@media print{h3{break-after:avoid}}</style></head><body>${html}</body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 200);
}

// ---- Excel (CSV) ustunlari
interface StudentLine { month: string; u: PayrollUnit; s: PayrollStudent }
interface UnitLine { month: string; u: PayrollUnit }
export const studentCSVCols = [
  { label: 'Oy', csv: (r: StudentLine) => r.month }, { label: "O'qituvchi", csv: (r: StudentLine) => r.u.teacherName }, { label: 'Guruh', csv: (r: StudentLine) => r.u.groupName }, { label: 'Fan', csv: (r: StudentLine) => unitName(r.u) },
  { label: 'Fan turi', csv: (r: StudentLine) => r.u.categoryName }, { label: "O'quvchi", csv: (r: StudentLine) => r.s.name }, { label: 'Jami dars', csv: (r: StudentLine) => r.s.total }, { label: 'Kelgan', csv: (r: StudentLine) => r.s.present },
  { label: 'Davomat %', csv: (r: StudentLine) => r.s.pct ?? '' }, { label: 'Hisobga olindi', csv: (r: StudentLine) => (r.s.counted ? 'Ha' : "Yo'q") }, { label: 'Sabab', csv: (r: StudentLine) => r.s.reason },
];
export const unitCSVCols = [
  { label: 'Oy', csv: (r: UnitLine) => r.month }, { label: "O'qituvchi", csv: (r: UnitLine) => r.u.teacherName }, { label: 'Fan', csv: (r: UnitLine) => unitName(r.u) }, { label: 'Fan turi', csv: (r: UnitLine) => r.u.categoryName },
  { label: 'Malaka', csv: (r: UnitLine) => QUAL[r.u.qualification || ''] || '' }, { label: 'Guruh', csv: (r: UnitLine) => r.u.groupName }, { label: "O'tilgan darslar", csv: (r: UnitLine) => r.u.lessons },
  { label: "Jami o'quvchilar", csv: (r: UnitLine) => r.u.total }, { label: 'Hisobga olinganlar (>=70%)', csv: (r: UnitLine) => r.u.counted }, { label: 'Hisobga olinmaganlar (<70%)', csv: (r: UnitLine) => r.u.notCounted },
  { label: 'Tarif', csv: (r: UnitLine) => r.u.tariffAmount }, { label: 'Formula', csv: (r: UnitLine) => FORMULA[r.u.formula || ''] || '' }, { label: 'Ish haqi', csv: (r: UnitLine) => r.u.amount },
];
