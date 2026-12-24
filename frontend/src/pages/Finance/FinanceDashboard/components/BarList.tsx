// Gorizontal ustunli ro'yxat (eski barChart): tartib raqami, nomi, ustun, qiymat
export interface BarItem {
  label: string;
  value: number;
  fmt?: string;
}

export function BarList({ items }: { items: BarItem[] }) {
  if (!items.length) return <div className="p-6.5 text-center text-bad">Ma'lumot yo'q</div>;
  const m = Math.max(1, ...items.map(i => i.value));
  return (
    <>
      {items.map((i, k) => (
        <div key={k} className="grid grid-cols-[var(--spacing-fin-rank)_1fr_2fr_var(--spacing-fin-value)] items-center gap-2 py-1.5 text-body">
          <span className="text-muted">{k + 1}</span>
          <span>{i.label}</span>
          <div className="h-2.25 overflow-hidden rounded-badge bg-chip">
            <i className="block h-full rounded-badge bg-primary" style={{ width: `${Math.round((i.value / m) * 100)}%` }} />
          </div>
          <b>{i.fmt ?? i.value}</b>
        </div>
      ))}
    </>
  );
}
