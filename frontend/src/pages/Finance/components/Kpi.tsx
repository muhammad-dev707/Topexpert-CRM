// Moliya ko'rsatkich kartalari (eski .kpi-grid / .card.kpi)
import type { ReactNode } from 'react';
import { Icon } from '@/components/common/Icon';

// Kartalar to'ri; mb — pastki bo'shliq klassi
export function KpiGrid({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] gap-3.5 ${className}`}>{children}</div>;
}

export const kpiBox = 'rounded-card bg-card p-3.5 shadow-card';
export const kpiTop = 'mb-2.5 flex items-center gap-2 text-field font-medium text-control';
// qiymat: o'lchami alohida beriladi (odatda text-kpi)
export const kpiVal = 'font-bold text-head';

// Chap chetida rangli chiziq; accent — chiziq rangi klassi (border-l-…); href bo'lsa — butun karta havola
export function KpiCard({ title, value, sub, accent, href, valueClass = 'text-fin-kpi' }: { title: ReactNode; value: ReactNode; sub?: ReactNode; accent: string; href?: string; valueClass?: string }) {
  const body = (
    <>
      <div className={kpiTop}>{title}</div>
      <div className={`${kpiVal} ${valueClass}`}>{value}</div>
      {sub ? <small className="text-muted">{sub}</small> : null}
    </>
  );
  const cls = `${kpiBox} border-l-4 ${accent} text-inherit no-underline`;
  return href ? <a href={'#' + href} className={cls}>{body}</a> : <div className={cls}>{body}</div>;
}

// Rangli ikonka qutisi (eski .kpi .ico, rangi --c); color — [--fin-c:…] klassi
export function KpiIcon({ name, color }: { name: string; color: string }) {
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-icon bg-(--fin-c) text-white shadow-fin-icon ${color}`}>
      <Icon name={name} className="size-4.25 shrink-0 align-[-0.2em]" />
    </span>
  );
}
