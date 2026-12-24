// O'quv bo'limi (talabalar, guruhlar, yo'nalishlar) ishlatadigan umumiy yordamchilar — bitta joydan
export { MONTHS, DAYS, STU_ST, ENR_LABEL, ATT_FROM, ATT_TO } from '@/utils/constants';
export { esc, money, som, fdate, todayISO, sum, hms } from '@/utils/formatters';
export { load, op } from '@/services/store';
export {
  groupPrice, studyMonths, monthDebts, payMonth, studentGroups, groupStudents, groupSubjects, studentStatus, isAcadDebt,
  teacherGroupIds, subOf, scoreOf, thresholdOf, levelOf, balanceSubgroups, lessonDates, holidayOn, subjectWeekly,
  currentSem, attState, canUnlockAtt, activeUnlocks, tashNow, tashMs,
  type DebtCell, type MonthDebts, type AttState,
} from '@/utils/helpers';
import { MONTHS } from '@/utils/constants';

// Bazadagi yozuv (maydonlari to'liq yozilmagan)
export type Rec = Record<string, any> & { id: number };
export type Enr = Rec & { group?: Rec; student?: Rec };

// «Dek 2026» ko'rinishidagi oy nomi
export const monthName = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
