// O'qituvchi kabineti — NB ro'yxati: guruh o'quvchilari qaysi kuni, qaysi fandan dars qoldirgani (sababsiz / sababli) va kechikkani.
import { useState } from 'react';
import { nameOf } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { Avatar, Empty, Head, panel, Pills } from './components/ui';
import { addDays, attOf, DAY_SHORT, dayMonth, downloadCsv, groupCode, markOf, myGroups, studentsOf, today, weekday, type Rec } from './teacher.logic';

type Period = 'month' | '30' | 'all';
type Kind = 'all' | 'Kelmadi' | 'Sababli' | 'Kechikdi';
const KIND_LABEL: Record<Exclude<Kind, 'all'>, string> = { Kelmadi: 'nb (sababsiz)', Sababli: 'sababli', Kechikdi: 'kechikdi' };
const CHIP: Record<Exclude<Kind, 'all'>, string> = { Kelmadi: 'bg-bad-l text-bad', Sababli: 'bg-info-l text-info', Kechikdi: 'bg-warn-l text-warn-ink' };

export function TeacherAbsences() {
  const groups = myGroups();
  const t = today();
  const [gid, setGid] = useState<number>(groups[0]?.id ?? 0);
  const [period, setPeriod] = useState<Period>('month');
  const [kind, setKind] = useState<Kind>('all');
  const [open, setOpen] = useState<number | null>(null);
  if (!groups.length) return <><Head title="NB ro'yxati" /><div className={panel}><Empty>Sizga hali guruh biriktirilmagan.</Empty></div></>;

  const from = period === 'month' ? `${t.slice(0, 7)}-01` : period === '30' ? addDays(t, -29) : '';
  const recs = attOf(gid)
    .filter(a => (!from || a.date >= from) && a.date <= t)
    .map(a => ({ a, m: markOf(a) }))
    .filter(x => x.m === 'Kelmadi' || x.m === 'Sababli' || x.m === 'Kechikdi') as { a: Rec; m: Exclude<Kind, 'all'> }[];
  const shown = recs.filter(x => kind === 'all' || x.m === kind);
  const rows = studentsOf(gid)
    .map(s => {
      const mine = shown.filter(x => x.a.studentId === s.id).sort((p, q) => q.a.date.localeCompare(p.a.date));
      const all = recs.filter(x => x.a.studentId === s.id);
      return { s, mine, nb: all.filter(x => x.m === 'Kelmadi').length, exc: all.filter(x => x.m === 'Sababli').length, late: all.filter(x => x.m === 'Kechikdi').length };
    })
    .filter(r => r.mine.length)
    .sort((p, q) => q.nb - p.nb || q.mine.length - p.mine.length || String(p.s.fullname).localeCompare(String(q.s.fullname)));
  const tot = { nb: recs.filter(x => x.m === 'Kelmadi').length, exc: recs.filter(x => x.m === 'Sababli').length, late: recs.filter(x => x.m === 'Kechikdi').length };
  const subj = (a: Rec) => (a.subjectId != null ? nameOf('courses', a.subjectId) : '') || '';
  const exportCsv = () => downloadCsv(`nb-${groupCode(gid)}-${t}.csv`, [
    ["O'quvchi", 'Sana', 'Hafta kuni', 'Fan', 'Holat'],
    ...rows.flatMap(r => r.mine.map(x => [String(r.s.fullname), x.a.date, DAY_SHORT[weekday(x.a.date)], subj(x.a), KIND_LABEL[x.m]])),
  ]);

  return (
    <>
      <Head title="NB ro'yxati" sub={`${groupCode(gid)} · ${period === 'month' ? 'shu oy' : period === '30' ? 'oxirgi 30 kun' : 'butun davr'}`}>
        <Button icon="download" onClick={exportCsv} disabled={!rows.length}><span className="max-form:hidden">Excelga yuklash</span><span className="form:hidden">Excel</span></Button>
      </Head>

      <div className="mb-3 flex flex-wrap items-center gap-2 max-form:flex-col max-form:items-stretch">
        <div className="max-form:overflow-x-auto"><Pills items={groups.map(g => ({ v: g.id, label: groupCode(g.id) }))} value={gid} onChange={v => { setGid(v); setOpen(null); }} /></div>
        <div className="max-form:overflow-x-auto"><Pills items={[{ v: 'month' as Period, label: 'Shu oy' }, { v: '30' as Period, label: '30 kun' }, { v: 'all' as Period, label: 'Hammasi' }]} value={period} onChange={setPeriod} /></div>
      </div>

      {/* Jami: bosilsa shu tur bo'yicha filtrlanadi */}
      <div className="mb-4 grid grid-cols-3 gap-2.5 form:gap-3.5">
        {([['Kelmadi', 'Sababsiz (nb)', tot.nb, 'text-bad'], ['Sababli', 'Sababli', tot.exc, 'text-info'], ['Kechikdi', 'Kechikkan', tot.late, 'text-warn-ink']] as const).map(([k, label, n, tone]) => (
          <button
            key={k} type="button" onClick={() => setKind(kind === k ? 'all' : k)}
            className={`${panel} cursor-pointer border-2 p-3 text-left form:p-4 ${kind === k ? 'border-primary' : 'border-transparent'}`}
          >
            <div className="text-label text-muted form:text-small">{label}</div>
            <div className={`mt-0.5 text-title font-bold tabular-nums form:text-kpi ${n ? tone : 'text-head'}`}>{n}</div>
          </button>
        ))}
      </div>

      <section className={`${panel} overflow-hidden`}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h3 className="m-0 text-heading text-head">{kind === 'all' ? "Dars qoldirgan o'quvchilar" : KIND_LABEL[kind][0].toUpperCase() + KIND_LABEL[kind].slice(1)}</h3>
          <span className="text-small text-muted">{`${rows.length} o'quvchi`}</span>
        </div>
        {!rows.length ? (
          <div className="flex items-center justify-center gap-2 px-4 py-8 text-body text-ok-ink"><Icon name="check" className="size-4" />Bu davrda dars qoldirganlar yo'q.</div>
        ) : rows.map(r => {
          const isOpen = open === r.s.id;
          const chips = isOpen ? r.mine : r.mine.slice(0, 6);
          return (
            <div key={r.s.id} className="border-b border-row-line px-4 py-3 last:border-0">
              <div className="flex items-center gap-3">
                <Avatar name={r.s.fullname} src={r.s.photo || r.s.avatar} />
                <a href={`#/teacher/student/${r.s.id}`} className="min-w-0 flex-1 no-underline">
                  <b className="line-clamp-2 block text-small leading-snug font-semibold text-head hover:text-primary form:text-body">{r.s.fullname}</b>
                </a>
                <div className="flex shrink-0 gap-1">
                  {r.nb > 0 && <Badge tone="bad">{`${r.nb} nb`}</Badge>}
                  {r.exc > 0 && <Badge tone="info">{`${r.exc} sb`}</Badge>}
                  {r.late > 0 && <Badge tone="warn">{`${r.late} K`}</Badge>}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 pl-11">
                {chips.map(({ a, m }) => (
                  <span key={a.id} title={`${KIND_LABEL[m]}${subj(a) ? ' · ' + subj(a) : ''}`} className={`inline-flex items-center gap-1 rounded-control px-2 py-1 text-label font-medium ${CHIP[m]}`}>
                    {`${dayMonth(a.date)}, ${DAY_SHORT[weekday(a.date)]}`}
                    {subj(a) && <span className="font-normal opacity-80">{`· ${subj(a)}`}</span>}
                  </span>
                ))}
                {r.mine.length > 6 && (
                  <button type="button" onClick={() => setOpen(isOpen ? null : r.s.id)} className="cursor-pointer rounded-control border-0 bg-soft px-2 py-1 text-label font-semibold text-primary">
                    {isOpen ? 'Yig\'ish' : `yana ${r.mine.length - 6} ta`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
      <p className="mt-3 text-label text-muted">
        <span className="mr-3 inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-bad-l ring-1 ring-bad/30" />nb — sababsiz</span>
        <span className="mr-3 inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-info-l ring-1 ring-info/30" />sb — sababli</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-warn-l ring-1 ring-warn/30" />K — kechikkan</span>
      </p>
    </>
  );
}
