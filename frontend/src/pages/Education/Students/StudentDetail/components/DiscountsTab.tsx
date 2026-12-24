// «Chegirma» tabi: chegirmalar jadvali (ustunlar — Moliya bo'limidagi umumiy chegirma ustunlari) va qo'shish
import { store } from '@/services/store';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import type { Rec } from '../../../lib/core';
import { discountColumns } from '@/pages/Finance/Discounts';

// Talaba va guruh sahifalari uchun umumiy: chegirmalar jadvali, bekor qilish tugmalari ulangan
export function DiscountTable({ id, rows, student = false, refresh }: { id: string; rows: Rec[]; student?: boolean; refresh: () => void }) {
  const cols = discountColumns({ student, after: refresh }) as unknown as Column<Rec>[];
  return <DataTable id={id} cols={cols} rows={rows} rowKey={r => r.id} empty="Chegirma berilmagan" />;
}

export function DiscountsTab({ studentId, onAdd, refresh }: { studentId: number; onAdd: () => void; refresh: () => void }) {
  return (
    <>
      <div className="mb-2.5"><Button variant="primary" icon="plus" onClick={onAdd}>Chegirma qo'shish</Button></div>
      <DiscountTable id="sd" rows={(store.data.discounts || []).filter(d => d.studentId === studentId) as Rec[]} refresh={refresh} />
    </>
  );
}
