// O'qituvchi kabineti — Guruhlarim: guruh kartalari, tanlangan guruh o'quvchilari jadvali va o'quvchi qisqa kartasi
import { useState } from 'react';
import { Badge } from '@/components/common/Badge';
import { buttonClass } from '@/components/common/Button';
import { Avatar, Empty, Head, panel } from './components/ui';
import { attOf, attPct, fmtAvg, fmtPct, groupCode, myGroups, studentsOf, studentState, studentStats } from './teacher.logic';

export function TeacherGroups() {
  const groups = myGroups();
  const [gid, setGid] = useState<number>(groups[0]?.id || 0);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(null);
  if (!groups.length) return <><Head title="Guruhlarim" /><div className={panel}><Empty>Sizga hali guruh biriktirilmagan.</Empty></div></>;
  const total = groups.reduce((n, g) => n + studentsOf(g.id).length, 0);
  const rows = studentsOf(gid).filter(s => !q || String(s.fullname).toLowerCase().includes(q.toLowerCase()))
    .map(s => { const st = studentStats(s.id, gid); return { s, st, state: studentState(st) }; });
  const cur = rows.find(r => r.s.id === sel) || rows[0];

  return (
    <>
      <Head title="Guruhlarim" sub={`${groups.length} ta guruh, ${total} o'quvchi`}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="O'quvchini qidiring" className="w-64 rounded-control border border-input-line bg-card px-3 py-1.75 text-body max-form:w-full" />
      </Head>
      <div className="mb-4 grid grid-cols-2 gap-2.5 form:grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] form:gap-3.5">
        {groups.map(g => {
          const on = g.id === gid;
          const pct = attPct(attOf(g.id));
          return (
            <button key={g.id} type="button" onClick={() => { setGid(g.id); setSel(null); }} className={`cursor-pointer rounded-card border-0 p-3 text-left form:p-4 ${on ? 'bg-primary text-white shadow-icon' : 'bg-card shadow-card hover:shadow-icon'}`}>
              <b className={`block text-stat ${on ? 'text-white' : 'text-head'}`}>{groupCode(g.id)}</b>
              <small className={`block leading-snug ${on ? 'text-white/85' : 'text-muted'}`}>{`${studentsOf(g.id).length} o'quvchi`}<span className="max-form:hidden">, </span><span className="max-form:block">{`davomat ${fmtPct(pct)}`}</span></small>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-4 max-lg:grid-cols-1">
        {/* Telefonda: o'quvchilar ro'yxati */}
        <div className={`${panel} overflow-hidden form:hidden`}>
          {rows.map(({ s, st, state }) => (
            <a key={s.id} href={`#/teacher/student/${s.id}`} className="flex items-center gap-3 border-b border-row-line px-3.5 py-3 no-underline last:border-0 active:bg-row-hover">
              <Avatar name={s.fullname} src={s.photo || s.avatar} />
              <span className="min-w-0 flex-1">
                <b className="block text-body leading-snug font-medium text-head">{s.fullname}</b>
                <span className="mt-0.5 flex items-center gap-2 text-small text-muted">
                  <span className={st.attPct != null && st.attPct < 85 ? 'text-bad' : ''}>{`Davomat ${fmtPct(st.attPct)}`}</span>·
                  <span className={st.avg != null && st.avg < 3 ? 'font-semibold text-bad' : 'font-semibold text-head'}>{`Baho ${fmtAvg(st.avg)}`}</span>
                </span>
              </span>
              <Badge tone={state.tone}>{state.label}</Badge>
            </a>
          ))}
          {!rows.length && <Empty>O'quvchi topilmadi</Empty>}
        </div>
        <div className={`${panel} overflow-x-auto max-form:hidden`}>
          <table className="w-full min-w-[520px] border-collapse">
            <thead>
              <tr>{["O'quvchi", 'Davomat', "O'rtacha", 'Holat'].map(h => <th key={h} className="border-b border-line px-3 py-2.5 text-left text-label font-medium text-muted">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map(({ s, st, state }) => (
                <tr key={s.id} onClick={() => setSel(s.id)} className={`cursor-pointer ${cur?.s.id === s.id ? 'bg-primary-l' : 'hover:bg-row-hover'}`}>
                  <td className="border-b border-row-line px-3 py-2"><span className="flex items-center gap-2.5"><Avatar name={s.fullname} /><span className="text-body text-head">{s.fullname}</span></span></td>
                  <td className={`border-b border-row-line px-3 text-body ${st.attPct != null && st.attPct < 85 ? 'text-bad' : 'text-control'}`}>{fmtPct(st.attPct)}</td>
                  <td className={`border-b border-row-line px-3 text-body font-bold ${st.avg != null && st.avg < 3 ? 'text-bad' : 'text-head'}`}>{fmtAvg(st.avg)}</td>
                  <td className="border-b border-row-line px-3"><Badge tone={state.tone}>{state.label}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty>O'quvchi topilmadi</Empty>}
        </div>
        {cur && (
          <aside className={`${panel} p-4 max-form:hidden`}>
            <div className="mb-4 flex items-center gap-3">
              <Avatar name={cur.s.fullname} size="size-11" />
              <div className="min-w-0"><b className="block text-heading text-head">{cur.s.fullname}</b><small className="text-muted">{groupCode(gid)}</small></div>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-2">
              {[["O'rtacha baho", fmtAvg(cur.st.avg)], ['Davomat', fmtPct(cur.st.attPct)], ['Sababsiz', `${cur.st.absent} ta`], ['Kechikkan', `${cur.st.late} ta`]].map(([l, v]) => (
                <div key={l} className="rounded-control bg-soft p-2.5"><small className="block text-muted">{l}</small><b className="text-stat text-head">{v}</b></div>
              ))}
            </div>
            {cur.s.parentPhone && <div className="mb-3 text-small text-muted">Ota-ona: <a href={`tel:${String(cur.s.parentPhone).replace(/[^\d+]/g, '')}`} className="text-primary">{cur.s.parentPhone}</a></div>}
            <a href={`#/teacher/student/${cur.s.id}`} className={buttonClass('primary', 'md', 'w-full justify-center')}>O'quvchi sahifasi</a>
            <a href={`#/teacher/journal/${gid}`} className={buttonClass('default', 'md', 'mt-2 w-full justify-center')}>Jurnalda ko'rish</a>
          </aside>
        )}
      </div>
    </>
  );
}
