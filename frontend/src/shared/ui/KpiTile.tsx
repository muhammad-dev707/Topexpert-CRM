// Ko'rsatkich kartalari (eski .kpi-grid / .card.kpi): hisobotlar, xodimlar davomati, moliya jadvali
import type { CSSProperties, ReactNode } from 'react';

export function KpiGrid({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] gap-3.5 ${className}`}>{children}</div>;
}

// Qiymat rangi har doim sarlavha rangida (eski .kpi .val — .pos/.neg uni bosib o'ta olmas edi); small — eski .val.sm
export function KpiTile({ label, value, small = false, valueClassName, sub, style }: {
  label: ReactNode;
  value: ReactNode;
  small?: boolean;
  valueClassName?: string;
  sub?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className="rounded-card bg-card p-3.5 shadow-card" style={style}>
      <div className="mb-2.5 flex items-center gap-2 text-field font-medium text-control">{label}</div>
      <div className={`font-bold text-head ${valueClassName ?? (small ? 'text-heading' : 'text-kpi')}`}>{value}</div>
      {sub}
    </div>
  );
}
