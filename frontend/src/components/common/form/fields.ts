// Forma maydonlari tavsifi va qiymatlarni o'qish (eski formHTML/readForm bilan aynan bir xil qoidalar)
import { DAYS } from '@/utils/constants';
import { store } from '@/services/store';
import { formatMoneyInput, formatPhone, phoneDigits, parseMoney } from '@/utils/format';
import type { FileRef } from '@/utils/types';

export type FieldType =
  | 'text' | 'number' | 'date' | 'month' | 'time' | 'color' | 'email' | 'password' | 'url'
  | 'select' | 'district' | 'multi' | 'days' | 'checkbox' | 'textarea' | 'money' | 'tel' | 'file' | 'section';

export type OptionInput = string | number | { value: string | number; label: string };
export interface FieldOption { value: string | number; label: string }

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  full?: boolean;
  placeholder?: string;
  hint?: string;
  default?: unknown;
  step?: string | number;
  accept?: string;
  // select: tayyor variantlar yoki boshqa kolleksiyadan (ref) olinadi
  options?: OptionInput[];
  ref?: string;
  refLabel?: string;
  filter?: (row: Record<string, unknown>) => boolean;
  numeric?: boolean;
  // bog'liq ro'yxat: asosiy maydon qiymatiga qarab variantlar
  optionsBy?: { key: string; label?: string; fn: (parentValue: string) => OptionInput[] };
  // tuman: viloyat maydoni
  regionKey?: string;
  // fayl faqat boshqa maydon shu qiymatda bo'lsa ko'rinadi (masalan, «Diplom bormi?» = «Bor»)
  dependsOn?: string;
  dependsValue?: string;
}

export type FormValue = string | boolean | string[] | FileRef | null;
export type FormValues = Record<string, FormValue>;

const norm = (o: OptionInput): FieldOption => (typeof o === 'object' ? o : { value: o, label: String(o) });

export function optionsOf(f: FieldDef): FieldOption[] {
  if (f.options) return f.options.map(norm);
  if (f.ref) {
    return ((store.data[f.ref] || []) as Record<string, unknown>[])
      .filter(x => !f.filter || f.filter(x))
      .map(x => ({ value: x.id as number, label: String(x[f.refLabel || 'name'] ?? x.fullname ?? x.name) }));
  }
  return [];
}

const districtsOf = (region: unknown): string[] =>
  ((globalThis as { DISTRICT_OPTIONS?: Record<string, string[]> }).DISTRICT_OPTIONS?.[String(region ?? '')] || []);

// Maydonda hozir ko'rinadigan variantlar (bog'liq ro'yxat va tumanlar boshqa maydon qiymatiga qaraydi)
export function visibleOptions(f: FieldDef, values: FormValues): FieldOption[] {
  if (f.type === 'district') return districtsOf(values[f.regionKey || 'region']).map(d => ({ value: d, label: d }));
  if (f.type === 'days') return DAYS.map(d => ({ value: d, label: d }));
  if (f.optionsBy) return f.optionsBy.fn(String(values[f.optionsBy.key] ?? '')).map(norm);
  return optionsOf(f);
}

const inOptions = (opts: FieldOption[], v: string) => opts.some(o => String(o.value) === v);

// Yozuvdan forma holatiga
export function initialValues(fields: FieldDef[], rec: Record<string, unknown> = {}): FormValues {
  const out: FormValues = {};
  const raw = (f: FieldDef) => rec[f.key] ?? f.default ?? '';
  for (const f of fields) {
    if (f.type === 'section') continue;
    const val = raw(f);
    switch (f.type) {
      case 'checkbox': out[f.key] = val === true || val === 'true'; break;
      case 'multi': case 'days': out[f.key] = (Array.isArray(val) ? val : []).map(String); break;
      case 'file': out[f.key] = val && typeof val === 'object' ? (val as FileRef) : null; break;
      case 'money': out[f.key] = formatMoneyInput(val); break;
      case 'tel': out[f.key] = formatPhone(phoneDigits(String(val).replace(/^\+998\s*/, ''))); break;
      case 'color': out[f.key] = String(val) || '#000000'; break;
      default: out[f.key] = String(val);
    }
  }
  // tanlov maydonlari: variantlar ichida bo'lmagan qiymat — bo'sh (eski select ham shunday ko'rsatardi)
  for (const f of fields) {
    if (f.type !== 'select' && f.type !== 'district') continue;
    const v = String(out[f.key] ?? '');
    if (v && !inOptions(visibleOptions(f, out), v)) out[f.key] = '';
  }
  return out;
}

// Boshqa maydon o'zgarganda unga bog'liq tanlovlarni tozalash
export function syncDependents(fields: FieldDef[], values: FormValues): FormValues {
  const out = { ...values };
  for (const f of fields) {
    if (f.type !== 'district' && !f.optionsBy) continue;
    const v = String(out[f.key] ?? '');
    if (v && !inOptions(visibleOptions(f, out), v)) out[f.key] = '';
  }
  return out;
}

export const isHidden = (f: FieldDef, values: FormValues) => !!f.dependsOn && values[f.dependsOn] !== f.dependsValue;

// Forma holatidan saqlanadigan qiymatlarga; xato bo'lsa — eski matnlar bilan Error
export function readValues(fields: FieldDef[], values: FormValues): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.type === 'section') continue;
    const cur = values[f.key];
    if (f.type === 'multi' || f.type === 'days') {
      const objOpts = !!f.ref || (!!f.options && typeof f.options[0] === 'object');
      const list = (cur as string[]) || [];
      out[f.key] = list.map(v => (objOpts ? Number(v) || v : v));
      if (f.required && !list.length) throw new Error(`"${f.label}" tanlanishi shart`);
      continue;
    }
    if (f.type === 'file') { out[f.key] = isHidden(f, values) ? null : (cur as FileRef | null) ?? null; continue; }
    if (f.type === 'checkbox') { out[f.key] = !!cur; continue; }
    let v: unknown = cur ?? '';
    if (f.type === 'tel') {
      const digits = phoneDigits(v);
      if (digits) v = '+998 ' + digits;
      if (f.required && digits.length !== 9) throw new Error(`"${f.label}" to'liq telefon raqam bo'lishi kerak (+998 va 9 raqam)`);
    }
    if (f.type === 'money') v = String(v).replace(/\D/g, '') === '' ? null : parseMoney(v);
    else if (f.type === 'number') v = v === '' ? null : Number(v);
    else if (f.type === 'select' && (f.ref || f.numeric) && v !== '') v = Number(v);
    if (f.required && (v === '' || v === null)) throw new Error(`"${f.label}" to'ldirilishi shart`);
    out[f.key] = v;
  }
  return out;
}
