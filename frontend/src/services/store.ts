// Mahalliy kesh: butun baza bir yo'la olinadi (/api/all) va o'zgarishlar joyida yangilanadi
import type { BaseRecord, DataCache } from '@/shared/types';
import { api } from './api';

export interface Branch {
  id: string | null;
  name: string;
  main?: boolean;
}

export interface CurrentUser {
  id: number;
  fullname: string;
  phone?: string;
  isTeacher?: boolean;
  avatar?: string;
  roleId?: number;
  // b — xodim biriktirilgan filial (bo'sh — asosiy), ceo — asosiy filial CEO'si
  b?: string;
  ceo?: boolean;
  branch?: Branch;
  branches?: Branch[];
}

export const store = {
  data: {} as DataCache,
  arch: null as DataCache | null,
  user: null as CurrentUser | null,
  loadedAt: 0,
};

// Kirishda, sahifa yangilanganda va har 60 soniyada bir marta — boshqa xodimlar o'zgarishlarini ko'rish uchun
export async function load(): Promise<void> {
  store.data = await api<DataCache>('/api/all');
  store.loadedAt = Date.now();
}
export const loadIfStale = async (ms = 60000): Promise<void> => {
  if (!store.data.students || Date.now() - (store.loadedAt || 0) > ms) await load();
};
export async function loadArchive(): Promise<void> {
  store.arch = await api<DataCache>('/api/all?archived=1');
}
// Arxivlangan yozuvlar keshi (loadArchive() to'ldiradi)
export const archived = () => store.arch;

// Server qaytargan yozuvni joyiga qo'yadi (butun bazani qayta yuklamasdan)
export function putLocal(col: string, rec: (BaseRecord & { _archived?: boolean }) | null | undefined): void {
  if (!rec || rec.id == null) return;
  const arr = store.data[col] || (store.data[col] = []);
  const i = arr.findIndex(x => x.id === rec.id);
  if (rec._archived) {
    if (i >= 0) arr.splice(i, 1);
    return;
  }
  if (i >= 0) arr[i] = rec;
  else arr.push(rec);
}
export const dropLocal = (col: string, id: number | string): void => {
  const arr = store.data[col] || [];
  const i = arr.findIndex(x => x.id === Number(id));
  if (i >= 0) arr.splice(i, 1);
};

export const by = <T extends BaseRecord = any>(col: string, id: unknown): T | undefined =>
  (store.data[col] || []).find(x => x.id === Number(id)) as T | undefined;
export const nameOf = (col: string, id: unknown, k = 'name'): string => {
  const r = by<any>(col, id);
  return r ? r[k] || r.fullname || r.name : '—';
};

export const save = async <T extends BaseRecord = any>(col: string, obj: Record<string, any>): Promise<T> => {
  const r = obj.id ? await api<T>(`/api/${col}/${obj.id}`, 'PUT', obj) : await api<T>(`/api/${col}`, 'POST', obj);
  putLocal(col, r);
  return r;
};
export const archive = async (col: string, id: number | string): Promise<void> => {
  await api(`/api/${col}/${id}`, 'DELETE');
  dropLocal(col, id);
};

// Server biznes amallari (to'lov, chegirma, guruhga qo'shish, oylik hisob, tanga) — balansni server hisoblaydi
export async function op<T = any>(name: string, body: Record<string, unknown>): Promise<T> {
  const r = await api<{ changed?: Record<string, BaseRecord[]>; removed?: Record<string, number[]> }>(`/api/ops/${name}`, 'POST', body);
  for (const [col, recs] of Object.entries(r.changed || {})) recs.forEach(x => putLocal(col, x));
  for (const [col, ids] of Object.entries(r.removed || {})) ids.forEach(id => dropLocal(col, id));
  return r as T;
}
