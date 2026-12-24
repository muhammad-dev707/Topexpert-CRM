// Ko'prik: boshqa bo'limlarning hali eski ko'rinishdagi oynalari va HTML qaytaradigan yordamchilari (turlari bilan).
// Ular React'ga o'tganda ham nomi va imzosi o'zgarmaydi.
import * as A from '@/legacy/actions.js';
import * as K from '@/legacy/contracts.js';
import * as Z from '@/legacy/certificates.js';
import * as P from '@/legacy/payroll.js';
import * as SC from '@/legacy/schedule.js';
import type { Rec } from './core';

type After = () => unknown;
interface Col { label: string; num?: boolean; render: (r: Rec, i: number) => string }

interface Actions {
  payModal(o: { studentId?: number; groupId?: number; after?: After }): void;
  discountModal(o: { studentId?: number; groupId?: number; after?: After }): void;
  discountCols(o?: { student?: boolean }): Col[];
  bindDiscountDel(root: HTMLElement, after?: After): void;
  addToGroupModal(o: { studentId?: number; groupId?: number; status?: string; after?: After }): void;
  removeFromGroup(enr: Rec | undefined, after?: After): void;
  revertPayment(p: Rec | undefined): Promise<void>;
}
interface Contracts {
  contractsPanel(studentId: number): string;
  contractModal(o: { studentId: number; groupId: number; title?: string; onSave?: (c: Rec) => unknown; after?: After }): void;
  contractEditModal(c: Rec | undefined, after?: After): void;
  printContract(c: Rec | undefined): void;
}
interface Certificates {
  certificateModal(o: { studentId?: number; certificate?: Rec; after?: After }): void;
  viewCertificate(c: Rec | undefined): Promise<void>;
}
interface Payroll {
  salaryCats(): { value: string; label: string }[];
  catName(c: string): string;
}
interface Schedule {
  holidayModal(after?: After, o?: { groupId?: number | null; date?: string }): unknown;
}

export const { payModal, discountModal, discountCols, bindDiscountDel, addToGroupModal, removeFromGroup, revertPayment } = A as unknown as Actions;
export const { contractsPanel, contractModal, contractEditModal, printContract } = K as unknown as Contracts;
export const { certificateModal, viewCertificate } = Z as unknown as Certificates;
export const { salaryCats, catName } = P as unknown as Payroll;
export const { holidayModal } = SC as unknown as Schedule;
