// Gorizontal ustunli ro'yxat: tartib raqami, nomi, ustun, qiymat. Bo'sh bo'lsa — «Ma'lumot yo'q»
import type { BarItem } from '../../dashboard.logic';

export function BarChart({ items, green = false }: { items: BarItem[]; green?: boolean }) {
  if (!items.length) return <div className="p-6.5 text-center text-bad">Ma'lumot yo'q</div>;
  const m = Math.max(1, ...items.map(i => i.value));
  return (
    <>
      {items.map((i, k) => (
        <div key={k} className="grid grid-cols-[var(--spacing-bar-index)_1fr_2fr_var(--spacing-bar-value)] items-center gap-2 py-1.5 text-body">
          <span className="text-muted">{k + 1}</span>
          <span>{i.label}</span>
          <div className="h-bar overflow-hidden rounded-badge bg-chip">
            <i className={`block h-full rounded-badge ${green ? 'bg-chart-green' : 'bg-primary'}`} style={{ width: `${Math.round(i.value / m * 100)}%` }} />
          </div>
          <b>{i.fmt ?? i.value}</b>
        </div>
      ))}
    </>
  );
}
