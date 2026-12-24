// Eski dars jadvali — umumiy klasslar va sahifa holati turi
import { buttonClass } from '@/components/common/Button';
import type { Mode } from './model';

export interface St {
  mode: Mode; id: string; day: number; q: string; ft: string; fr: string; sem: number; week: string;
  view: 'week' | 'month' | 'sem'; month: string; date: string; goRoom?: boolean;
}

// .btn (chop etishda yashirinadi)
export const BTN = (v: 'default' | 'primary' = 'default', extra = '') => buttonClass(v, 'md', `print:hidden ${extra}`);
export const BTN_SM = buttonClass('default', 'sm', 'print:hidden');
// .seg ichidagi .btn.sm (faol — .primary)
export const SEG = 'inline-flex flex-wrap gap-1.5';
export const segBtn = (on: boolean) => on ? buttonClass('primary', 'sm', 'print:hidden') :
  'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-control border border-tt-chip-line bg-tt-chip px-2.25 py-1 font-[inherit] text-small text-primary hover:border-primary print:hidden';
// .filters
export const FILTERS = 'mb-3 flex flex-wrap items-center gap-2';
export const FIN = 'min-w-filter';
export const SANA = 'flex items-center gap-1.5';
// .hol-tag
export const HOL = 'inline-block rounded-full bg-tt-amber-l px-2 py-0.5 text-label font-semibold text-tt-amber-ink';
// .tt jadvali (haftalik va oylik)
export const TT_TABLE = 'w-full min-w-tt-wk border-separate border-spacing-1 print:min-w-0';
export const TT_TH = 'rounded-control bg-soft p-1.5 text-small text-subtle';
export const TT_TH_ON = 'rounded-control bg-primary-l p-1.5 text-small text-primary';
export const TT_TD_BASE = 'relative rounded-control p-1 align-top';
export const TT_TD = `${TT_TD_BASE} border border-tt-border`;
export const TD_IN = `${TT_TD} border-dashed bg-tt-gut`;
export const TD_OFF = `${TT_TD} border-solid bg-tt-stripe`;
// .tt-one — faqat bir kunga o'zgargan dars
export const ONE = 'outline-2 outline-tt-amber outline-dashed';
