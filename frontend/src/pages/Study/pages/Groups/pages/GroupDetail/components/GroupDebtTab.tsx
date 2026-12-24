// «Qarzdorlik» tabi: oyma-oy. Talaba to'lovi (balans + yechilgan oylar) eng eski oydan boshlab taqsimlanadi;
// har oy katagida shu oyning to'lanmagan qismi; «Jami qarz» = oylar yig'indisi (talaba sahifasidagi «To'lov jadvali» bilan bir xil hisob)
import { exportCsv } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Stat } from '@/shared/ui/Stat';
import { Empty } from '../../../../../components/Empty';
import { StatGrid } from '../../../../../components/StatBox';
import { dn, tblCls, tdCls, thCls, thL } from '../../../../../components/table';
import { MONTHS, groupPrice, money, monthDebts, monthName, studyMonths, sum, todayISO, type DebtCell, type Enr, type Rec } from '../../../../../lib/core';

type Row = { e: Enr & { student: Rec } } & ReturnType<typeof monthDebts>;

export function debtData(g: Rec, sts: (Enr & { student: Rec })[]) {
  const months = studyMonths(g).filter(m => m <= todayISO().slice(0, 7));
  return { months, rows: sts.map(e => ({ e, ...monthDebts({ ...e, group: g }, e.student, months) })) as Row[] };
}

const mname = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(2, 4)}`;

function Cell({ c }: { c: DebtCell | null | undefined }) {
  if (!c) return <td className={`${tdCls} ${dn} text-muted`}>—</td>;
  if (!c.fee) return <td className={`${tdCls} ${dn} text-muted`} title="To'liq chegirma">0</td>;
  if (!c.own) return <td className={`${tdCls} ${dn} font-bold text-ok`} title="To'langan">{money(c.fee)}</td>;
  return <td className={`${tdCls} ${dn}`} title={c.paid ? `Qisman to'langan: ${money(c.paid)}` : undefined}><b className="text-bad">{money(c.own)}</b></td>;
}

export function GroupDebtTab({ group: g, sts, debtOnly, setDebtOnly }: { group: Rec; sts: (Enr & { student: Rec })[]; debtOnly: boolean; setDebtOnly: (v: boolean) => void }) {
  const { months, rows } = debtData(g, sts);
  const shown = debtOnly ? rows.filter(r => r.debt > 0) : rows;
  const total = sum(rows, r => r.debt), cnt = rows.filter(r => r.debt > 0).length;
  const exportDebt = () => exportCsv<Row>(`qarzdorlik-${g.name}`, [
    { label: 'Talaba', csv: r => r.e.student.fullname },
    { label: 'Telefon', csv: r => r.e.student.phone || '' },
    ...months.map(m => ({ label: monthName(m), csv: (r: Row) => (r.cells[m] ? r.cells[m]!.own : '') })),
    { label: 'Jami qarz', csv: r => r.debt },
  ], shown);
  return (
    <>
      <StatGrid className="mb-3">
        <Stat label="Guruh bo'yicha jami qarz" value={money(total)} />
        <Stat label="Qarzdorlar" value={`${cnt} / ${rows.length}`} />
        <Stat label="Oylik to'lov" value={money(groupPrice(g))} />
      </StatGrid>
      <div className="mb-2.5 flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={debtOnly} onChange={e => setDebtOnly(e.target.checked)} /> Faqat qarzdorlar</label>
        <span className="text-field text-muted">Yashil — to'langan oy, qizil — shu oyning to'lanmagan summasi, «Jami qarz» — qizillar yig'indisi</span>
        <span className="flex-1" />
        <Button size="sm" icon="download" onClick={exportDebt}>Excelga eksport</Button>
      </div>
      {!months.length ? <Empty>Guruhning o'qish muddati hali boshlanmagan</Empty> : (
        <div className="overflow-x-auto">
          <table className={tblCls}>
            <thead>
              <tr>
                <th className={thL}>T/r</th>
                <th className={thL}>Talaba</th>
                {months.map(m => <th key={m} className={`${thCls} ${dn}`}>{mname(m)}</th>)}
                <th className={`${thCls} ${dn}`}>Jami qarz</th>
              </tr>
            </thead>
            <tbody>
              {shown.length ? shown.map((r, i) => (
                <tr key={r.e.id}>
                  <td className={tdCls}>{i + 1}</td>
                  <td className={tdCls}><a href={`#/students/${r.e.studentId}`}>{r.e.student.fullname}</a>{r.e.status === 'Sinov' && <>{' '}<Badge tone="info">Sinov</Badge></>}</td>
                  {months.map(m => <Cell key={m} c={r.cells[m]} />)}
                  <td className={`${tdCls} ${dn}`}><b className={r.debt ? 'text-bad' : 'text-ok'}>{money(r.debt)}</b></td>
                </tr>
              )) : (
                <tr><td colSpan={months.length + 3} className={`${tdCls} p-3.5! text-center text-muted`}>{debtOnly ? "Qarzdor o'quvchi yo'q" : "Guruhda o'quvchi yo'q"}</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <th className={thL} />
                <th className={thL}>Jami</th>
                {months.map(m => <th key={m} className={`${thCls} ${dn}`}>{money(sum(shown, r => r.cells[m]?.own || 0))}</th>)}
                <th className={`${thCls} ${dn}`}>{money(sum(shown, r => r.debt))}</th>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </>
  );
}
