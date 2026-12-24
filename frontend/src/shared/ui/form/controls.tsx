// Forma maydonlari — eski .fld / .form-grid bilan bir xil ko'rinish
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { formatMoneyInput } from '@/shared/lib/format';

// Maydon ko'rinishi; formada to'liq kenglik uchun className="w-full" beriladi (eski .fld kabi)
// Maydon ramkasi (ichki bo'shliqsiz) — rang tanlash kabi o'z bo'shlig'i bor maydonlar uchun
export const controlFrame =
  'max-w-full rounded-control border border-input-line bg-white font-[inherit] text-control outline-none focus:border-primary focus:shadow-focus';
export const controlClass = `${controlFrame} px-2.5 py-2`;

export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-3.5 gap-y-3 max-form:grid-cols-1">{children}</div>;
}

// Majburiy maydon yorlig'i oxirida « *» turadi; htmlFor — ichidagi maydonning id'si
export function Field({ label, htmlFor, required = false, full = false, children }: { label: string; htmlFor?: string; required?: boolean; full?: boolean; children: ReactNode }) {
  return (
    <div className={full ? 'col-span-full' : ''}>
      <label htmlFor={htmlFor} className="mb-1 block text-field font-medium text-subtle">{label}{required ? ' *' : ''}</label>
      {children}
    </div>
  );
}

export function TextInput({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${controlClass} ${className}`} {...rest} />;
}

export function TextArea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${controlClass} ${className}`} {...rest} />;
}

export interface Option {
  value: string | number;
  label: string;
}

export function Select({ options, placeholder, className = '', ...rest }: { options: Option[]; placeholder?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${controlClass} ${className}`} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

// Summa: yozish davomida xonalarga bo'linadi (7 500 000)
export function MoneyInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <TextInput type="text" inputMode="numeric" autoComplete="off" placeholder="0" {...rest} value={value} onChange={e => onChange(formatMoneyInput(e.target.value))} />;
}

// Qidiruv qatori (.filters)
export function Filters({ children }: { children: ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-2">{children}</div>;
}
