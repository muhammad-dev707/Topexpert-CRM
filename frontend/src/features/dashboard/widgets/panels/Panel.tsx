// Dashboard paneli: sarlavha (ikonka bilan) va «Batafsil» havolasi
import type { ReactNode } from 'react';
import { ButtonLink } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { DashIcon } from '../DashIcon';

export function PanelTitle({ icon, color, children }: { icon: string; color: string; children: ReactNode }) {
  return <h4 className="m-0 flex items-center gap-2.5 text-dash"><DashIcon name={icon} color={color} />{children}</h4>;
}

export function Panel({ icon, color, title, more, children }: { icon: string; color: string; title: ReactNode; more: string; children: ReactNode }) {
  return (
    <Card>
      <div className="flex justify-between">
        <PanelTitle icon={icon} color={color}>{title}</PanelTitle>
        <ButtonLink size="sm" href={more}>Batafsil</ButtonLink>
      </div>
      {children}
    </Card>
  );
}
