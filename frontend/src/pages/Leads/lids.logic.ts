// Lidlar: forma maydonlari, filtr, bo'limlar tartibi va liddan talaba yaratish (eski lids.js bilan aynan bir xil qoidalar)
import { save, store } from '@/services/store';
import type { FieldDef } from '@/components/common/form/fields';
import type { BaseRecord, Lid, Stage } from '@/utils/types';

export const lidFields = (): FieldDef[] => [
  { key: 'name', label: 'Ism-familiya', required: true },
  { key: 'phone', label: 'Telefon raqam', type: 'tel', required: true },
  { key: 'directionId', label: "Yo'nalish", type: 'select', ref: 'directions' },
  { key: 'source', label: 'Manba', type: 'select', options: ['Instagram', 'Telegram', 'Tavsiya', 'Sayt', "Qo'ng'iroq", 'Boshqa'] },
  { key: 'stageId', label: "Bo'lim", type: 'select', ref: 'stages' },
  { key: 'assigneeId', label: "Mas'ul xodim", type: 'select', ref: 'workers', refLabel: 'fullname' },
  { key: 'tags', label: 'Teglar', type: 'multi', ref: 'tags', filter: t => t.type === 'Lid' },
  { key: 'note', label: 'Izoh', type: 'textarea' },
];

export interface LidFilter {
  q: string;
  course: string;
  assignee: string;
}

export const sortedStages = (): Stage[] => store.data.stages.slice().sort((a, b) => a.order - b.order);

export function filterLids(f: LidFilter): Lid[] {
  let list = store.data.lids;
  if (f.q) { const q = f.q.toLowerCase(); list = list.filter(l => (l.name + (l.phone || '')).toLowerCase().includes(q)); }
  if (f.course) list = list.filter(l => String(l.directionId) === f.course);
  if (f.assignee) list = list.filter(l => String(l.assigneeId) === f.assignee);
  return list;
}

// Bo'limdagi lidlar: oxirgi ko'chirilgan birinchi
export const stageLids = (list: Lid[], stageId: number) =>
  list.filter(l => l.stageId === stageId).sort((a, b) => String(b.stageChangedAt).localeCompare(String(a.stageChangedAt)));

// 25 kundan ortiq bir bo'limda turib qolgan lid (birinchi va oxirgi ikki bo'limdan tashqari) — qizil
export function isStale(l: Lid, index: number, stageCount: number) {
  const days = Math.floor((Date.now() - new Date(l.stageChangedAt || l.createdAt || '').getTime()) / 864e5);
  return days > 25 && index > 0 && index < stageCount - 2;
}

export const nowISO = () => new Date().toISOString();

// Lidni boshqa bo'limga ko'chirish
export const moveLid = (lid: Lid, stageId: number, extra: Record<string, unknown> = {}) =>
  save('lids', { ...lid, ...extra, stageId, stageChangedAt: nowISO() });

// Liddan talaba: bir lid faqat bir marta talabaga aylanadi (qayta bosilsa mavjud talaba olinadi)
export const lidStudentOf = (lid: Lid) => store.data.students?.find(x => x.fromLid === lid.id);

export function createLidStudent(lid: Lid): Promise<BaseRecord> {
  return save('students', {
    fullname: lid.name, phone: lid.phone, gender: lid.gender || '', pinfl: lid.pinfl || '', passport: lid.passport || '', birthDate: lid.birthDate || '',
    parentPhone: lid.parentPhone || '', motherPhone: lid.motherPhone || '', directionId: lid.directionId || null, tags: lid.tags || [],
    balance: 0, coins: 0, crystals: 0, note: lid.note || '', createdAt: nowISO(), fromLid: lid.id,
  });
}
