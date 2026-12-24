// Guruhdagi holat belgisi: Aktiv — asosiy rang, Sinov — ko'k, Muzlatilgan — sariq, boshqasi — kulrang
import { Badge } from '@/components/common/Badge';

export function StatusBadge({ status }: { status: string }) {
  const tone = status === 'Aktiv' ? 'pri' : status === 'Sinov' ? 'info' : status === 'Muzlatilgan' ? 'warn' : 'default';
  return <Badge tone={tone}>{status}</Badge>;
}
