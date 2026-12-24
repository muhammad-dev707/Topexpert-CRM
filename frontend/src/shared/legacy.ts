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
}

const C = core as unknown as LegacyCore;

export const store = C.S;
export const { DAYS, by, nameOf, save, archive, api, money, fdate, todayISO, branchList, teacherGroupIds, teacherWeight, groupSubjects, groupStudents } = C;

export const ICONS = RAW_ICONS as Record<string, string>;

// Hali eski ko'rinishdagi umumiy oynalar (Xodimlar, Lidlar, Sertifikatlar bilan umumiy) — o'sha bo'limlar ko'chirilganda almashtiriladi
import { toast as legacyToast, editModal as legacyEditModal } from '../legacy/core.js';
import { smsModal as legacySmsModal } from '../legacy/lids.js';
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
export const smsModal = legacySmsModal as unknown as (targets: { fullname: string; phone?: string }[]) => void;
export const viewFile = legacyViewFile as unknown as (file: FileRef | null | undefined, title: string, fallbackName?: string) => Promise<void>;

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
