// Kontrakt dashboard hisob-kitobi: o'quvchi bo'yicha kontrakt, o'quv yilidagi tushum, qoldiq va bugungi qarz
import { by, nameOf, store } from '@/shared/legacy';
import { sum } from '@/shared/lib/format';
import type { Group } from '@/shared/types';
import { list } from '../../finance.logic';
import type { Pay, Student } from '../../finance.types';

// O'quv yili boshi: shu sanadan keyingi to'lovlar tushum hisoblanadi
const YEAR = '2026-09-01';

export interface ContractRow {
  s: Student;
  g?: Group;
  gname: string;
  dir: string;
  kurs: string | number;
  contract: number;
  t: number;    // tushum
  rest: number; // yillik qoldiq
  debt: number; // bugungi qarz
}

export interface ContractFilter {
  q: string;
  dir: string;
  kurs: string;
  debt: boolean;
}

export const pct = (a: number, b: number) => (b ? a / b : 0);

export function contractRows(): ContractRow[] {
  const paid: Record<number, number> = {};
  list<Pay>('payments').forEach(p => { if (String(p.date || '') >= YEAR) paid[p.studentId] = (paid[p.studentId] || 0) + (Number(p.amount) || 0); });
  const enr: Record<number, Group | undefined> = {};
  store.data.enrollments.forEach(e => { if (!enr[e.studentId]) enr[e.studentId] = by<Group>('groups', e.groupId); });
  return list<Student>('students').map(s => {
    const g = enr[s.id];
    const contract = Number(s.contract) || 0;
    const t = paid[s.id] || 0;
    const debt = Math.max(0, -(Number(s.balance) || 0));
    return { s, g, gname: g ? g.name : '—', dir: g ? nameOf('directions', g.directionId) : s.direction || '—', kurs: (g?.course as string | undefined) || s.course || '', contract, t, rest: contract - t, debt };
  });
}

export function filterRows(all: ContractRow[], st: ContractFilter): ContractRow[] {
  const q = st.q.toLowerCase();
  return all.filter(r =>
    (!q || (r.s.fullname || '').toLowerCase().includes(q) || String(r.s.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§') || r.gname.includes(q))
    && (!st.dir || r.dir === st.dir) && (!st.kurs || String(r.kurs) === st.kurs) && (!st.debt || r.debt > 0));
}

export interface Totals {
  n: number;
  c: number;
  t: number;
  d: number;
  dn: number;
}
export const totals = (rows: ContractRow[]): Totals => ({ n: rows.length, c: sum(rows, r => r.contract), t: sum(rows, r => r.t), d: sum(rows, r => r.debt), dn: rows.filter(r => r.debt > 0).length });

// Guruhlar bo'yicha: «—» (guruhsiz) oxirida, qolganlari raqamli tartibda
export function groupRows(rows: ContractRow[]) {
  const groups: Record<string, ContractRow[]> = {};
  rows.forEach(r => (groups[r.gname] = groups[r.gname] || []).push(r));
  const keys = Object.keys(groups).sort((a, b) => Number(a === '—') - Number(b === '—') || a.localeCompare(b, 'en', { numeric: true }));
  return { groups, keys };
}
