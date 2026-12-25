// O'qituvchi kabineti — Hisobotlar: tanlangan oy bo'yicha o'z guruhlari: davomat, o'rtacha baho, o'tilgan darslar
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { Badge } from '@/components/common/Badge';
import { Empty, Head, panel, Stat } from './components/ui';
import { addDays, attOf, attPct, avg, dayMon, downloadCsv, fmtAvg, fmtPct, gradesOf, groupCode, myGroups, studentsOf, today } from './teacher.logic';

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];

function Columns({ items }: { items: { label: string; value: number | null; text: string; bad?: boolean }[] }) {
  const max = Math.max(1, ...items.map(i => i.value || 0));
  return (
    <div className="flex h-52 items-end gap-4 overflow-x-auto pt-6">
      {items.map(i => (
        <div key={i.label} className="flex h-full min-w-14 flex-1 flex-col items-center justify-end gap-1.5">
          <b className={`text-small ${i.bad ? 'text-bad' : 'text-head'}`}>{i.text}</b>
          {i.value != null && <div className={`w-full max-w-16 rounded-t-control ${i.bad ? 'bg-bad' : 'bg-primary'}`} style={{ height: `${Math.max(2, (i.value / max) * 100)}%` }} />}
          <small className="truncate text-label text-muted">{i.label}</small>
        </div>
      ))}
    </div>
  );
}

export function TeacherReports() {
  const t = today();
  const [ym, setYm] = useState(t.slice(0, 7));
  const groups = myGroups();
  const from = `${ym}-01`, to = `${ym}-31`;
  const inM = (d: string) => d >= from && d <= to;
  const rows = groups.map(g => {
    const att = attOf(g.id).filter(a => inM(a.date));
    const gr = gradesOf(g.id).filter(x => inM(x.date));
    return {
      g, students: studentsOf(g.id).length, att: attPct(att), avg: avg(gr.map(x => Number(x.grade)).filter(Boolean)),
      lessons: new Set(att.map(a => a.date)).size,
      noGrade: [...new Set(att.filter(a => a.status === 'Keldi').map(a => a.date))].filter(d => !gr.some(x => x.date === d)).length,
    };
  });
  const allAtt = groups.flatMap(g => attOf(g.id).filter(a => inM(a.date)));
  const allGr = groups.flatMap(g => gradesOf(g.id).filter(x => inM(x.date)));
  const students = rows.reduce((n, r) => n + r.students, 0);
  const worst = rows.filter(r => r.att != null).sort((a, b) => (a.att! - b.att!))[0];
  // haftalar bo'yicha davomat (oy ichidagi 7 kunlik bo'laklar)
  const weeks: { label: string; value: number | null; text: string; bad?: boolean }[] = [];
  for (let d = from; d <= to && d.slice(0, 7) === ym; d = addDays(d, 7)) {
    const e = addDays(d, 6) > to ? to : addDays(d, 6);
    const p = attPct(allAtt.filter(a => a.date >= d && a.date <= e));
    weeks.push({ label: `${Number(d.slice(8))}–${dayMon(e.slice(0, 7) === ym ? e : `${ym}-28`)}`, value: p, text: fmtPct(p), bad: p != null && p < 80 });
  }
  const exportCsv = () => downloadCsv(`hisobot-${ym}.csv`, [
    ['Guruh', "O'quvchilar", 'Davomat', "O'rtacha baho", "O'tilgan darslar", 'Baho kiritilmagan kunlar'],
    ...rows.map(r => [groupCode(r.g.id), String(r.students), fmtPct(r.att), fmtAvg(r.avg), String(r.lessons), String(r.noGrade)]),
  ]);
  const shift = (n: number) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); setYm(d.toISOString().slice(0, 7)); };

  return (
    <>
      <Head title="Hisobotlar" sub={`${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}, ${groups.length} ta guruh, ${students} o'quvchi`}>
        <div className="inline-flex items-center justify-between rounded-control border border-line bg-card">
          <button type="button" title="Oldingi oy" onClick={() => shift(-1)} className="cursor-pointer border-0 bg-transparent px-3 py-2 text-control"><Icon name="back" className="size-4" /></button>
          <button type="button" onClick={() => setYm(t.slice(0, 7))} className="cursor-pointer border-0 bg-transparent px-1 text-body font-semibold whitespace-nowrap text-head">{`${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`}</button>
          <button type="button" title="Keyingi oy" disabled={ym >= t.slice(0, 7)} onClick={() => shift(1)} className="cursor-pointer border-0 bg-transparent px-3 py-2 text-control disabled:opacity-35"><Icon name="back" className="size-4 rotate-180" /></button>
        </div>
        <Button icon="download" onClick={exportCsv} disabled={!rows.length}><span className="max-form:hidden">Excelga yuklash</span><span className="form:hidden">Excel</span></Button>
        <Button icon="print" className="max-form:hidden" onClick={() => print()}>Chop etish</Button>
      </Head>
      {!groups.length ? <div className={panel}><Empty>Sizga hali guruh biriktirilmagan.</Empty></div> : (
        <>
          <div className="mb-4 grid grid-cols-4 gap-3.5 max-lg:grid-cols-2">
            <Stat label="O'quvchilar" value={students} sub={`${groups.length} ta guruh`} />
            <Stat label="O'rtacha davomat" value={fmtPct(attPct(allAtt))} sub={worst ? `${groupCode(worst.g.id)} guruhida ${fmtPct(worst.att)}` : "Davomat yo'q"} />
            <Stat label="O'rtacha baho" value={fmtAvg(avg(allGr.map(x => Number(x.grade)).filter(Boolean)))} sub="Barcha guruhlar bo'yicha" />
            <Stat label="O'tilgan darslar" value={rows.reduce((n, r) => n + r.lessons, 0)} sub="Davomat qilingan kunlar" />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4 max-lg:grid-cols-1">
            <section className={`${panel} p-4`}>
              <h3 className="m-0 text-heading text-head">Guruhlar o'rtacha bahosi</h3>
              <Columns items={rows.map(r => ({ label: groupCode(r.g.id), value: r.avg, text: fmtAvg(r.avg), bad: r.avg != null && r.avg < 3.5 }))} />
            </section>
            <section className={`${panel} p-4`}>
              <h3 className="m-0 text-heading text-head">Davomat, haftalar bo'yicha</h3>
              <Columns items={weeks} />
            </section>
          </div>
          <section className={`${panel} overflow-x-auto`}>
            <table className="w-full min-w-[640px] border-collapse">
              <thead><tr>{['Guruh', "O'quvchi", 'Davomat', "O'rtacha baho", "O'tilgan dars", 'Baho kiritilmagan'].map(h => <th key={h} className="border-b border-line px-4 py-2.5 text-left text-label font-medium text-muted">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.g.id}>
                    <td className="border-b border-row-line px-4 py-2.5 text-body font-semibold text-head">{groupCode(r.g.id)}</td>
                    <td className="border-b border-row-line px-4 text-body">{r.students}</td>
                    <td className={`border-b border-row-line px-4 text-body ${r.att != null && r.att < 80 ? 'text-bad' : ''}`}>{fmtPct(r.att)}</td>
                    <td className="border-b border-row-line px-4 text-body font-bold text-head">{fmtAvg(r.avg)}</td>
                    <td className="border-b border-row-line px-4 text-body">{r.lessons}</td>
                    <td className="border-b border-row-line px-4">{r.noGrade ? <Badge tone="bad">{`${r.noGrade} kun`}</Badge> : <Badge tone="ok">Yo'q</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
}
