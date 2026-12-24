// «Qarzdorlik» tabi: har guruh bo'yicha oyma-oy — oylik to'lov, to'langan, qarz (guruhdagi «Qarzdorlik» tabi bilan bir xil hisob)
import { Badge } from '@/shared/ui/Badge';
import { ButtonLink } from '@/shared/ui/Button';
import { Stat } from '@/shared/ui/Stat';
import { Empty } from '../../../../../components/Empty';
import { StatGrid } from '../../../../../components/StatBox';
import { dn, tblCls, tdCls, thCls, thFoot, thL } from '../../../../../components/table';
import { monthDebts, monthName, money, studyMonths, todayISO, type Enr, type Rec } from '../../../../../lib/core';

export function DebtTab({ student: s, groups: gs }: { student: Rec; groups: Enr[] }) {
  const ens = gs.filter(e => e.group && e.status !== 'Sinov');
  if (!ens.length) return <Empty>Qarzdorlik hisoblanadigan guruh yo'q (sinov darsidagi guruhlar hisoblanmaydi)</Empty>;
  const curM = todayISO().slice(0, 7);
  return (
    <>
      {ens.map(e => {
        const d = monthDebts(e, s, studyMonths(e.group));
        const list = d.months.filter(m => d.cells[m]);
        const due = list.filter(m => m <= curM), unpaid = due.filter(m => d.cells[m]!.own > 0).length;
        const fee = list.reduce((x, m) => x + d.cells[m]!.fee, 0), paid = list.reduce((x, m) => x + d.cells[m]!.paid, 0);
        const left = list.reduce((x, m) => x + d.cells[m]!.own, 0), over = Math.max(0, paid - fee);
        const foot = thFoot;
        return (
          <div key={e.id} className="mb-4.5">
            <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
              <b>{e.group!.name}</b>
              <ButtonLink size="sm" href={`#/groups/${e.groupId}`}>Guruhga o'tish</ButtonLink>
            </div>
            <StatGrid className="mb-2.5">
              <Stat label="Jami qarz (joriy oygacha)" value={money(d.debt)} />
              <Stat label="To'lanmagan oylar" value={`${unpaid} / ${due.length}`} />
              <Stat label="To'langan" value={money(d.paid)} />
              <Stat label="Yillik shartnoma" value={money(d.yearly)} />
            </StatGrid>
            <div className="overflow-x-auto">
              <table className={tblCls}>
                <thead>
                  <tr>
                    <th className={thL}>Oy</th>
                    <th className={`${thCls} ${dn}`}>Oylik to'lov</th>
                    <th className={`${thCls} ${dn}`}>To'langan</th>
                    <th className={`${thCls} ${dn}`}>Qarz</th>
                    <th className={thL}>Holati</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(m => {
                    const c = d.cells[m]!, fut = m > curM, own = fut ? 0 : c.own, paidM = c.paid;
                    const td = `${tdCls} ${m === curM ? 'bg-soft' : ''}`;
                    const st = fut
                      ? paidM >= c.fee ? <Badge tone="ok">Oldindan to'langan</Badge> : <Badge>Kelgusi oy</Badge>
                      : !c.own ? <Badge tone="ok">To'langan</Badge> : paidM > 0 ? <Badge tone="warn">Qisman</Badge> : <Badge tone="bad">Qarz</Badge>;
                    return (
                      <tr key={m}>
                        <td className={td}>{m === curM ? <>{`${monthName(m)} `}<small className="text-muted">(joriy)</small></> : monthName(m)}</td>
                        <td className={`${td} ${dn}`}>{c.disc ? <>{`${money(c.fee)} `}<small className="text-ok" title="Chegirma">{`−${money(c.disc)}`}</small></> : money(c.fee)}</td>
                        <td className={`${td} ${dn} text-ok`}>{money(Math.max(0, paidM))}</td>
                        <td className={`${td} ${dn}`}>{own ? <b className="text-bad">{money(own)}</b> : '—'}</td>
                        <td className={td}>{st}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th className={`${foot} text-left`}>{`Jami (${list.length} oy)`}</th>
                    <th className={`${foot} ${dn}`}>{money(fee)}</th>
                    <th className={`${foot} ${dn}`}>{money(paid)}</th>
                    <th className={`${foot} ${dn}`}>{left ? <b className="text-bad">{money(left)}</b> : '0'}</th>
                    <th className={`${foot} text-left`}>{!left ? <Badge tone="ok">{`To'liq to'langan${over ? ` (+${money(over)})` : ''}`}</Badge> : <Badge tone="warn">{`To'lanishi kerak: ${money(left)}`}</Badge>}</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        );
      })}
      {ens.length > 1 && <p className="text-small text-muted">Talaba bir nechta guruhda: balans umumiy, shuning uchun to'lovlar har bir guruh jadvalida alohida taqsimlanmagan.</p>}
    </>
  );
}
