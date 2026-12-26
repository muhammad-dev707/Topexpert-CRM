// Gorizontal ustunli grafik (eski barChart): tartib raqami, nomi, ustun, qiymati
import type { ReactNode } from 'react';

export interface BarItem {
  label: string;
  value: number;
  fmt?: ReactNode;
}

export function BarRows({ items, max, green = false }: { items: BarItem[]; max?: number; green?: boolean }) {
  const m = max || Math.max(1, ...items.map(i => i.value));
  if (!items.length) return <div className="p-6.5 text-center text-bad">Ma'lumot yo'q</div>;
  return (
    <>
      {items.map((i, k) => (
        <div key={k} className="grid grid-cols-[var(--spacing-bar-n)_minmax(0,3fr)_minmax(2.5rem,2fr)_auto] items-center gap-2 py-1.5 text-body">
          <span className="text-muted">{k + 1}</span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{i.label}</span>
          <div className="h-2.25 overflow-hidden rounded-badge bg-chip">
            <i className={`block h-full rounded-badge ${green ? 'bg-chart-in' : 'bg-primary'}`} style={{ width: `${Math.round(i.value / m * 100)}%` }} />
          </div>
          <b className="min-w-bar-v text-right whitespace-nowrap tabular-nums">{i.fmt ?? i.value}</b>
        </div>
      ))}
    </>
  );
}
