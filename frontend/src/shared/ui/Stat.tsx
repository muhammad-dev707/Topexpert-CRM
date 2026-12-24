// Statistika kartalari qatori (.stat-row / .stat)
import type { ReactNode } from 'react';

export function StatRow({ children }: { children: ReactNode }) {
  return <div className="mb-3.5 grid grid-cols-[repeat(auto-fit,minmax(var(--spacing-stat),1fr))] gap-2.5">{children}</div>;
}

// Qiymat har doim sarlavha rangida (eski .stat b — .pos/.neg ranglari ham shu rang bilan bosilgan edi)
export function Stat({ label, value, extra }: { label: string; value: ReactNode; extra?: ReactNode }) {
  return (
    <div className="rounded-stat border border-line bg-white px-3 py-2.5">
      <small className="block text-caption tracking-caption text-muted uppercase">{label}</small>
      <b className="text-stat text-head">{value}</b> {extra}
    </div>
  );
}
