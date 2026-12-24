// Moliya jadvalidagi bank listini (Bank26) saytning moliya bo'limlariga tarqatish uchun qatorlarni ajratish.
// Ustunlar: A Sana, B Fakt, C To'lov mazmuni, D Chiqim, E Kirim, F Turkum, G Summa, H FISH, I Guruh.
// Bank qatori (Chiqim yoki Kirim bor) — «bosh» qator; uning ostidagi Chiqim/Kirimsiz qatorlar — shu tushumning
// o'quvchilar bo'yicha bo'linishi (Summa + FISH). Shuning uchun:
//  • o'quvchi to'lovi  — Summa va FISH bor har bir «Tushum» qatori;
//  • daromad          — FISH'ga bo'linmagan bank tushumi, «Qarz kirim» va boshqa kirimlar;
//  • ish haqi         — «Ish haqqi» turkumidagi chiqim;
//  • xarajat          — qolgan turkumlardagi chiqim (turkum nomi — xarajat bo'limi).
// Har bir yozuvga barqaror kalit beriladi: jadval o'zgarsa — o'zgargan qator eski kaliti bilan o'chadi, yangisi qo'shiladi.
'use strict';
import crypto from 'crypto';

export interface LedgerPayment { key: string; date: string; fio: string; group: string; amount: number }
export interface LedgerMoney { key: string; date: string; amount: number; category: string; text: string; fio: string }
export interface Ledger { payments: LedgerPayment[]; incomes: LedgerMoney[]; expenses: LedgerMoney[]; salaries: LedgerMoney[] }

// «1,000.00» va «1 996 000,00» (vergul — kasr belgisi) ko'rinishlari
export const parseAmount = (v: unknown) => {
  let s = String(v ?? '').replace(/[\s\u00a0]/g, ''); if (!s || s === '-') return 0;
  s = /,\d{1,2}$/.test(s) && !s.includes('.') ? s.replace(',', '.') : s.replace(/,/g, '');
  const n = Number(s); return Number.isFinite(n) ? n : 0;
};
export const parseDate = (v: unknown) => { const m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(String(v ?? '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const turkumKey = (v: unknown) => String(v ?? '').toLowerCase().replace(/[\s'ʻʼ’‘`]/g, '');

// jadvaldagi turkum -> saytdagi bo'lim nomi
const CATEGORY: Record<string, string> = {
  bankxizmati: 'Bank xizmati', kontraktpuliqaytarildi: 'Kontrakt puli qaytarildi', marketing: 'Marketing',
  maktabgaqarz: 'Maktabga qarz', xojalikishlari: "Xo'jalik ishlari", inventar: 'Inventar', tadbirlar: 'Tadbirlar',
  aloqa: 'Aloqa', kommunal: 'Kommunal', soliqinps: 'Soliq (INPS)', daromadsoligi: "Daromad solig'i",
  ijtimoiysoliq: 'Ijtimoiy soliq', buxgalteriyaxizmati: 'Buxgalteriya xizmati', boshqa: 'Boshqa', qarzkirim: 'Qarz kirim',
  ijara: 'Ijara', ishhaqqi: 'Ish haqi',
};
export const categoryName = (v: unknown) => CATEGORY[turkumKey(v)] || String(v ?? '').trim() || 'Boshqa';
const isIncomeType = (k: string) => k === 'tushum' || k === '';

export function parseLedger(rows: string[][]): Ledger {
  const out: Ledger = { payments: [], incomes: [], expenses: [], salaries: [] };
  const seen = new Map<string, number>();
  const key = (...parts: unknown[]) => { const base = parts.map(p => String(p ?? '').trim()).join('|'); const n = (seen.get(base) || 0) + 1; seen.set(base, n); return crypto.createHash('sha1').update(base + '#' + n).digest('hex').slice(0, 20); };
  const body = rows.slice(1).map(r => ({
    date: parseDate(r[1]) || parseDate(r[0]), text: String(r[2] ?? '').trim(), out: parseAmount(r[3]), in: parseAmount(r[4]),
    t: turkumKey(r[5]), turkum: String(r[5] ?? '').trim(), sum: parseAmount(r[6]), fio: String(r[7] ?? '').replace(/\s+/g, ' ').trim(), group: String(r[8] ?? '').trim(),
  }));
  // «bosh» qator va uning ostidagi bo'linish qatorlari
  const leads: { lead: typeof body[number]; parts: typeof body }[] = [];
  for (const r of body) {
    if (r.out > 0 || r.in > 0 || !leads.length) leads.push({ lead: r, parts: [r] });
    else leads[leads.length - 1].parts.push(r);
  }
  for (const { lead, parts } of leads) {
    let paid = 0;
    for (const p of parts) {
      if (!p.date || !(p.sum > 0) || !p.fio || !isIncomeType(p.t || lead.t)) continue;
      out.payments.push({ key: key('pay', p.date, p.fio, p.sum, p.group), date: p.date, fio: p.fio, group: p.group, amount: p.sum }); paid += p.sum;
    }
    if (!lead.date) continue;
    const fio = lead.fio || parts.find(p => p.fio)?.fio || '';
    if (lead.in > 0 && (!isIncomeType(lead.t) || paid === 0))
      out.incomes.push({ key: key('inc', lead.date, lead.in, lead.t, lead.text), date: lead.date, amount: lead.in, category: isIncomeType(lead.t) ? 'Bank tushumi' : categoryName(lead.turkum), text: lead.text, fio });
    if (lead.out > 0) {
      const m = { key: key(lead.t === 'ishhaqqi' ? 'sal' : 'exp', lead.date, lead.out, lead.t, lead.text), date: lead.date, amount: lead.out, category: categoryName(lead.turkum), text: lead.text, fio };
      (lead.t === 'ishhaqqi' ? out.salaries : out.expenses).push(m);
    }
  }
  return out;
}

// F.I.O ni solishtirish uchun: katta harf, qavs ichidagi izohlar, apostroflar va ortiqcha bo'shliqlarsiz
export const nameKey = (s: unknown) => String(s ?? '').toUpperCase().replace(/\(.*?\)/g, ' ').replace(/[ʻʼ’‘`'´ʹ]/g, '').replace(/[^A-ZА-ЯЁЎҚҒҲ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
