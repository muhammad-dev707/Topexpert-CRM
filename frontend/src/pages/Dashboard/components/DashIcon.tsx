// Rangli fonli ikonka qutisi (ko'rsatkich kartasi va panel sarlavhasida); rang — kartaning o'z rangi
import type { CSSProperties } from 'react';
import { Icon } from '@/components/common/Icon';

export function DashIcon({ name, color }: { name: string; color: string }) {
  return (
    <span className="grid size-8 flex-none place-items-center rounded-icon bg-kpi-ico text-white shadow-kpi-ico" style={{ '--kpi-c': color } as CSSProperties}>
      <Icon name={name} className="size-4.25" />
    </span>
  );
}
