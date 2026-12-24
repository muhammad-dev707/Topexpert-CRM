// Jadvaldan moliya bo'limlariga nima tarqatilgani va saytda o'quvchisi topilmagan to'lovlar
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type Column } from '@/components/common/DataTable';
import { fdate, money } from '@/utils/formatters';
import { when } from './sheetSummary';

export interface Unmatched { date: string; fio: string; group: string; amount: number; twin?: boolean; _i?: number }
export interface LedgerInfo { at: string; sheet: string; payments: number; incomes: number; expenses: number; salaries: number; unmatchedCount: number; unmatchedSum: number; unmatched: Unmatched[] }

const cols: Column<Unmatched>[] = [
  { label: 'F.I.O (jadvalda)', render: r => <>{r.fio}{r.twin && <small className="text-bad"> — saytda bu ismli 2 ta o'quvchi</small>}</>, sort: r => r.fio },
  { label: 'Guruh', render: r => r.group || '—', sort: r => r.group },
  { label: 'Sana', render: r => fdate(r.date), sort: r => r.date },
  { label: 'Summa', num: true, render: r => money(r.amount), sort: r => r.amount },
];

export function LedgerCard({ info, error }: { info: LedgerInfo | null; error?: string }) {
  const [open, setOpen] = useState(false);
  if (!info && !error) return null;
  return (
    <Card className="mb-3.5">
      <h4 className="m-0 mb-1.5">Moliya bo'limlariga tarqatildi{info && <small className="font-normal text-muted">{` · «${info.sheet}» listidan · ${when(info.at)}`}</small>}</h4>
      {error && <p className="m-0 mb-1.5 text-bad">{`Tarqatishda xato: ${error}`}</p>}
      {info && (
        <>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-body">
            <a href="#/finance/payments">{"To'lovlar: "}<b>{info.payments}</b></a>
            <a href="#/finance/incomes">{'Daromadlar: '}<b>{info.incomes}</b></a>
            <a href="#/finance/expenses">{'Xarajatlar: '}<b>{info.expenses}</b></a>
            <a href="#/finance/salaries">{'Ish haqi: '}<b>{info.salaries}</b></a>
          </div>
          {info.unmatchedCount > 0 && (
            <div className="mt-2.5">
              <p className="m-0 mb-2 text-muted">
                {"O'quvchisi saytda topilmagan to'lovlar: "}<b className="text-bad">{`${info.unmatchedCount} ta, ${money(info.unmatchedSum)} so'm`}</b>
                {". F.I.O jadvaldagidek yozilgan o'quvchi saytga qo'shilsa, uning to'lovlari keyingi yangilanishda o'zi tushadi."}
              </p>
              <Button size="sm" onClick={() => setOpen(!open)}>{open ? 'Yopish' : "Ro'yxatni ko'rish"}</Button>
              {open && <div className="mt-2.5"><DataTable id="ledgerUnmatched" cols={cols} rows={info.unmatched.map((u, i) => ({ ...u, _i: i }))} perPage={25} rowKey={r => r._i ?? 0} /></div>}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
