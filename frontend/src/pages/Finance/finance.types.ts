// Moliya bo'limi yozuvlari (server /api/all kolleksiyalari): faqat sahifalar ishlatadigan maydonlar
import type { BaseRecord } from '@/utils/types';

export interface Pay extends BaseRecord {
  studentId: number;
  groupId?: number;
  amount: number;
  methodId?: number;
  date?: string;
  status?: string;
  comment?: string;
  workerId?: number;
  transactionId?: string;
  _createdAt?: string;
}

export interface Money extends BaseRecord {
  amount: number;
  methodId?: number;
  date?: string;
}

export interface Transfer extends Money {
  type?: string;
  reason?: string;
  workerId?: number;
}

export interface Bonus extends Money {
  kind?: string;
  workerId?: number;
  teacherId?: number;
  note?: string;
}

export interface Expense extends Money {
  categoryId?: number;
}

export interface Student extends BaseRecord {
  fullname: string;
  phone?: string;
  balance: number;
  contract?: number | string;
  direction?: string;
  course?: string | number;
  debtNote?: string;
}

export interface PayMethod extends BaseRecord {
  name: string;
}
