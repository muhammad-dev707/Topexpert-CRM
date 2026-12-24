// Ko'prik: hali React'ga o'tmagan umumiy qismlar (legacy/core.js) — kesh, API, hisob-kitob yordamchilari.
// React sahifalar ular bilan faqat shu fayl orqali, turlari bilan ishlaydi. core.js React'ga o'tgach shu fayl almashtiriladi.
import * as core from '../legacy/core.js';
import { ICONS as RAW_ICONS } from '../legacy/icons.js';
import type { BaseRecord, ClassSubject, DataCache, Enrollment } from './types';

export interface CurrentUser {
  id: number;
  fullname: string;
  isTeacher?: boolean;
  branches?: { id: string; name: string }[];
}

interface LegacyCore {
  DAYS: string[];
  S: { data: DataCache; user: CurrentUser | null; loadedAt?: number };
  by<T extends BaseRecord = BaseRecord>(col: string, id: number | string | undefined): T | undefined;
  nameOf(col: string, id: number | string | undefined, key?: string): string;
  save<T extends BaseRecord = BaseRecord>(col: string, obj: Record<string, unknown>): Promise<T>;
  archive(col: string, id: number | string): Promise<void>;
  api<T = unknown>(url: string, method?: string, body?: unknown): Promise<T>;
  money(n: unknown): string;
  fdate(d: unknown): string;
  todayISO(): string;
  branchList(): string[];
  teacherGroupIds(teacherId: number): Set<number>;
  teacherWeight(teacherId: number, groupId: number | undefined): number;
  groupSubjects(groupId: number): ClassSubject[];
  groupStudents(groupId: number): (Enrollment & { student?: BaseRecord })[];
  studentStatus(studentId: number, rec?: BaseRecord): string;
}

const C = core as unknown as LegacyCore;

export const store = C.S;
export const { DAYS, by, nameOf, save, archive, api, money, fdate, todayISO, branchList, teacherGroupIds, teacherWeight, groupSubjects, groupStudents, studentStatus } = C;

export const ICONS = RAW_ICONS as Record<string, string>;

// Hali eski ko'rinishdagi umumiy oynalar (Xodimlar, Lidlar, Sertifikatlar bilan umumiy) — o'sha bo'limlar ko'chirilganda almashtiriladi
import { toast as legacyToast, editModal as legacyEditModal } from '../legacy/core.js';
import { viewFile as legacyViewFile } from '../legacy/certificates.js';
import type { FileRef } from './types';

type FieldDef = Record<string, unknown>;

export const toast = legacyToast as unknown as (msg: string, type?: '' | 'ok' | 'err') => void;
export const editModal = legacyEditModal as unknown as (opts: {
  col: string;
  title?: string;
  fields: FieldDef[];
  rec?: Record<string, unknown>;
  size?: 'sm' | 'lg' | '';
  transform?: (d: Record<string, unknown>, rec: Record<string, unknown>) => Record<string, unknown> | void;
  after?: (saved: BaseRecord) => unknown;
}) => void;
// SMS jo'natish oynasi endi React'da (Marketing → SMS → jo'natish)
export { smsModal } from '@/features/marketing/sms/send/SmsSendModal';
export const viewFile = legacyViewFile as unknown as (file: FileRef | null | undefined, title: string, fallbackName?: string) => Promise<void>;

// Moliya bo'limi ishlatadigan eski yordamchilar: server amallari, to'lov oynasi (legacy/actions.js — boshqa bo'lim bilan umumiy)
import { op as legacyOp, esc as legacyEsc, som as legacySom, addDays as legacyAddDays, inRange as legacyInRange, MONTHS as legacyMonths } from '../legacy/core.js';
import { payModal as legacyPayModal, revertPayment as legacyRevertPayment } from '../legacy/actions.js';

export const op = legacyOp as unknown as <T = { changed?: Record<string, BaseRecord[]>; count?: number }>(name: string, body: Record<string, unknown>) => Promise<T>;
export const esc = legacyEsc as unknown as (s: unknown) => string;
export const som = legacySom as unknown as (n: unknown) => string;
export const addDays = legacyAddDays as unknown as (d: string, n: number) => string;
export const inRange = legacyInRange as unknown as (d: unknown, from: string, to: string) => boolean;
export const MONTHS = legacyMonths as unknown as string[];
export const payModal = legacyPayModal as unknown as (opts?: { studentId?: number; groupId?: number; after?: () => unknown }) => void;
export const revertPayment = legacyRevertPayment as unknown as (p: BaseRecord) => Promise<void>;
