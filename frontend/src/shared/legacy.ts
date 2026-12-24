// Ko'prik: hali React'ga o'tmagan umumiy qismlar (legacy/core.js) — kesh, API, hisob-kitob yordamchilari.
// React sahifalar ular bilan faqat shu fayl orqali, turlari bilan ishlaydi. core.js React'ga o'tgach shu fayl almashtiriladi.
import * as core from '../legacy/core.js';
import { ICONS as RAW_ICONS } from '../legacy/icons.js';
import type { BaseRecord, ClassSubject, DataCache, Enrollment, Group } from './types';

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
  // b — xodim biriktirilgan filial (bo'sh — asosiy), ceo — asosiy filial CEO'si
  b?: string;
  ceo?: boolean;
  branch?: Branch;
  branches?: Branch[];
}

interface LegacyCore {
  DAYS: string[];
  S: { data: DataCache; user: CurrentUser | null; loadedAt?: number };
  by<T extends BaseRecord = BaseRecord>(col: string, id: number | string | undefined): T | undefined;
  nameOf(col: string, id: number | string | undefined, key?: string): string;
  save<T extends BaseRecord = BaseRecord>(col: string, obj: Record<string, unknown>): Promise<T>;
  archive(col: string, id: number | string): Promise<void>;
  api<T = unknown>(url: string, method?: string, body?: unknown): Promise<T>;
  load(): Promise<void>;
  loadIfStale(ms?: number): Promise<void>;
  setHeaderAvatar(): void;
  money(n: unknown): string;
  fdate(d: unknown): string;
  todayISO(): string;
  branchList(): string[];
  teacherGroupIds(teacherId: number): Set<number>;
  teacherWeight(teacherId: number, groupId: number | undefined): number;
  groupSubjects(groupId: number): ClassSubject[];
  groupStudents(groupId: number): (Enrollment & { student?: BaseRecord })[];
  studentStatus(studentId: number, rec?: BaseRecord): string;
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
export const { DAYS, by, nameOf, save, archive, api, money, fdate, todayISO, branchList, teacherGroupIds, teacherWeight, groupSubjects, groupStudents, studentStatus } = C;
export const { studyMonths, semesters, currentSem, discMonth, groupYearly, balanceSubgroups, studentGroups } = C;
export const { loadIfStale } = C;

export const ICONS = RAW_ICONS as Record<string, string>;

// Hali eski ko'rinishdagi umumiy oynalar (Xodimlar, Lidlar, Sertifikatlar bilan umumiy) — o'sha bo'limlar ko'chirilganda almashtiriladi
import { toast as legacyToast, editModal as legacyEditModal } from '../legacy/core.js';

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
// Faylni (rasm yoki PDF) oynada ko'rsatish — React'ga ko'chirildi
export { viewFile } from './ui/FileViewer';

// Moliya bo'limi ishlatadigan eski yordamchilar: server amallari, to'lov oynasi (legacy/actions.js — boshqa bo'lim bilan umumiy)
import { op as legacyOp } from '../legacy/core.js';
import { payModal as legacyPayModal, revertPayment as legacyRevertPayment } from '../legacy/actions.js';

export const op = legacyOp as unknown as <T = { changed?: Record<string, BaseRecord[]>; count?: number }>(name: string, body: Record<string, unknown>) => Promise<T>;
export const payModal = legacyPayModal as unknown as (opts?: { studentId?: number; groupId?: number; after?: () => unknown }) => void;
export const revertPayment = legacyRevertPayment as unknown as (p: BaseRecord) => Promise<void>;

// Hisobotlar, arxiv, profil va moliya jadvali uchun (legacy/core.js) — core.js ko'chirilganda almashtiriladi
const R = core as unknown as {
  esc(s: unknown): string;
  som(n: unknown): string;
  inRange(d: unknown, from?: string, to?: string): boolean;
  addDays(d: string, n: number): string;
  MONTHS: string[];
  groupPrice(g: unknown): number;
  load(): Promise<void>;
  loadArchive(): Promise<void>;
  setHeaderAvatar(): void;
};
export const { esc, som, inRange, addDays, MONTHS, groupPrice, load, loadArchive, setHeaderAvatar } = R;
// Arxivlangan yozuvlar keshi (loadArchive() to'ldiradi)
export const archived = () => (core as unknown as { S: { arch: DataCache | null } }).S.arch;

// Eski dars jadvali (study/schedule) uchun: semestrlar, dam olish kunlari, sana qo'shish, keshni yangilash, A/B guruhlarni tenglash
interface LegacySchedule {
  semesters(): { from: string; to: string }[];
  holidayOn(date: string, gid?: number | string | null): (BaseRecord & { name: string; date: string; to?: string | null; groupId?: number | null }) | undefined;
  addDays(d: string, n: number): string;
  load(): Promise<void>;
  balanceSubgroups(gid: number, opts?: { force?: boolean }): Promise<unknown>;
}
export const { holidayOn } = core as unknown as LegacySchedule;
