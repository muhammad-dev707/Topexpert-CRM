// Statistika kartalari qatori (eski .stat-row) — pastki oralig'i o'zgaradigan holatlar uchun
import type { ReactNode } from 'react';

export function StatGrid({ children, className = 'mb-3.5' }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-[repeat(auto-fit,minmax(var(--spacing-stat),1fr))] gap-2.5 ${className}`}>{children}</div>;
}
