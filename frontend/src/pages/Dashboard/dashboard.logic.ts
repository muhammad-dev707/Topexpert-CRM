// Dashboard hisob-kitoblari (eski dashboard.js bilan aynan bir xil)
import { by, store } from '@/services/store';
import { money, todayISO } from '@/utils/formatters';
import { studentStatus } from '@/utils/helpers';
import { sum } from '@/utils/format';
import type { BaseRecord } from '@/utils/types';
import { teacherStudents } from '@/pages/HR/Teachers';

type Rec = BaseRecord & Record<string, any>;

export function balanceOf(s: Record<string, any>) { return Number(s.balance) || 0; }

export const som = (n: unknown) => money(n) + " so'm";

export const addDays = (d: string, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
export const inRange = (d: unknown, from: string, to: string) => !!d && (!from || String(d).slice(0, 10) >= from) && (!to || String(d).slice(0, 10) <= to);

// Davr: bugun / hafta / oy / dan-gacha. Sahifadan chiqib qaytganda ham eslab qolinadi (sahifa yangilanguncha)
export type PeriodKind = 'today' | 'week' | 'month' | 'custom';
export interface Period { kind: PeriodKind; from: string; to: string }
export const period: Period = { kind: 'month', from: '', to: '' };

export function rangeOf(p: Period): [string, string] {
  const t = todayISO();
  if (p.kind === 'today') return [t, t];
  if (p.kind === 'week') return [addDays(t, -6), t];
  if (p.kind === 'custom' && p.from && p.to) return [p.from, p.to];
  return [t.slice(0, 8) + '01', t];
}

// Kunlar bo'yicha qiymatlar (kichik grafik uchun)
// yozuv sanasi: kiritilgan sana, bo'lmasa yaratilgan vaqt
export const recDate = (x: Rec) => x.date || x.createdAt;
// guruhga qo'shilish sanasi: qo'shilgan sana, o'qish boshlangan sana yoki yozilish yaratilgan vaqt
export const enrDate = (e: Rec) => e.joinedAt || e.startDate || e.createdAt;

export const dayVals = (arr: Rec[], f: (x: Rec) => number = () => 1, dateOf: (x: Rec) => unknown = recDate) => {
  const days: Record<string, number> = {};
  arr.forEach(x => { const d = String(dateOf(x)).slice(0, 10); days[d] = (days[d] || 0) + f(x); });
  return Object.keys(days).sort().map(k => days[k]);
};

export interface BarItem { label: string; value: number; fmt?: string }

export function dashboardStats(from: string, to: string) {
  const D = store.data as unknown as Record<string, Rec[]> & { settings: Rec[] };
  const list = (col: string) => D[col] || [];
  const inR = (x: Rec) => inRange(recDate(x), from, to);
  const pays = list('payments').filter(inR);
  const inc = list('incomes').filter(inR);
  const exp = list('expenses').filter(inR);
  const sal = list('salaries').filter(inR);
  // birinchi to'lov: o'quvchining eng birinchi to'lovi shu davrga tushganlar
  const firstPay: Record<string, Rec> = {};
  list('payments').forEach(p => { const k = String(p.studentId), d = String(recDate(p) || ''); if (!firstPay[k] || d < String(recDate(firstPay[k]) || '')) firstPay[k] = p; });
  const firstPays = Object.values(firstPay).filter(p => p.studentId != null && inR(p));
  const stat: Record<string, number> = {};
  list('students').forEach(s => { const x = studentStatus(s.id); stat[x] = (stat[x] || 0) + 1; });
  const newS = list('students').filter(s => inRange(s.createdAt, from, to));
  const lids = list('lids').filter(l => inRange(l.createdAt, from, to));
  const certs = list('certificates');
  const certificates = certs.filter(c => inRange(c.date || c.issuedAt, from, to) || inRange(c.createdAt, from, to));
  const certStudents = new Set(certificates.map(c => Number(c.studentId))).size;
  const certTotal = new Set(certs.map(c => Number(c.studentId))).size;
  const latestCerts = certs.filter(c => by('students', c.studentId))
    .sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')) || b.id - a.id).slice(0, 8);
  const converted = list('lids').filter(l => (by('stages', l.stageId)?.name as string | undefined)?.includes("to'lov"));
  const convertedNew = converted.filter(l => inRange(l.stageChangedAt || l.createdAt, from, to));
  const conv = list('lids').length ? Math.round(converted.length / list('lids').length * 100) : 0;
  // eng katta yo'qotish bosqichi
  const counts = list('stages').map(s => ({ s, n: list('lids').filter(l => l.stageId === s.id).length }));
  const worst = counts.filter(c => !['Неразобранное', "To'liq to'lov", 'Rad qildi'].includes(c.s.name)).sort((a, b) => b.n - a.n)[0];
  const debtors = list('students').filter(s => balanceOf(s) < 0);
  const amount = (p: Rec) => p.amount;
  // yo'nalishlar bo'yicha guruhlar / o'quvchilar
  const courseG: BarItem[] = list('directions').map(c => ({ label: c.name, value: list('groups').filter(g => g.directionId === c.id).length }))
    .filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 5);
  const courseS: BarItem[] = list('directions').map(c => ({ label: c.name, value: new Set(list('enrollments').filter(e => by('groups', e.groupId)?.directionId === c.id).map(e => e.studentId)).size }))
    .filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 5);
  const teachTop = store.data.teachers.map(t => ({ t, n: teacherStudents(t.id).size })).sort((a, b) => b.n - a.n).slice(0, 3);
  const enrIn = (st: string) => list('enrollments').filter(e => e.status === st && inRange(enrDate(e), from, to));
  const activeEnr = enrIn('Aktiv');
  return {
    pays, firstPays, inc, exp, sal, stat, convertedNew, trialEnr: enrIn('Sinov'), frozenEnr: enrIn('Muzlatilgan'), newS, lids, certificates, certStudents, certTotal, latestCerts, converted, conv, worst, debtors,
    debtSum: sum(debtors, balanceOf),
    paysSum: sum(pays, amount), incSum: sum(inc, amount), expSum: sum(exp, amount), salSum: sum(sal, amount),
    kirim: sum(pays, amount) + sum(inc, amount),
    chiqim: sum(exp, amount) + sum(sal, amount),
    // guruhga qo'shilgan sana bo'lmasa — o'qish boshlangan sana yoki yozilish yaratilgan vaqt
    activated: activeEnr.length,
    // barcha (arxivlanmagan) o'quvchilar — guruhga qo'shilmaganlari ham
    studentTotal: list('students').length,
    activeEnr,
    groupCount: list('groups').length,
    courseG, courseS, teachTop,
    center: String((D.settings[0] || {}).center || 'Topex Texnikum'),
  };
}
