// O'qituvchi kabineti — Oyligim: tanlangan oy bo'yicha hisoblangan ish haqi, kechikish jarimalari, bonus va jarimalar.
// Hisob serverda (backend/src/payroll.ts); server o'qituvchiga faqat o'z qatorini yuboradi.
import { useState, type ReactNode } from 'react';
import { money } from '@/utils/formatters';
import { store } from '@/services/store';
import { Icon } from '@/components/common/Icon';
import { Badge } from '@/components/common/Badge';
import { Empty, Head, panel } from './components/ui';
import { DAY_SHORT, dayMonth, me, today, weekday } from './teacher.logic';

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
type Rec = Record<string, any>;

interface Late { date: string; start: string; came: string; min: number; fine: number }
interface Extra { id: number; date: string; kind: string; amount: number; note: string }

const som = (n: number) => `${money(n)} so'm`;
const mins = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} soat ${m % 60} daq` : `${m} daq`);

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${panel} mb-4 overflow-hidden`}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-row-line px-4 py-3">
        <h3 className="m-0 flex-1 text-heading whitespace-nowrap text-head">{title}</h3>
        {aside && <span className="text-label text-muted max-form:basis-full">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

const Line = ({ label, sub, value, tone }: { label: string; sub?: string; value: string; tone?: 'bad' | 'ok' }) => (
  <div className="flex items-baseline gap-3 py-2">
    <div className="min-w-0 flex-1">
      <div className="text-body text-head">{label}</div>
      {sub && <div className="text-label text-muted">{sub}</div>}
    </div>
    <div className={`text-body font-semibold whitespace-nowrap tabular-nums ${tone === 'bad' ? 'text-bad' : tone === 'ok' ? 'text-ok' : 'text-head'}`}>{value}</div>
  </div>
);

export function TeacherSalary() {
  const t = today();
  const [ym, setYm] = useState(t.slice(0, 7));
  const tid = me().id;
  const p = ((store.data as unknown as Record<string, Rec[]>).payrolls || []).find(x => x.month === ym);
  const units: Rec[] = (p?.units || []).filter((u: Rec) => Number(u.teacherId) === Number(tid));
  const row: Rec | undefined = (p?.teachers || []).find((x: Rec) => Number(x.teacherId) === Number(tid));
  const lates: Late[] = row?.lates || [];
  const extras: Extra[] = row?.extras || [];
  const rule = p?.lateRule as { penalty: number; grace: number } | undefined;
  const amount = row ? Number(row.amount) || 0 : units.reduce((s, u) => s + (Number(u.amount) || 0), 0);
  const lateFine = Number(row?.lateFine) || 0, fine = Number(row?.fine) || 0, bonus = Number(row?.bonus) || 0;
  const net = row?.net != null ? Number(row.net) : amount;
  const monthName = `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
  const shift = (n: number) => { const [y, m] = ym.split('-').map(Number); setYm(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)); };
  const approved = p?.status === 'approved';

  return (
    <>
      <Head
        title="Oyligim"
        sub={!p ? monthName : approved ? `${monthName} · tasdiqlangan` : `${monthName} · oy yakunlanmagan, summa o'zgarishi mumkin`}
      >
        <div className="inline-flex items-center justify-between rounded-control border border-line bg-card">
          <button type="button" title="Oldingi oy" onClick={() => shift(-1)} className="cursor-pointer border-0 bg-transparent px-3 py-2 text-control"><Icon name="back" className="size-4" /></button>
          <button type="button" onClick={() => setYm(t.slice(0, 7))} className="cursor-pointer border-0 bg-transparent px-1 text-body font-semibold whitespace-nowrap text-head">{monthName}</button>
          <button type="button" title="Keyingi oy" disabled={ym >= t.slice(0, 7)} onClick={() => shift(1)} className="cursor-pointer border-0 bg-transparent px-3 py-2 text-control disabled:opacity-35"><Icon name="back" className="size-4 rotate-180" /></button>
        </div>
      </Head>

      {!p || (!units.length && !row) ? (
        <div className={panel}><Empty>{`${monthName} uchun oylik hali hisoblanmagan.`}</Empty></div>
      ) : (
        <>
          {/* Yakuniy summa va uning tarkibi */}
          <section className={`${panel} mb-4 p-4 form:p-5`}>
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-small text-muted">Qo'lingizga tegadi</div>
                <div className="mt-1 text-kpi leading-tight font-bold text-head tabular-nums form:text-[2rem]">{som(net)}</div>
              </div>
              {approved ? <Badge tone="ok">Tasdiqlangan</Badge> : <Badge tone="warn">Hisoblanmoqda</Badge>}
            </div>
            <div className="mt-3 divide-y divide-row-line border-t border-row-line">
              <Line label="Hisoblangan ish haqi" sub={`${units.length} ta guruh/fan bo'yicha`} value={som(amount)} />
              <Line label="Kechikish jarimasi" sub={lates.length ? `${lates.length} marta kechikkansiz` : "Kechikish yo'q"} value={lateFine ? `− ${som(lateFine)}` : som(0)} tone={lateFine ? 'bad' : undefined} />
              {fine > 0 && <Line label="Boshqa jarimalar" value={`− ${som(fine)}`} tone="bad" />}
              {bonus > 0 && <Line label="Bonuslar" value={`+ ${som(bonus)}`} tone="ok" />}
            </div>
          </section>

          {/* Guruhlar bo'yicha hisob */}
          <Section title="Guruhlar bo'yicha" aside={p.minPct ? `Davomati ${p.minPct}% va undan yuqori o'quvchilar hisoblanadi` : undefined}>
            {!units.length ? <Empty>Bu oyda hisoblangan guruh yo'q.</Empty> : (
              <div className="divide-y divide-row-line">
                {units.map((u, i) => {
                  const off = (u.students || []).filter((s: Rec) => !s.counted);
                  const tariff = u.tariffAmount ? `${money(u.tariffAmount)} so'm × o'quvchi${u.formula === 'per_student_lesson' ? ' × dars' : ''}` : 'Tarif belgilanmagan';
                  return (
                    <details key={i} className="group/u">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-row-hover [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                          <div className="text-body font-semibold text-head">{`${u.groupName} — ${u.courseName}${u.sub ? ` (${u.sub})` : ''}`}</div>
                          <div className="mt-0.5 text-label text-muted">{`${u.counted} / ${u.total} o'quvchi hisobga olindi · ${u.lessons} dars · ${tariff}`}</div>
                        </div>
                        <b className="text-body whitespace-nowrap text-head tabular-nums">{money(u.amount)}</b>
                        <span className="flex shrink-0 text-faint transition-transform group-open/u:rotate-180"><Icon name="back" className="size-4 -rotate-90" /></span>
                      </summary>
                      <div className="border-t border-row-line bg-soft px-4 py-2.5">
                        {!off.length ? <div className="py-1 text-small text-ok-ink">Hamma o'quvchi hisobga olindi.</div> : (
                          <>
                            <div className="mb-1 text-label font-semibold text-muted">{`Hisobga olinmaganlar (${off.length})`}</div>
                            {off.map((s: Rec) => (
                              <div key={s.id} className="flex items-baseline gap-3 py-1 text-small">
                                <span className="min-w-0 flex-1 truncate text-head">{s.name}</span>
                                <span className="whitespace-nowrap text-bad">{s.pct != null ? `${s.pct}%` : s.reason}</span>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Kechikishlar */}
          <Section title="Kechikishlar" aside={rule ? `Birinchi darsdan ${rule.grace} daqiqadan ortiq — ${som(rule.penalty)}` : undefined}>
            {!lates.length ? (
              <div className="flex items-center gap-2 px-4 py-4 text-body text-ok-ink"><Icon name="check" className="size-4" />Bu oyda kechikmagansiz.</div>
            ) : (
              <div className="divide-y divide-row-line">
                {lates.map(l => (
                  <div key={l.date} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-12 shrink-0 text-center leading-tight">
                      <div className="text-title font-bold text-head tabular-nums">{Number(l.date.slice(8))}</div>
                      <div className="text-label text-muted">{DAY_SHORT[weekday(l.date)]}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-body text-head">{`Dars ${l.start} · keldingiz ${l.came}`}</div>
                      <div className="text-label text-bad">{`${mins(l.min)} kechikkansiz`}</div>
                    </div>
                    <b className="text-body whitespace-nowrap text-bad tabular-nums">{`− ${money(l.fine)}`}</b>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Qo'lda kiritilgan bonus va jarimalar */}
          {extras.length > 0 && (
            <Section title="Bonus va jarimalar">
              <div className="divide-y divide-row-line">
                {extras.map(e => (
                  <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-body text-head">{e.note || (e.amount < 0 ? 'Jarima' : 'Bonus')}</div>
                      <div className="text-label text-muted">{dayMonth(e.date)}</div>
                    </div>
                    <b className={`text-body whitespace-nowrap tabular-nums ${e.amount < 0 ? 'text-bad' : 'text-ok'}`}>{`${e.amount < 0 ? '−' : '+'} ${money(Math.abs(e.amount))}`}</b>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </>
  );
}
