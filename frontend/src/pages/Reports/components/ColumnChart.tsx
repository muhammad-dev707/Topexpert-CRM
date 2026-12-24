// Oylar bo'yicha vertikal ustunli grafik (eski .chartbars) va rang izohi (.legend)
export interface ColumnBar {
  pct: number;
  className: string;
  title?: string;
}

export function ColumnChart({ groups, legend }: { groups: { label: string; bars: ColumnBar[] }[]; legend: [label: string, className: string][] }) {
  return (
    <>
      <div className="flex h-chart items-end gap-2.5 px-1 py-2.5">
        {groups.map((g, k) => (
          <div key={k} className="relative flex h-full flex-1 items-end gap-0.75">
            {g.bars.map((b, j) => (
              <i key={j} className={`block min-h-0.5 flex-1 rounded-t-sm ${b.className}`} style={{ height: `${b.pct}%` }} title={b.title} />
            ))}
            <span className="absolute inset-x-0 -bottom-4.5 text-center text-caption text-muted">{g.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-5.5 flex gap-3.5 text-small">
        {legend.map(([l, c]) => (
          <span key={l}><i className={`mr-1.25 inline-block size-2.5 rounded-dot ${c}`} />{l}</span>
        ))}
      </div>
    </>
  );
}
