// Chegirmalar jadvali ustunlari (talaba va guruh sahifalari uchun): guruh, tur, chegirma, muddat, jami, izoh, bekor qilish
import { money } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { Button } from '@/components/common/Button';
import type { Column } from '@/components/common/DataTable';
import { PERIODS, monthLabel, removeDiscount, type Period } from './discounts';

export interface Discount {
  id: number;
  studentId: number;
  groupId: number;
  categoryId?: number | string | null;
  kind?: 'percent' | 'sum' | string;
  value?: number;
  amount?: number;
  period?: Period;
  from?: string;
  to?: string;
  note?: string;
}

export function discountColumns({ student = false, after }: { student?: boolean; after?: () => unknown } = {}): Column<Discount>[] {
  const muted = (t: string) => <small className="text-muted">{t}</small>;
  return [
    ...(student ? [{ label: 'Talaba', render: (d: Discount) => nameOf('students', d.studentId, 'fullname') }] : []),
    { label: 'Guruh', render: d => nameOf('groups', d.groupId) },
    { label: 'Tur', render: d => (d.categoryId ? nameOf('discountCategories', d.categoryId) : <span className="text-muted">—</span>) },
    {
      label: 'Chegirma',
      render: d =>
        d.kind === 'percent' ? <b>{`${d.value}%`}</b>
        : d.kind === 'sum' ? <><b>{money(d.value)}</b> {muted('/ oy')}</>
        : <><b>{money(d.amount)}</b> {muted('bir martalik')}</>,
    },
    {
      label: 'Muddat',
      render: d =>
        d.period ? (
          <>{PERIODS[d.period]}<br />{muted(`${monthLabel(String(d.from).slice(0, 7))}${d.to && d.to !== d.from ? ' — ' + monthLabel(d.to.slice(0, 7)) : ''}`)}</>
        ) : `${d.from || '—'}${d.to ? ' — ' + d.to : ''}`,
    },
    { label: 'Jami', num: true, render: d => <b className="text-ok">{money(d.amount)}</b> },
    { label: 'Izoh', render: d => d.note || '' },
    { label: '', render: d => <Button size="sm" icon="trash" title="Chegirmani bekor qilish" onClick={() => removeDiscount(d.id, after)} /> },
  ];
}
