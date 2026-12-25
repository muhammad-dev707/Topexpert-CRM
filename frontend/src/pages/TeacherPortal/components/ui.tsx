// O'qituvchi kabineti sahifalari uchun umumiy bo'laklar: sarlavha, ko'rsatkich kartasi, guruh tanlagich, avatar, chiziq
import type { ReactNode } from 'react';
import { initials } from '../teacher.logic';

export function Head({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start gap-3 max-form:mb-4">
      <div className="min-w-0 flex-1 max-form:basis-full">
        <h2 className="m-0 text-kpi leading-tight font-bold text-head max-form:text-title">{title}</h2>
        {sub && <div className="mt-1 text-small text-muted">{sub}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 max-form:w-full max-form:[&>*]:flex-1 max-form:[&>*]:justify-center">{children}</div>}
    </div>
  );
}

export const panel = 'rounded-card bg-card shadow-card';

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'bad' | 'ok' }) {
  return (
    <div className={`${panel} p-4`}>
      <div className="text-small text-muted">{label}</div>
      <div className={`mt-1 text-kpi font-bold ${tone === 'bad' ? 'text-bad' : tone === 'ok' ? 'text-ok' : 'text-head'}`}>{value}</div>
      {sub && <div className="mt-1 text-label text-muted">{sub}</div>}
    </div>
  );
}

// Guruh (yoki fan) tanlash tugmalari
export function Pills<T extends string | number>({ items, value, onChange }: { items: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-card bg-card p-1 shadow-card">
      {items.map(i => (
        <button
          key={String(i.v)} type="button" onClick={() => onChange(i.v)}
          className={`cursor-pointer rounded-control border-0 px-3 py-1.5 text-body ${i.v === value ? 'bg-primary font-semibold text-white' : 'bg-transparent text-control hover:bg-soft'}`}
        >{i.label}</button>
      ))}
    </div>
  );
}

export function Avatar({ name, src, size = 'size-8' }: { name: string; src?: string; size?: string }) {
  return src
    ? <img src={src} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
    : <span className={`${size} grid shrink-0 place-items-center rounded-full bg-primary-l text-label font-semibold text-primary`}>{initials(name)}</span>;
}

export function Bar({ pct, tone }: { pct: number | null; tone?: 'bad' }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-fin-track">
      <div className={`h-full rounded-full ${tone === 'bad' ? 'bg-bad' : 'bg-primary'}`} style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} />
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-8 text-center text-body text-muted">{children}</div>;
}
