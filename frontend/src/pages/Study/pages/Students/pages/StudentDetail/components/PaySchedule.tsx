// Yillik to'lov jadvali: 10 oy, oylik = yillik / 10. Har to'lov o'z oyiga yoziladi (monthDebts): yashil — to'langan,
// sariq — qisman, qizil — muddati kelgan to'lanmagan oy
import { MONTHS, monthDebts, money, studyMonths, todayISO, type Rec } from '../../../../../lib/core';

type St = 'paid' | 'part' | 'debt' | 'future';
const box = 'px-0.5 py-1.25 text-label';
// qarz oyi kattaroq: eski uslubda «Joriy qarz» qutisining (div.ps-debt) qoidalari shu katakka ham tushadi
const chip: Record<St, string> = {
  paid: `${box} border-ok-line bg-ok-l text-ok-ink`,
  part: `${box} border-warn-line bg-warn-l text-warn-ink`,
  debt: 'mt-2 px-2.5 py-1.5 text-field border-bad-line bg-bad-l text-bad-ink',
  future: `${box} border-transparent bg-soft-2 text-hint`,
};
const mark: Record<St, string> = { paid: '✓', debt: '!', part: '½', future: '·' };

export function PaySchedule({ student: s, groups: gs }: { student: Rec; groups: Rec[] }) {
  const e = gs.find(x => x.status === 'Aktiv') || gs[0];
  if (!e?.group) return null;
  const d = monthDebts(e, s, studyMonths(e.group));
  const ms = d.studyMonths;
  if (!ms.length || !d.monthly) return null;
  const cur = todayISO().slice(0, 7);
  return (
    <div className="mt-1 mb-3 rounded-card border border-line bg-ps-box p-3">
      <div className="mb-2 flex items-baseline justify-between text-tab">
        <b>To'lov jadvali</b>
        <small className="text-muted">{`${e.group.name} · ${ms.length} oy`}</small>
      </div>
      <div className="grid grid-cols-5 gap-1.25">
        {ms.map(m => {
          const c = d.cells[m]!, due = m <= cur;
          const st: St = !c.own ? 'paid' : c.paid > 0 ? 'part' : due ? 'debt' : 'future';
          const lbl = { paid: "To'langan", debt: 'Qarz', part: `Qisman: ${money(c.paid)}, qoldi ${money(c.own)}`, future: 'Kelgusi oy' }[st];
          const mn = MONTHS[Number(m.slice(5)) - 1];
          return (
            <div
              key={m}
              className={`cursor-default rounded-control border text-center leading-[1.2] ${chip[st]} ${m === cur ? 'shadow-ps-cur' : ''}`}
              title={`${mn} ${m.slice(0, 4)} — ${lbl} (${money(c.fee)}${c.disc ? `, chegirma ${money(c.disc)}` : ''})`}
            >
              <b className="block font-semibold">{mn}</b>
              <small className="text-tiny">{mark[st]}</small>
            </div>
          );
        })}
      </div>
      <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-field">
        <div><small className="block text-tiny text-muted">Yillik</small><b className="text-field">{money(d.yearly)}</b></div>
        <div><small className="block text-tiny text-muted">Oylik</small><b className="text-field">{money(d.monthly)}</b></div>
        <div><small className="block text-tiny text-muted">To'langan</small><b className="text-field text-ok-strong">{money(d.paid)}</b></div>
        <div><small className="block text-tiny text-muted">Qolgan</small><b className="text-field">{money(Math.max(0, d.yearly - d.paid))}</b></div>
      </div>
      {d.debt ? (
        <div className="mt-2 rounded-control bg-bad-l px-2.5 py-1.5 text-field text-bad-ink">Joriy qarz: <b>{`${money(d.debt)} so'm`}</b></div>
      ) : d.paid >= d.yearly ? (
        <div className="mt-2 rounded-control bg-ok-l px-2.5 py-1.5 text-field text-ok-ink">Yillik to'lov to'liq to'langan</div>
      ) : null}
    </div>
  );
}
