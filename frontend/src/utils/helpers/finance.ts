// Moliya hisob-kitoblari: guruh narxi, o'qish oylari, oyma-oy qarz
import { by, store } from '@/services/store';
import { STUDY_MONTHS } from '../constants';
import { todayISO } from '../formatters';

type Rec = Record<string, any>;

// Guruh narxi yo'nalishdan olinadi (eski guruhlarda g.price bo'lsa — zaxira)
export const groupYearly = (g: Rec | undefined): number => Number(by('directions', g?.directionId)?.price) || Number(g?.price) || 0;
export const groupPrice = (g: Rec | undefined): number => Math.round(groupYearly(g) / STUDY_MONTHS); // oylik to'lov

// Yo'nalishning o'qish oylari (YYYY-MM), ko'pi bilan 10 ta; sana yo'q bo'lsa — joriy o'quv yili (sentabr–iyun)
export function studyMonths(g: Rec | undefined, ref = todayISO()): string[] {
  const d: Rec = by('directions', g?.directionId) || {};
  let from = String(d.startDate || '').slice(0, 7), to = String(d.endDate || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(from)) {
    const [y, m] = ref.slice(0, 7).split('-').map(Number);
    const sy = m >= 9 ? y : y - 1;
    from = `${sy}-09`;
    to = `${sy + 1}-06`;
  }
  const out: string[] = [];
  let [y, m] = from.split('-').map(Number);
  while (out.length < STUDY_MONTHS) {
    const k = `${y}-${String(m).padStart(2, '0')}`;
    if (/^\d{4}-\d{2}$/.test(to) && k > to) break;
    out.push(k);
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

// To'lov qaysi oy uchun (forMonth, bo'lmasa to'lov sanasining oyi)
export const payMonth = (p: Rec): string => (/^\d{4}-\d{2}$/.test(p.forMonth || '') ? p.forMonth : String(p.date || '').slice(0, 7));
// Oylik chegirma (discounts.months) — shu oy to'lovidan ayiriladi; server ham xuddi shunday yechadi
export const discMonth = (sid: unknown, gid: unknown, m: string): number =>
  (store.data.discounts || []).reduce((x: number, d: Rec) => x + (d.months && Number(d.studentId) === Number(sid) && Number(d.groupId) === Number(gid) ? Number(d.months[m]) || 0 : 0), 0);

export interface DebtCell { own: number; paid: number; tot: number; fee: number; disc: number }
export interface MonthDebts {
  months: string[];
  cells: Record<string, DebtCell | null>;
  monthly: number;
  paid: number;
  debt: number;
  yearly: number;
  studyMonths: string[];
  rem: Record<string, number>;
  got: Record<string, number>;
  fee: Record<string, number>;
}

// Oyma-oy qarz (bitta yozilish bo'yicha). Har to'lov avval o'z oyiga yoziladi; oylikdan ortig'i avval oldingi oylardagi
// qarzni, keyin keyingi oylarni yopadi. Balansdagi to'lovdan tashqari kredit (import, chegirma) eng eski qarzdan boshlab yopadi.
export function monthDebts(e: Rec, student: Rec | undefined, months?: string[]): MonthDebts {
  const g = e.group || by('groups', e.groupId);
  const allM = studyMonths(g), curM = todayISO().slice(0, 7);
  months = months || allM.filter(m => m <= curM);
  const join = String(e.startDate || e.joinedAt || '').slice(0, 7);
  const ms = e.status === 'Sinov' ? [] : allM.filter(m => !join || m >= join);
  const monthly = e.monthlyPrice != null ? Number(e.monthlyPrice) : groupPrice(g);
  const fee: Record<string, number> = Object.fromEntries(ms.map(m => [m, Math.max(0, monthly - discMonth(e.studentId, e.groupId, m))]));
  const rem = { ...fee }, got: Record<string, number> = Object.fromEntries(ms.map(m => [m, 0]));
  const put = (m: string, amt: number) => { const x = Math.min(amt, rem[m]); rem[m] -= x; got[m] += x; return amt - x; };
  // shu guruhga tegishli to'lovlar (guruhi ko'rsatilmagan bo'lsa — talaba bitta guruhda bo'lsa shu guruhga)
  const single = (store.data.enrollments || []).filter(x => x.studentId === e.studentId).length <= 1;
  const pays = (store.data.payments || [])
    .filter((p: Rec) => p.studentId === e.studentId && (Number(p.groupId) === Number(e.groupId) || (!p.groupId && single)))
    .sort((x: Rec, y: Rec) => String(x.date).localeCompare(String(y.date)) || x.id - y.id);
  let total = 0;
  for (const p of pays as Rec[]) {
    let amt = Number(p.amount) || 0;
    total += amt;
    if (!ms.length || amt <= 0) continue;
    let t = payMonth(p);
    if (t < ms[0]) t = ms[0];
    if (t > ms[ms.length - 1]) t = ms[ms.length - 1];
    if (!(t in rem)) t = ms.find(m => m >= t) || ms[ms.length - 1];
    amt = put(t, amt);
    for (const m of ms) { if (amt <= 0) break; if (m < t) amt = put(m, amt); } // oldingi oylardagi qarz
    for (const m of ms) { if (amt <= 0) break; if (m > t) amt = put(m, amt); } // keyingi oylar
  }
  // to'lovdan tashqari kredit: balans + yechilgan oylar − to'lovlar (musbat bo'lsa)
  const charged = ms.filter(m => m <= (e.chargedMonth || '')).reduce((x, m) => x + fee[m], 0);
  let extra = Math.max(0, Number(student?.balance || 0) + charged - total);
  for (const m of ms) { if (extra <= 0) break; extra = put(m, extra); }
  const cells: Record<string, DebtCell | null> = {};
  let run = 0;
  for (const m of months) {
    if (!(m in rem)) { cells[m] = null; continue; }
    run += rem[m];
    cells[m] = { own: rem[m], paid: got[m], tot: run, fee: fee[m], disc: monthly - fee[m] };
  }
  const due = ms.filter(m => m <= curM);
  return {
    months, cells, monthly,
    paid: Object.values(got).reduce((x, y) => x + y, 0),
    debt: due.reduce((x, m) => x + rem[m], 0),
    yearly: ms.reduce((x, m) => x + fee[m], 0),
    studyMonths: ms, rem, got, fee,
  };
}
