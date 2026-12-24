// Boshqa bo'limlarning oynalari (to'lov, chegirma, guruhga qo'shish, shartnoma, sertifikat, dam olish) — bitta joydan, O'quv bo'limi turlari bilan
import * as Pay from '@/pages/Finance/Payments/modals';
import * as Disc from '@/pages/Finance/Discounts';
import * as Enr from '@/pages/Education/Groups/Enrollment';
import * as K from '@/pages/Finance/Contracts';
import * as Z from '@/pages/Education/Certificates';
import * as Fin from '@/pages/Finance';
import { holidayModal as hm } from '@/pages/Education/Schedule/Holidays/HolidayModal';
import type { Rec } from './core';

type After = () => unknown;
const loose = <T,>(f: unknown) => f as T;

export const payModal = loose<(o: { studentId?: number; groupId?: number; after?: After }) => void>(Pay.payModal);
export const revertPayment = loose<(p: Rec | undefined) => Promise<void>>(Pay.revertPayment);
export const discountModal = loose<(o: { studentId?: number; groupId?: number; after?: After }) => void>(Disc.discountModal);
export const addToGroupModal = loose<(o: { studentId?: number; groupId?: number; status?: string; after?: After }) => void>(Enr.addToGroupModal);
export const removeFromGroup = loose<(enr: Rec | undefined, after?: After) => void>(Enr.removeFromGroup);
export const contractModal = loose<(o: { studentId: number; groupId: number; title?: string; onSave?: (c: Rec) => unknown; after?: After }) => void>(K.contractModal);
export const contractEditModal = loose<(c: Rec | undefined, after?: After) => void>(K.contractEditModal);
export const printContract = loose<(c: Rec | undefined) => void>(K.printContract);
export const certificateModal = loose<(o: { studentId?: number; certificate?: Rec; after?: After }) => void>(Z.certificateModal);
export const viewCertificate = loose<(c: Rec | undefined) => Promise<void>>(Z.viewCertificate);
export const salaryCats = loose<() => { value: string; label: string }[]>(Fin.salaryCats);
export const catName = loose<(c: string) => string>(Fin.catName);
export const holidayModal = loose<(after?: After, o?: { groupId?: number | null; date?: string }) => unknown>(hm);
