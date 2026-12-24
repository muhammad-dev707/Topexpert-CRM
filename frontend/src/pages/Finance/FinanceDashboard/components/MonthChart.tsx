// Oxirgi 6 oy: kirim (yashil) va chiqim (qizil) ustunlari
import { MONTHS } from '@/utils/constants';
import { money } from '@/utils/formatters';

export interface MonthBar {
  month: string; // YYYY-MM
  in: number;
  out: number;
}

export function MonthChart({ months }: { months: MonthBar[] }) {
  const mx = Math.max(1, ...months.map(m => Math.max(m.in, m.out)));
  return (
    <>
      <div className="flex h-fin-chart items-end gap-3.5 px-1 pt-2.5 pb-0">
        {months.map(m => (
          <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-fin-bars w-full items-end justify-center gap-0.75">
              <i title={`Kirim ${money(m.in)}`} className="w-2/5 rounded-t-fin-bar bg-fin-in" style={{ height: `${Math.round((m.in / mx) * 100)}%` }} />
              <i title={`Chiqim ${money(m.out)}`} className="w-2/5 rounded-t-fin-bar bg-fin-out" style={{ height: `${Math.round((m.out / mx) * 100)}%` }} />
            </div>
            <small className="text-muted">{MONTHS[Number(m.month.slice(5)) - 1]}</small>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-3.5 text-small">
        <span><i className="inline-block size-2.5 rounded-xs bg-fin-in" /> Kirim</span>
        <span><i className="inline-block size-2.5 rounded-xs bg-fin-out" /> Chiqim (xarajat + ish haqi)</span>
      </div>
    </>
  );
}
