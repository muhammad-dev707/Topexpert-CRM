// Backend uchun umumiy turlar.
import type { DatabaseSync } from 'node:sqlite';

// Bazadagi yozuv (records jadvalidagi JSON maydonlari + id). Kolleksiyalar sxemasiz, shuning uchun maydonlar erkin.
export type Rec = Record<string, any>;

// Tayyorlangan SQL so'rovi (node:sqlite StatementSync ning bizga kerakli qismi)
export interface Stmt {
  run(...params: any[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  get(...params: any[]): Rec | undefined;
  all(...params: any[]): Rec[];
}

// records jadvali uchun so'rovlar to'plami (server.ts → makeQ)
export type Queries = Record<'list' | 'get' | 'ins' | 'upd' | 'arch' | 'rest' | 'del' | 'count' | 'all', Stmt>;

// Filial konteksti: har filialning o'z bazasi va so'rovlari bor
export interface BranchCtx {
  id: string;
  name: string | null;
  db: DatabaseSync;
  q: Queries;
  lastBill: number;
  [extra: string]: any; // TT, TT_STORE, PAY — kerak bo'lganda yaratiladi
}
