// Ro'yxatli karta: sarlavha va «Barchasi» havolasi
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/common/Button';
import { Card } from '@/components/common/Card';

export function ListCard({ title, href, empty, children }: { title: string; href: string; empty: string; children: ReactNode[] }) {
  return (
    <Card>
      <div className="flex justify-between">
        <h4 className="mx-0 mt-0 mb-2">{title}</h4>
        <ButtonLink size="sm" href={href}>Barchasi</ButtonLink>
      </div>
      {children.length ? children : <div className="p-6.5 text-center text-bad">{empty}</div>}
    </Card>
  );
}

// Ro'yxat qatori
export const listRow = 'flex items-baseline justify-between gap-3 border-b border-line py-1.25 text-body [&>:first-child]:min-w-0 [&>:last-child]:shrink-0 [&>:last-child]:whitespace-nowrap [&>:last-child]:tabular-nums';
