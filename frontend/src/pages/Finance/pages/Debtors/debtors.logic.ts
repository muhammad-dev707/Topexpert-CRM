// Qarzdorlar: manfiy balansli talabalar va ism bo'yicha qidiruv (kirill / lotin, apostrofsiz)
import { by, store } from '@/shared/legacy';
import type { Group } from '@/shared/types';
import { list } from '../../finance.logic';
import type { Student } from '../../finance.types';

export interface Debtor extends Student {
  _g: Group[];
}

export const normalizeSearch = (value: unknown): string => {
  const normalized = String(value || '').toLowerCase().replace(/\u0301/g, '').replace(/['’`ʼ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
  return normalized
    .replace(/[ў]/g, 'o').replace(/[қ]/g, 'q').replace(/[ғ]/g, 'g').replace(/[ҳ]/g, 'h')
    .replace(/а/g, 'a').replace(/б/g, 'b').replace(/в/g, 'v').replace(/г/g, 'g').replace(/д/g, 'd')
    .replace(/е/g, 'e').replace(/ё/g, 'yo').replace(/ж/g, 'j').replace(/з/g, 'z').replace(/и/g, 'i')
    .replace(/й/g, 'y').replace(/к/g, 'k').replace(/л/g, 'l').replace(/м/g, 'm').replace(/н/g, 'n')
    .replace(/о/g, 'o').replace(/п/g, 'p').replace(/р/g, 'r').replace(/с/g, 's').replace(/т/g, 't')
    .replace(/у/g, 'u').replace(/ф/g, 'f').replace(/х/g, 'h').replace(/ц/g, 'ts').replace(/ч/g, 'ch')
    .replace(/ш/g, 'sh').replace(/щ/g, 'sh').replace(/ы/g, 'i').replace(/э/g, 'e').replace(/ю/g, 'yu').replace(/я/g, 'ya');
};

// Eng katta qarz birinchi; har biriga guruhlari qo'shiladi; so'z bo'yicha qidiruv (hamma so'z ismda bo'lishi kerak)
export function debtorRows(q: string): Debtor[] {
  let rows = list<Student>('students')
    .filter(s => s.balance < 0)
    .map(s => ({ ...s, _g: store.data.enrollments.filter(e => e.studentId === s.id).map(e => by<Group>('groups', e.groupId)).filter((g): g is Group => !!g) }))
    .sort((a, b) => a.balance - b.balance);
  const query = normalizeSearch(q);
  if (query) {
    const terms = query.split(' ');
    rows = rows.filter(s => { const name = normalizeSearch(s.fullname); return terms.every(t => name.includes(t)); });
  }
  return rows;
}
