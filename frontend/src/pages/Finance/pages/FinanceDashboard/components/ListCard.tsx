// Ro'yxatli karta: sarlavha va «Barchasi» havolasi
import type { ReactNode } from 'react';
import { ButtonLink } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';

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
export const listRow = 'flex justify-between border-b border-line py-1.25 text-body';
