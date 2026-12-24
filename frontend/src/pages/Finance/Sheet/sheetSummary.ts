// Moliya jadvali (Google Sheets) — asosiy ko'rsatkichlar: Rahbariyat_data va Cash Flow listlaridan (topilmasa — ko'rsatilmaydi)
import type { BarItem } from '@/components/common/BarRows';

export type Rows = string[][];
export const NUM = /^[-−]?\s*[\d\s,.]+%?$|^#DIV\/0!$/;
export const num = (v: unknown) => { const n = Number(String(v || '').replace(/[\s,]/g, '').replace('−', '-').replace(/%$/, '')); return Number.isFinite(n) ? n : 0; };
export const mln = (n: number) => (n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }).replace(/,/g, '.') + ' mln';
export const when = (iso: string) => { if (!iso) return '—'; const d = new Date(iso); return d.toLocaleDateString('ru-RU') + ' ' + d.toTimeString().slice(0, 5); };

// Karta qiymati: oddiy matn yoki ishorali (qizil/yashil) summa
export interface SheetCard {
  title: string;
  value: string;
  tone?: 'neg' | 'pos';
  sub: string;
  color: string;
}

export function summary(sheets: Record<string, Rows>) {
  const out: { cards: SheetCard[]; months: BarItem[] } = { cards: [], months: [] };
  const rd = sheets['Rahbariyat_data'];
  if (rd) {
    const i = rd.findIndex(r => r[0] === 'oquvchi'); const h = rd[i] || [], v = rd[i + 1] || [];
    const g = (k: string) => v[h.indexOf(k)];
    if (i >= 0) {
      const reja = num(g('reja')), tush = num(g('tushum'));
      out.cards.push({ title: "O'quvchilar", value: String(g('oquvchi')), sub: `${g('qarzdor') || 0} ta qarzdor`, color: '#5272be' });
      out.cards.push({ title: 'Yillik kontrakt', value: mln(reja), sub: 'jami shartnoma summasi', color: '#64748b' });
      out.cards.push({ title: 'Tushum', value: mln(tush), sub: `${reja ? Math.round(tush / reja * 100) : 0}% yig'ildi`, color: '#10b981' });
      out.cards.push({ title: 'Bugungi qarzdorlik', value: mln(num(g('qarz'))), tone: 'neg', sub: "muddati o'tgan to'lovlar", color: '#dc2626' });
      out.cards.push({ title: 'Yil oxirigacha qoldiq', value: mln(num(g('qoldiq'))), sub: `holat: ${g('sana') || ''}`, color: '#f59e0b' });
    }
    const mi = rd.findIndex(r => r[0] === 'oy');
    if (mi >= 0) for (const r of rd.slice(mi + 1)) { if (!r[0]) break; out.months.push({ label: r[0] + (r[2] ? ` · ${r[2]}` : ''), value: Math.round(num(r[8]) * 100), fmt: Math.round(num(r[8]) * 100) + '%' }); }
  }
  const cf = sheets['Cash Flow'];
  if (cf) {
    const fc = (cf[0] || []).indexOf('FAKT'); const row = (n: string) => cf.find(r => String(r[0]).replace(/\s/g, '').toLowerCase() === n);
    if (fc > 0) {
      const inc = num(row('jamitushum')?.[fc]), exp = num(row('xarajatlarjami')?.[fc]);
      if (inc || exp) {
        out.cards.push({ title: 'Cash Flow: kirim', value: mln(inc), sub: "o'quv yili boshidan (fakt)", color: '#0ea5e9' });
        out.cards.push({ title: 'Cash Flow: chiqim', value: mln(exp), sub: "o'quv yili boshidan (fakt)", color: '#ef4444' });
        out.cards.push({ title: 'Sof natija', value: mln(inc - exp), tone: inc - exp < 0 ? 'neg' : 'pos', sub: 'kirim − chiqim', color: '#8b5cf6' });
      }
    }
    // bank hisoblari: «bankqoldiq» katagidan pastdagi nom/summa juftliklari
    let bi = -1, bc = -1;
    cf.forEach((r, i) => { const c = r.findIndex(x => String(x).replace(/\s/g, '').toLowerCase() === 'bankqoldiq'); if (c >= 0 && bi < 0) { bi = i; bc = c; } });
    if (bi >= 0) {
      const acc: [string, number][] = [];
      for (const r of cf.slice(bi + 1)) { const l = String(r[bc - 1] || '').trim(), v = r[bc]; if (/^farq$/i.test(l)) break; if (l && v && NUM.test(v) && !/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(l)) acc.push([l, num(v)]); }
      if (acc.length) out.cards.push({ title: "Bank qoldig'i", value: mln(acc.reduce((a, b) => a + b[1], 0)), sub: acc.map(([l, v]) => `${l}: ${mln(v)}`).join(' · '), color: '#334155' });
    }
  }
  return out;
}
