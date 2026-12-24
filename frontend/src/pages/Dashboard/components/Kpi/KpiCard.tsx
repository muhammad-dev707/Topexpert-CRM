// Ko'rsatkich kartasi: ikonka, nomi, qiymati va (bo'lsa) kichik grafik. Bosilsa tegishli bo'limga o'tadi
import type { KeyboardEvent, ReactNode } from 'react';
import { DashIcon } from '../DashIcon';

export type KpiSize = 'md' | 'sm' | 'debt';
const valSize: Record<KpiSize, string> = { md: 'text-kpi', sm: 'text-kpi-sm', debt: 'text-kpi-debt' };

interface Props {
  label: string;
  value: ReactNode;
  icon: string;
  color: string;
  href: string;
  size?: KpiSize;
  extra?: ReactNode;
}

export function KpiCard({ label, value, icon, color, href, size = 'md', extra }: Props) {
  const go = () => { location.hash = '#' + href; };
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={go}
      onKeyDown={key}
      className="cursor-pointer rounded-card bg-card p-3.5 shadow-card transition-[border-color,translate,box-shadow] duration-150 ease-css hover:-translate-y-0.5 hover:shadow-kpi-hover focus-visible:-translate-y-0.5 focus-visible:shadow-kpi-hover focus-visible:outline-none"
    >
      <div className="mb-2.5 flex items-center gap-2 text-field font-medium text-control">
        <DashIcon name={icon} color={color} />
        {label}
      </div>
      <div className={`font-bold text-head ${valSize[size]}`}>{value}</div>
      {extra}
    </div>
  );
}
