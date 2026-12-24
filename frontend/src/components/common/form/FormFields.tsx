// Maydonlar ro'yxatidan forma chizadi (eski formHTML ko'rinishi va xatti-harakati bilan)
import { Fragment, useEffect, useId, useRef, type ReactNode } from 'react';
import { toast } from '@/components/common/toast';
import { formatMoneyInput, formatPhone, phoneDigits } from '@/utils/format';
import type { FileRef } from '@/utils/types';
import { Icon } from '../Icon';
import { controlClass, controlFrame } from './controls';
import { isHidden, syncDependents, visibleOptions, type FieldDef, type FormValue, type FormValues } from './fields';

const MAX_FILE = 5 * 1024 * 1024;
const labelClass = 'mb-1 block text-field font-medium text-subtle';
const input = `${controlClass} w-full`;

interface Props {
  fields: FieldDef[];
  values: FormValues;
  onChange: (values: FormValues) => void;
  // maydon ortidan qo'shimcha blok (masalan, tanlangan talaba ma'lumoti): kalit — maydon nomi
  after?: Partial<Record<string, ReactNode>>;
  // eski oyna kabi: ochilganda birinchi maydonga fokus
  autoFocus?: boolean;
}

export function FormFields({ fields, values, onChange, after, autoFocus }: Props) {
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (autoFocus) form.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus();
  }, [autoFocus]);
  const set = (key: string, v: FormValue) => onChange(syncDependents(fields, { ...values, [key]: v }));
  const withSections = fields.some(f => f.type === 'section');
  return (
    <form
      ref={form}
      onSubmit={e => e.preventDefault()}
      className={`grid gap-x-3.5 gap-y-3 max-form:grid-cols-1 ${withSections ? 'grid-cols-3' : 'grid-cols-2'}`}
    >
      {fields.map((f, i) => (
        <Fragment key={f.key}>
          <FieldView f={f} first={i === 0} id={`${uid}-${f.key}`} values={values} set={set} />
          {after?.[f.key]}
        </Fragment>
      ))}
    </form>
  );
}

function FieldView({ f, id, first, values, set }: { f: FieldDef; id: string; first: boolean; values: FormValues; set: (k: string, v: FormValue) => void }) {
  if (f.type === 'section') {
    return (
      <div className={`col-span-full border-b border-line pb-1 text-section font-bold text-deep ${first ? '' : 'mt-1.5 pt-2.5'}`}>{f.label}</div>
    );
  }
  const v = values[f.key];
  const full = f.full || f.type === 'textarea' || f.type === 'multi' || f.type === 'days';
  const wrap = `${full ? 'col-span-full' : ''} ${isHidden(f, values) ? 'hidden' : ''}`;

  if (f.type === 'checkbox') {
    return (
      <div className={wrap}>
        <label className="m-0 flex items-center gap-2 text-field font-medium text-subtle">
          <input type="checkbox" checked={!!v} onChange={e => set(f.key, e.target.checked)} /> {f.label}
        </label>
      </div>
    );
  }

  return (
    <div className={wrap}>
      <label htmlFor={id} className={labelClass}>{f.label}{f.required ? ' *' : ''}</label>
      <Control f={f} id={id} v={v} values={values} set={set} />
      {f.hint && <small className="mt-1 block text-small text-muted">{f.hint}</small>}
    </div>
  );
}

function Control({ f, id, v, values, set }: { f: FieldDef; id: string; v: FormValue; values: FormValues; set: (k: string, v: FormValue) => void }) {
  const str = typeof v === 'string' ? v : '';
  switch (f.type) {
    case 'textarea':
      return <textarea id={id} rows={3} className={input} value={str} onChange={e => set(f.key, e.target.value)} />;
    case 'select':
    case 'district': {
      const parent = f.optionsBy ? String(values[f.optionsBy.key] ?? '') : 'x';
      const ph = f.optionsBy && !parent
        ? 'Avval ' + String(f.optionsBy.label || 'asosiy maydonni').toLowerCase() + ' tanlang'
        : f.type === 'district' ? 'Tumanni tanlang' : f.placeholder || 'Tanlang...';
      // bo'sh qiymatli variant bo'lsa (masalan «Malakaga bog'liq emas») — eski forma kabi u tanlangan ko'rinadi, «Tanlang...» emas
      const opts = visibleOptions(f, values);
      const hasEmpty = opts.some(o => String(o.value) === '');
      const EMPTY = '\u0000';
      return (
        <select id={id} className={input} value={hasEmpty && str === '' ? EMPTY : str} onChange={e => set(f.key, e.target.value === EMPTY ? '' : e.target.value)}>
          <option value="">{ph}</option>
          {opts.map(o => { const v = String(o.value) === '' ? EMPTY : String(o.value); return <option key={v} value={v}>{o.label}</option>; })}
        </select>
      );
    }
    case 'multi':
    case 'days': {
      const cur = (v as string[]) || [];
      return (
        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5">
          {visibleOptions(f, values).map(o => {
            const val = String(o.value);
            return (
              <label key={val} className="m-0 flex items-center gap-1.5 text-field font-normal text-subtle">
                <input
                  type="checkbox"
                  checked={cur.includes(val)}
                  // eski readForm kabi: tanlanganlar variantlar tartibida
                  onChange={e => set(f.key, e.target.checked ? visibleOptions(f, values).map(x => String(x.value)).filter(x => x === val || cur.includes(x)) : cur.filter(x => x !== val))}
                />
                {o.label}
              </label>
            );
          })}
        </div>
      );
    }
    case 'money':
      return <input id={id} type="text" inputMode="numeric" autoComplete="off" className={input} placeholder={f.placeholder || '0'} value={str} onChange={e => set(f.key, formatMoneyInput(e.target.value))} />;
    case 'tel':
      return (
        <span className="flex w-full items-center overflow-hidden rounded-control border border-input-line bg-white focus-within:border-primary focus-within:shadow-focus">
          <span className="flex h-9 items-center border-r border-input-line bg-soft px-2.5 font-semibold whitespace-nowrap text-subtle">+998</span>
          <input
            id={id}
            type="tel"
            inputMode="numeric"
            maxLength={12}
            className="min-w-0 flex-1 rounded-none border-0 bg-white px-2.5 py-2 font-[inherit] text-control outline-none"
            placeholder={f.placeholder || '90 123-45-67'}
            value={str}
            onChange={e => set(f.key, formatPhone(phoneDigits(e.target.value)))}
          />
        </span>
      );
    case 'file':
      return <FileControl f={f} id={id} v={v as FileRef | null} set={set} />;
    case 'color':
      return <input id={id} type="color" className={`${controlFrame} h-9 w-swatch p-0.5`} value={str} onChange={e => set(f.key, e.target.value)} />;
    default:
      return (
        <input
          id={id}
          type={f.type || 'text'}
          step={f.step}
          className={input}
          placeholder={f.placeholder || ''}
          value={str}
          onChange={e => set(f.key, e.target.value)}
        />
      );
  }
}

function FileControl({ f, id, v, set }: { f: FieldDef; id: string; v: FileRef | null; set: (k: string, v: FormValue) => void }) {
  const pick = (file: File | undefined, el: HTMLInputElement) => {
    if (!file) return;
    if (file.size > MAX_FILE) { el.value = ''; toast('Fayl hajmi 5 MB dan oshmasligi kerak', 'err'); return; }
    const reader = new FileReader();
    reader.onload = () => set(f.key, { name: file.name, type: file.type, data: String(reader.result), size: file.size });
    reader.readAsDataURL(file);
  };
  return (
    <div className="grid gap-2">
      {v && (
        <div className="flex items-center gap-2 rounded-control border border-file-current bg-white px-2.5 py-2">
          <a href={v.data || '#'} download={v.name || f.label} title="Faylni yuklab olish" className="flex min-w-0 flex-1 items-center gap-2 text-small font-semibold text-primary no-underline">
            <Icon name="download" className="size-btn-icon shrink-0" />
            <span className="truncate">{v.name || 'Yuklangan fayl'}</span>
          </a>
          <button type="button" title="Faylni olib tashlash" onClick={() => set(f.key, null)} className="inline-flex size-7 cursor-pointer items-center justify-center rounded-badge border-0 bg-file-remove p-0 text-bad">
            <Icon name="x" className="size-btn-icon shrink-0" />
          </button>
        </div>
      )}
      <label htmlFor={id} className="m-0 flex min-h-file cursor-pointer items-center gap-2.5 font-medium rounded-control border border-dashed border-file-line bg-soft px-3 py-2.5 text-subtle hover:border-primary hover:bg-primary-l">
        <Icon name="upload" className="size-5 shrink-0 text-primary" />
        <span className="flex flex-col gap-0.5">
          <b className="text-body text-control">Fayl tanlash</b>
          <small className="text-tiny text-hint">PDF, JPG yoki PNG · max 5 MB</small>
        </span>
      </label>
      <input id={id} type="file" accept={f.accept || '*'} className="sr-only" onChange={e => pick(e.target.files?.[0], e.target)} />
    </div>
  );
}
