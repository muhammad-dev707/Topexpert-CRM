// Moliya bo'limining umumiy hisob-kitoblari (eski finance.js dagi bilan aynan bir xil)
import { store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import type { BaseRecord } from '@/utils/types';
import type { Money, PayMethod, Transfer } from './finance.types';

// Kassaga qo'yilgan pulmi (aks holda — olingan)
export const isIn = (t: Transfer) => /qo'y|kirim|in/i.test(t.type || '');

// Onlayn to'lov tizimlari
export const ONLINE = /payme|click/i;

export const list = <T extends BaseRecord>(col: string) => (store.data[col] || []) as T[];

export interface KassaBalance {
  m: PayMethod;
  in: number;
  out: number;
}

// Har bir to'lov usuli (kassa) bo'yicha kirim va chiqim; usuli topilmagan yozuvlar birinchi kassaga yoziladi
export function kassaBalances(): KassaBalance[] {
  const types = list<PayMethod>('paymentTypes');
  const res: Record<string, KassaBalance> = {};
  types.forEach(m => (res[m.id] = { m, in: 0, out: 0 }));
  const add = (id: unknown, k: 'in' | 'out', v: unknown) => {
    const r = res[String(id)] || res[String(types[0]?.id)];
    if (r) r[k] += Number(v) || 0;
  };
  list<Money>('payments').forEach(p => add(p.methodId, 'in', p.amount));
  list<Money>('incomes').forEach(p => add(p.methodId, 'in', p.amount));
  list<Money>('expenses').forEach(p => add(p.methodId, 'out', p.amount));
  list<Money>('salaries').forEach(p => add(p.methodId, 'out', p.amount));
  list<Transfer>('transfers').forEach(t => add(t.methodId, isIn(t) ? 'in' : 'out', t.amount));
  return Object.values(res);
}

// Joriy oyning birinchi kuni
export const monthStart = () => todayISO().slice(0, 8) + '01';

// Sana bo'yicha kamayish, teng bo'lsa — yangi yozuv oldin
export const byDateDesc = <T extends { date?: string; id: number }>(a: T, b: T) =>
  String(b.date).localeCompare(String(a.date)) || b.id - a.id;
