// O'qituvchi kabineti — Dars jadvali: haftalik to'r (paralar × kunlar), faqat o'qituvchining o'z darslari.
// Telefonda — kunlar ro'yxati.
import { useEffect, useState } from 'react';
import { Icon } from '@/components/common/Icon';
import { Button } from '@/components/common/Button';
import { Empty, Head, panel } from './components/ui';
import { addDays, dayMonth, DAY_SHORT, lessonDone, lessonGroups, lessonsOn, loadTT, mondayOf, nowMin, today, toMin, type Lesson } from './teacher.logic';

type State = 'done' | 'miss' | 'now' | 'plan';
function stateOf(l: Lesson): State {
  const t = today(), nm = nowMin();
  if (l.date === t && toMin(l.start) <= nm && nm < toMin(l.end)) return 'now';
  const past = l.date < t || (l.date === t && toMin(l.end) <= nm);
  if (!past) return 'plan';
  const d = lessonDone(l);
  return d.att && d.grade ? 'done' : 'miss';
}
const LOOK: Record<State, [string, string, string]> = {
  done: ['bg-soft border-transparent border-l-3 border-l-ok', 'text-ok', "O'tilgan"],
  miss: ['bg-card border-line border-l-3 border-l-bad', 'text-bad', 'Baho kiritilmagan'],
  now: ['bg-primary border-primary text-white', 'text-white', 'Hozir'],
  plan: ['bg-card border-line border-l-3 border-l-primary', 'text-primary', 'Rejada'],
};

function Cell({ l }: { l: Lesson }) {
  const s = l.cancelled ? 'plan' : stateOf(l);
  const [box, tone, label] = LOOK[s];
  const now = s === 'now';
  const d = lessonDone(l);
  return (
    <a href={l.groupIds[0] ? `#/teacher/journal/${l.groupIds[0]}` : undefined} className={`block rounded-control border p-2.5 no-underline ${box}`}>
      <b className={`block text-body ${now ? 'text-white' : 'text-head'}`}>{lessonGroups(l)}</b>
      <div className={`text-label ${now ? 'text-white/90' : 'text-control'}`}>{l.subject}</div>
      <div className={`text-label ${now ? 'text-white/80' : 'text-muted'}`}>{l.room}</div>
      <div className={`mt-2 text-label font-semibold ${l.cancelled ? 'text-muted' : tone}`}>{l.cancelled ? 'Bekor qilingan' : s === 'miss' && !d.att ? 'Davomat qilinmagan' : label}</div>
    </a>
  );
}

export function TeacherSchedule() {
  const [mon, setMon] = useState(mondayOf(today()));
  const [week, setWeek] = useState<Lesson[][] | null>(null);
  useEffect(() => {
    loadTT().then(tt => setWeek([1, 2, 3, 4, 5, 6].map(i => lessonsOn(tt, addDays(mon, i - 1)))));
  }, [mon]);
  const days = [1, 2, 3, 4, 5, 6].map(i => addDays(mon, i - 1));
  const all = (week || []).flat();
  // qatorlar: para raqami (bo'lmasa boshlanish vaqti) bo'yicha
  const slots = [...new Map(all.map(l => [l.para != null ? `p${l.para}` : l.start, { key: l.para != null ? `p${l.para}` : l.start, para: l.para, start: l.start, end: l.end }])).values()]
    .sort((a, b) => toMin(a.start) - toMin(b.start));
  const slotOf = (l: Lesson) => (l.para != null ? `p${l.para}` : l.start);
  const t = today();
  const done = all.filter(l => !l.cancelled && stateOf(l) === 'done').length;
  const miss = all.filter(l => !l.cancelled && stateOf(l) === 'miss').length;

  return (
    <>
      <Head title="Dars jadvali" sub={`${dayMonth(days[0])} – ${dayMonth(days[5])}`}>
        <div className="inline-flex items-center justify-between gap-1 rounded-control border border-line bg-card">
          <button type="button" title="Oldingi hafta" onClick={() => setMon(addDays(mon, -7))} className="cursor-pointer border-0 bg-transparent px-2 py-2 text-control"><Icon name="back" className="size-4" /></button>
          <button type="button" onClick={() => setMon(mondayOf(t))} className="cursor-pointer border-0 bg-transparent px-1 text-body font-semibold text-head">{mon === mondayOf(t) ? 'Shu hafta' : 'Bugunga'}</button>
          <button type="button" title="Keyingi hafta" onClick={() => setMon(addDays(mon, 7))} className="cursor-pointer border-0 bg-transparent px-2 py-2 text-control"><Icon name="back" className="size-4 rotate-180" /></button>
        </div>
        <Button icon="print" className="max-form:hidden" onClick={() => print()}>Chop etish</Button>
      </Head>
      <div className="mb-4 grid grid-cols-3 gap-2 form:flex form:flex-wrap form:gap-3">
        {[[all.filter(l => !l.cancelled).length, 'haftalik dars'], [done, "o'tilgan"], [miss, 'kiritilmagan']].map(([n, l]) => (
          <div key={String(l)} className={`${panel} flex flex-col gap-0.5 px-3 py-2.5 form:flex-row form:items-baseline form:gap-2 form:px-4 form:py-3`}><b className={`text-stat ${l === 'kiritilmagan' && Number(n) > 0 ? 'text-bad' : 'text-head'}`}>{n}</b><span className="text-small text-muted">{l === 'kiritilmagan' ? 'baho yoki davomat kiritilmagan' : l}</span></div>
        ))}
      </div>
      {week == null ? <div className={panel}><Empty>Yuklanmoqda…</Empty></div> : !all.length ? (
        <div className={panel}><Empty>Bu haftada jadvalda darsingiz yo'q. Dars jadvalini O'quv bo'limi tuzadi.</Empty></div>
      ) : (
        <>
          <div className={`${panel} overflow-x-auto max-form:hidden`}>
            <table className="w-full min-w-[900px] table-fixed border-collapse">
              <thead>
                <tr>
                  <th className="w-24 border-b border-line px-3 py-2.5 text-left text-label font-medium text-muted">Para</th>
                  {days.map((d, i) => (
                    <th key={d} className={`border-b border-line px-2 py-2.5 text-left text-body font-semibold ${d === t ? 'bg-primary-l text-primary' : 'text-head'}`}>{`${DAY_SHORT[i + 1]}, ${Number(d.slice(8))}`}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map(s => (
                  <tr key={s.key}>
                    <td className="border-b border-row-line px-3 py-2.5 align-top"><b className="block text-body text-head">{s.para ? `${s.para}-para` : s.start}</b><small className="text-muted">{`${s.start}–${s.end}`}</small></td>
                    {days.map((d, i) => (
                      <td key={d} className={`border-b border-row-line p-1.5 align-top ${d === t ? 'bg-primary-l/40' : ''}`}>
                        <div className="flex flex-col gap-1.5">{(week[i] || []).filter(l => slotOf(l) === s.key).map(l => <Cell key={l.id} l={l} />)}</div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 form:hidden">
            {days.map((d, i) => (week[i] || []).length > 0 && (
              <section key={d} className={`${panel} p-3`}>
                <h3 className={`m-0 mb-2 text-body ${d === t ? 'text-primary' : 'text-head'}`}>{`${DAY_SHORT[i + 1]}, ${dayMonth(d)}`}</h3>
                <div className="flex flex-col gap-2">
                  {week[i].map(l => (
                    <div key={l.id} className="grid grid-cols-[64px_1fr] items-start gap-2">
                      <small className="pt-2.5 text-muted">{`${l.start}`}<br />{l.end}</small><Cell l={l} />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
