// «Chegirma» tabi: chegirmalar jadvali (ustunlar — Moliya bo'limidagi umumiy chegirma ustunlari) va qo'shish
import { useLayoutEffect, useRef } from 'react';
import { store } from '@/shared/legacy';
import { Button } from '@/shared/ui/Button';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Html } from '../../../../../components/Html';
import type { Rec } from '../../../../../lib/core';
import { bindDiscountDel, discountCols } from '../../../../../lib/actions';

// Talaba va guruh sahifalari uchun umumiy: chegirmalar jadvali, bekor qilish tugmalari ulangan
export function DiscountTable({ id, rows, student = false, refresh }: { id: string; rows: Rec[]; student?: boolean; refresh: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current) bindDiscountDel(ref.current, refresh); });
  const cols: Column<Rec>[] = discountCols({ student }).map(c => ({ label: c.label, num: c.num, render: (r, i) => <Html html={c.render(r, i)} /> }));
  return <div ref={ref} className="contents"><DataTable id={id} cols={cols} rows={rows} rowKey={r => r.id} empty="Chegirma berilmagan" /></div>;
}

export function DiscountsTab({ studentId, onAdd, refresh }: { studentId: number; onAdd: () => void; refresh: () => void }) {
  return (
    <>
      <div className="mb-2.5"><Button variant="primary" icon="plus" onClick={onAdd}>Chegirma qo'shish</Button></div>
      <DiscountTable id="sd" rows={(store.data.discounts || []).filter(d => d.studentId === studentId) as Rec[]} refresh={refresh} />
    </>
  );
}
