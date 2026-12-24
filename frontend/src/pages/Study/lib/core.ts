// Ko'prik: O'quv bo'limi (talabalar, guruhlar, yo'nalishlar) ishlatadigan legacy/core.js yordamchilari — turlari bilan.
// core.js React'ga o'tgach shu fayl almashtiriladi.
import * as core from '@/legacy/core.js';

// Bazadagi yozuv (maydonlari to'liq yozilmagan)
export type Rec = Record<string, any> & { id: number };

export interface DebtCell { own: number; paid: number; tot: number; fee: number; disc: number }
export interface MonthDebts {
  months: string[];
  cells: Record<string, DebtCell | null>;
  monthly: number;
  paid: number;
  debt: number;
  yearly: number;
  studyMonths: string[];
}
export interface AttState { ok: boolean; until?: number; unlock?: Rec; reason?: string }
export type Enr = Rec & { group?: Rec; student?: Rec };

interface StudyCore {
  MONTHS: string[];
  DAYS: string[];
  STU_ST: Record<string, [string, string]>;
  ENR_LABEL: Record<string, string>;
  ATT_FROM: number;
  ATT_TO: number;
  esc(s: unknown): string;
  money(n: unknown): string;
  som(n: unknown): string;
  fdate(d: unknown): string;
  todayISO(): string;
  sum<T>(a: T[], f?: (x: T) => unknown): number;
  load(): Promise<void>;
  op(name: string, body: Record<string, unknown>): Promise<unknown>;
  groupPrice(g: Rec | undefined): number;
  studyMonths(g: Rec | undefined): string[];
  monthDebts(e: Enr, student: Rec | undefined, months?: string[]): MonthDebts;
  payMonth(p: Rec): string;
  studentGroups(sid: number): (Enr & { group: Rec })[];
  groupStudents(gid: number): (Enr & { student: Rec })[];
  groupSubjects(gid: number): Rec[];
  studentStatus(sid: number, rec?: Rec): string;
  isAcadDebt(s: Rec | undefined): boolean;
  teacherGroupIds(tid: number): Set<number>;
  subOf(enr: Rec, courseId: number): string;
  scoreOf(enr: Rec, courseId: number): number | null;
  thresholdOf(x: Rec | undefined): number;
  levelOf(score: number | null, thr: number): string;
  balanceSubgroups(gid: number, o?: { force?: boolean }): Promise<number | undefined>;
  lessonDates(g: Rec, year: number, month: number, withHolidays?: boolean): string[];
  holidayOn(date: string, gid?: number | null): Rec | undefined;
  subjectWeekly(x: Rec): { n: number; a?: number; b?: number };
  currentSem(): number;
  attState(date: string, gid: number): AttState;
  canUnlockAtt(): boolean;
  activeUnlocks(): Rec[];
  tashNow(): { date: string; min: number };
  tashMs(date: string, min: number): number;
  hms(ms: number): string;
  tableEvents(root: HTMLElement, rerender: () => void): void;
}

const C = core as unknown as StudyCore;

export const {
  MONTHS, DAYS, STU_ST, ENR_LABEL, ATT_FROM, ATT_TO, esc, money, som, fdate, todayISO, sum, load, op,
  groupPrice, studyMonths, monthDebts, payMonth, studentGroups, groupStudents, groupSubjects, studentStatus, isAcadDebt,
  teacherGroupIds, subOf, scoreOf, thresholdOf, levelOf, balanceSubgroups, lessonDates, holidayOn, subjectWeekly,
  currentSem, attState, canUnlockAtt, activeUnlocks, tashNow, tashMs, hms, tableEvents,
} = C;

// «Dek 2026» ko'rinishidagi oy nomi
export const monthName = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
