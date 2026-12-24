// Ko'prik: hali React'ga o'tmagan umumiy qismlar (legacy/core.js) — kesh, API, hisob-kitob yordamchilari.
// React sahifalar ular bilan faqat shu fayl orqali, turlari bilan ishlaydi. core.js React'ga o'tgach shu fayl almashtiriladi.
import * as core from '../legacy/core.js';
import { ICONS as RAW_ICONS } from '../legacy/icons.js';
import type { BaseRecord, ClassSubject, DataCache, Enrollment, Group } from './types';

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
  // to'lov, chegirma, guruhga qo'shish, tanga — server amallari (kesh o'zi yangilanadi)
  op<T = Record<string, unknown>>(name: string, body: Record<string, unknown>): Promise<T>;
  MONTHS: string[];
  studyMonths(g: Group | undefined): string[];
  semesters(): { from: string; to: string }[];
  currentSem(): number;
  discMonth(studentId: number, groupId: number, month: string): number;
  groupPrice(g: Group | undefined): number;
  groupYearly(g: Group | undefined): number;
  balanceSubgroups(groupId: number): Promise<unknown>;
  studentGroups(studentId: number): (Enrollment & { group: Group })[];
}

const C = core as unknown as LegacyCore;

export const store = C.S;
export const { DAYS, by, nameOf, save, archive, api, money, fdate, todayISO, branchList, teacherGroupIds, teacherWeight, groupSubjects, groupStudents } = C;
export const { op, MONTHS, studyMonths, semesters, currentSem, discMonth, groupPrice, groupYearly, balanceSubgroups, studentGroups } = C;

export const ICONS = RAW_ICONS as Record<string, string>;

// Hali eski ko'rinishdagi umumiy oynalar (Xodimlar, Lidlar, Sertifikatlar bilan umumiy) — o'sha bo'limlar ko'chirilganda almashtiriladi
import { toast as legacyToast, editModal as legacyEditModal } from '../legacy/core.js';
import { smsModal as legacySmsModal } from '../legacy/lids.js';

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
export const smsModal = legacySmsModal as unknown as (targets: { fullname: string; phone?: string }[]) => void;
// Faylni (rasm yoki PDF) oynada ko'rsatish — React'ga ko'chirildi
export { viewFile } from './ui/FileViewer';
