// Shartnomalar: o'quvchi «Sinov darsida» dan «O'qimoqda» ga o'tganda (yoki guruhga to'g'ridan-to'g'ri «O'qimoqda» qo'shilganda)
// shartnoma raqami, summasi va chegirma holati so'raladi, shablondan shartnoma chiqariladi.
// contracts: { studentId, groupId, number, date, baseAmount, discount: '0'|'5'|..|'50'|'grant'|'manual', amount, note }
import { by, store } from '@/services/store';
import { money } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import type { BaseRecord } from '@/utils/types';

export interface Contract extends BaseRecord {
  studentId: number;
  groupId: number;
  number: string;
  date: string;
  baseAmount: number | null;
  discount: string;
  amount: number;
  note?: string;
}
// Saqlanmagan shartnoma (oynadan guruhga qo'shishga beriladi)
export type ContractDraft = Omit<Contract, 'id'> & { id?: number };

export const DISCOUNTS: [string, string][] = [['0', 'Chegirmasiz'], ['5', '5% chegirma'], ['10', '10% chegirma'], ['15', '15% chegirma'], ['20', '20% chegirma'], ['25', '25% chegirma'], ['50', '50% chegirma'], ['grant', 'Grant (bepul)'], ['manual', "Summani qo'lda yozish"]];
export const discLabel = (v: unknown) => (DISCOUNTS.find(d => d[0] === String(v)) || [, '—'])[1];

type Settings = { center?: string; contractTemplate?: string; contractFile?: { name: string; type: string; data: string } | null } & Record<string, unknown>;
export const contractSettings = (): Settings => ((store.data.settings || [])[0] || {}) as Settings;

const nOf = (v: unknown) => Number(String(v ?? '').replace(/\s/g, '')) || 0;
export const finalAmount = (base: unknown, disc: unknown, manual: unknown) =>
  disc === 'grant' ? 0 : disc === 'manual' ? nOf(manual) : Math.round(nOf(base) * (1 - (Number(disc) || 0) / 100));
const fd = (iso: unknown) => { const s = String(iso || ''); return s ? `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}` : ''; };
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const DEFAULT_TEMPLATE = `<h2 style="text-align:center">TA'LIM XIZMATLARINI KO'RSATISH TO'G'RISIDA<br>SHARTNOMA № {raqam}</h2>
<p style="display:flex;justify-content:space-between"><span>Toshkent sh.</span><span>{sana}</span></p>
<p><b>{markaz}</b> (keyingi o'rinlarda «Ta'lim muassasasi») bir tomondan, va <b>{ota}</b> (keyingi o'rinlarda «Buyurtmachi») ikkinchi tomondan, o'quvchi <b>{fio}</b> (JSHSHIR: {jshshir}, hujjat: {passport}, tug'ilgan sana: {tugilgan}) manfaatlarini ko'zlab ushbu shartnomani tuzdilar.</p>
<h4>1. Shartnoma predmeti</h4>
<p>Ta'lim muassasasi o'quvchini <b>{yonalish}</b> yo'nalishi, <b>{guruh}</b> guruhida {boshlanish} dan {tugash} gacha o'qitadi.</p>
<h4>2. To'lov</h4>
<p>Ta'lim xizmati narxi: <b>{asl_summa}</b> so'm. Chegirma holati: <b>{chegirma}</b>. Shartnoma bo'yicha to'lanadigan summa: <b>{summa}</b> so'm.</p>
<h4>3. Tomonlar rekvizitlari</h4>
<table style="width:100%"><tr><td style="width:50%;vertical-align:top"><b>Ta'lim muassasasi:</b><br>{markaz}<br><br>_____________ (imzo)</td>
<td style="vertical-align:top"><b>Buyurtmachi:</b><br>{ota}<br>Tel: {ota_tel}<br><br>_____________ (imzo)</td></tr></table>`;
export const PLACEHOLDERS: [string, string][] = [['{raqam}', 'Shartnoma raqami'], ['{sana}', 'Shartnoma sanasi'], ['{fio}', "O'quvchi F.I.O"], ['{jshshir}', 'JSHSHIR'], ['{passport}', 'Passport/metrika'], ['{tugilgan}', "Tug'ilgan sana"], ['{telefon}', "O'quvchi telefoni"], ['{ota}', 'Ota F.I.O'], ['{ota_tel}', 'Ota telefoni'], ['{ona}', 'Ona F.I.O'], ['{ona_tel}', 'Ona telefoni'], ['{guruh}', 'Guruh'], ['{yonalish}', "Yo'nalish"], ['{boshlanish}', "O'qish boshlanishi"], ['{tugash}', "O'qish tugashi"], ['{asl_summa}', 'Asl summa'], ['{chegirma}', 'Chegirma holati'], ['{summa}', 'Shartnoma summasi'], ['{markaz}', "Ta'lim muassasasi nomi"]];

// Shablondagi {belgi} larni o'quvchi, guruh va yo'nalish ma'lumoti bilan almashtiradi (natija — HTML)
export function fillTemplate(c: Partial<Contract>) {
  const s = by('students', c.studentId) || {} as Record<string, unknown>;
  const g = by('groups', c.groupId) || {} as Record<string, unknown>;
  const d = by('directions', g.directionId as number) || {} as Record<string, unknown>;
  const v: Record<string, unknown> = {
    raqam: c.number, sana: fd(c.date), fio: s.fullname, jshshir: s.pinfl, passport: s.passport, tugilgan: fd(s.birth), telefon: s.phone, ota: s.father || s.fullname, ota_tel: s.parentPhone, ona: s.mother, ona_tel: s.motherPhone,
    guruh: g.name, yonalish: d.name, boshlanish: fd(d.startDate || g.startDate), tugash: fd(d.endDate), asl_summa: money(c.baseAmount), chegirma: discLabel(c.discount), summa: money(c.amount), markaz: contractSettings().center || '',
  };
  return (contractSettings().contractTemplate || DEFAULT_TEMPLATE).replace(/\{([a-z_]+)\}/g, (m, k: string) => (k in v ? esc(v[k] ?? '') : m));
}

// Shartnomani yangi oynada chop etish uchun ochadi (alohida hujjat — o'z uslubi bilan)
export function printContract(c: Partial<Contract>) {
  const w = window.open('', '_blank');
  if (!w) return toast("Brauzer yangi oynani blokladi — bu sayt uchun pop-up'larga ruxsat bering", 'err');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Shartnoma № ${esc(c.number)}</title><style>body{font-family:'Times New Roman',serif;font-size:14px;line-height:1.5;max-width:780px;margin:30px auto;padding:0 30px;color:#000}h2{font-size:16px}h4{margin:14px 0 4px}td{padding:4px}@media print{button{display:none}}</style></head><body><button data-print style="float:right;padding:8px 16px">🖨 Chop etish</button>${fillTemplate(c)}</body></html>`);
  w.document.close();
  w.document.querySelector('[data-print]')?.addEventListener('click', () => w.print());
}
