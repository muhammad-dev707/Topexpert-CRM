// Arxiv turlari: kolleksiya, sarlavha va ustunlar (menyudagi «Arxiv» guruhi ARCH_ITEMS dan quriladi)
import { fdate, money } from '@/utils/formatters';
import { nameOf } from '@/services/store';

type Rec = Record<string, any>;
export interface ArchiveKind {
  col: string;
  title: string;
  cols: [label: string, value: (r: Rec) => unknown][];
}

export const ARCH: Record<string, ArchiveKind> = {
  lids: { col: 'lids', title: 'Lidlar arxivi', cols: [['FISH', r => r.name], ['Telefon raqam', r => r.phone], ["Yo'nalish", r => nameOf('directions', r.directionId)], ["Bo'lim", r => nameOf('stages', r.stageId)], ['Yaratilgan vaqti', r => fdate(r._createdAt)], ['Izoh', r => r.note]] },
  student: { col: 'students', title: 'Talabalar arxivi', cols: [['FISH', r => r.fullname], ['Telefon raqam', r => r.phone], ['Balans', r => money(r.balance)]] },
  teachers: { col: 'teachers', title: "O'qituvchilar arxivi", cols: [['FISH', r => r.fullname], ['Telefon', r => r.phone], ['Ish haqi', r => r.salary], ['Maosh turi', r => r.salaryType]] },
  worker: { col: 'workers', title: 'Xodimlar arxivi', cols: [['FISH', r => r.fullname], ['Ish haqi', r => money(r.salary)], ['Maosh turi', r => r.salaryType], ['Lavozim', r => nameOf('roles', r.roleId)]] },
  directions: { col: 'directions', title: "Yo'nalishlar arxivi", cols: [['Nomi', r => r.name], ["O'qish muddati", r => (r.startDate ? `${fdate(r.startDate)} — ${fdate(r.endDate)}` : '')], ["To'lov summasi", r => money(r.price)]] },
  groups: { col: 'groups', title: 'Guruhlar arxivi', cols: [['Nomi', r => r.name], ["Yo'nalish", r => nameOf('directions', r.directionId)], ['Kunlar', r => (r.days || []).join(', ')]] },
  payments: { col: 'payments', title: "To'lovlar arxivi", cols: [['Sana', r => fdate(r.date)], ['FISH', r => nameOf('students', r.studentId, 'fullname')], ['Narx', r => money(r.amount)], ["To'lov usuli", r => nameOf('paymentTypes', r.methodId)], ['Guruh', r => nameOf('groups', r.groupId)]] },
  expenses: { col: 'expenses', title: 'Xarajatlar arxivi', cols: [['Sabab', r => r.reason], ['Tur', r => nameOf('expenseCategories', r.categoryId)], ['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)]] },
  incomes: { col: 'incomes', title: "Qo'shimcha daromadlar arxivi", cols: [['Narx', r => money(r.amount)], ['Sana', r => fdate(r.date)], ['Daromad turi', r => r.product], ['Xaridor', r => r.buyer], ['Izoh', r => r.note]] },
  bonuses: { col: 'bonuses', title: 'Bonuslar arxivi', cols: [['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)], ['Hodim', r => nameOf('workers', r.workerId, 'fullname')], ['Izoh', r => r.note]] },
  salaries: { col: 'salaries', title: 'Ish haqi arxivi', cols: [['Hodim', r => (r.ownerType === 'worker' ? nameOf('workers', r.ownerId, 'fullname') : nameOf('teachers', r.ownerId, 'fullname'))], ['Sana', r => fdate(r.date)], ['Narx', r => money(r.amount)], ['Izoh', r => r.note]] },
};

export const ARCH_ITEMS: [label: string, kind: string][] = [['Lidlar', 'lids'], ['Talabalar', 'student'], ["O'qituvchilar", 'teachers'], ['Xodimlar', 'worker'], ["Yo'nalishlar", 'directions'], ['Guruhlar', 'groups'], ["To'lovlar", 'payments'], ['Xarajatlar', 'expenses'], ["Qo'shimcha daromadlar", 'incomes'], ['Bonuslar', 'bonuses'], ['Ish haqi', 'salaries']];
