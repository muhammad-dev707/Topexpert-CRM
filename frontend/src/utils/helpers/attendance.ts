// Davomat vaqti (Toshkent, UTC+5): o'qituvchi faqat bugungi davomatni 08:30–18:00 da belgilaydi;
// boshqa paytda — O'quv bo'limi ochib bergan (attUnlocks) sanalar uchun. Server ham xuddi shunday tekshiradi.
import { by, store } from '@/services/store';
import { ATT_FROM, ATT_TO } from '../constants';

type Rec = Record<string, any>;

export const tashNow = (): { date: string; min: number } => {
  const d = new Date(Date.now() + 5 * 3600e3);
  return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
};
// Toshkent vaqtidagi sana+daqiqa → ms
export const tashMs = (date: string, min: number): number => Date.parse(date + 'T00:00:00Z') - 5 * 3600e3 + min * 60e3;
export const canUnlockAtt = (): boolean => {
  const u = store.user;
  if (!u || u.isTeacher) return false;
  return (by('roles', u.roleId)?.permissions || []).includes('ceo') || by('workers', u.id)?.department === "O'quv bo'limi";
};
export const activeUnlocks = (): Rec[] => (store.data.attUnlocks || []).filter((x: Rec) => Date.parse(x.until) > Date.now());
export const attUnlockFor = (date: string, groupId: number, tid = store.user?.id): Rec | undefined =>
  activeUnlocks()
    .filter(x => x.from <= date && date <= x.to && (!x.teacherId || Number(x.teacherId) === tid) && (!x.groupId || Number(x.groupId) === groupId))
    .sort((a, b) => Date.parse(b.until) - Date.parse(a.until))[0];

export interface AttState { ok: boolean; until?: number; unlock?: Rec; reason?: 'future' | 'closed' }
// { ok, until (ms — qachongacha ochiq), unlock, reason }
export function attState(date: string, groupId: number): AttState {
  const n = tashNow();
  if (date > n.date) return { ok: false, reason: 'future' };
  if (!store.user?.isTeacher) return { ok: true };
  const u = attUnlockFor(date, groupId);
  if (u) return { ok: true, until: Date.parse(u.until), unlock: u };
  if (date === n.date && n.min >= ATT_FROM && n.min < ATT_TO) return { ok: true, until: tashMs(n.date, ATT_TO) };
  return { ok: false, reason: 'closed' };
}
