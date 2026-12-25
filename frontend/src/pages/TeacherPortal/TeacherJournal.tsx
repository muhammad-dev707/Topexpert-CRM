// O'qituvchi kabineti — Elektron jurnal: davomat va baho bitta joyda.
// «Davomat va baho» — bir kunlik dars (davomat + o'sha kunning bahosi), «Jurnal jadvali» — o'quvchilar × dars kunlari.
// Eski #/teacher/attendance havolalari ham shu sahifani ochadi.
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { Empty, Head, panel, Pills } from './components/ui';
import { JournalDay } from './components/JournalDay';
import { JournalGrid } from './components/JournalGrid';
import { attOf, avg, dayMon, downloadCsv, fmtAvg, gradesOf, groupCode, myGroups, mySubjects, studentsOf, today, type Subj } from './teacher.logic';

type Tab = 'day' | 'grid';
const TABS: [Tab, string, string][] = [['day', 'Davomat va baho', 'calCheck'], ['grid', 'Jurnal jadvali', 'book']];

function exportCsv(gid: number, s: Subj) {
  const students = studentsOf(gid, s), att = attOf(gid, s), grades = gradesOf(gid, s);
  const dates = [...new Set(att.map(a => a.date))].sort();
  const val = (sid: number, d: string) => {
    const a = att.find(x => x.studentId === sid && x.date === d);
    if (!a) return '';
    if (a.status !== 'Keldi') return a.status === 'Sababli' ? 'sb' : 'nb';
    return String(grades.find(g => g.studentId === sid && g.date === d)?.grade || '');
  };
  const avgOf = (sid: number) => avg(grades.filter(g => g.studentId === sid).map(g => Number(g.grade)).filter(Boolean));
  downloadCsv(`jurnal-${groupCode(gid)}.csv`, [
    ['№', "O'quvchi", ...dates.map(dayMon), "O'rtacha"],
    ...students.map((st, i) => [String(i + 1), st.fullname, ...dates.map(d => val(st.id, d)), fmtAvg(avgOf(st.id))]),
  ]);
}

export function TeacherJournal({ params }: { params?: Record<string, string> }) {
  const groups = myGroups();
  const [gid, setGid] = useState<number>(Number(params?.gid) || groups[0]?.id || 0);
  const subs = gid ? mySubjects(gid) : [];
  const [skey, setSkey] = useState(subs[0]?.key || '');
  const s = subs.find(x => x.key === skey) || subs[0];
  const [tab, setTab] = useState<Tab>('day');
  const [date, setDate] = useState(today());

  if (!groups.length) return <><Head title="Elektron jurnal" /><div className={panel}><Empty>Sizga hali guruh biriktirilmagan.</Empty></div></>;
  const count = s ? studentsOf(gid, s).length : 0;

  return (
    <>
      <Head title="Elektron jurnal" sub={`${groupCode(gid)}${s && s.courseId != null ? ` · ${s.label}` : ''} · ${count} o'quvchi`}>
        <Button icon="download" title="Excelga yuklash" onClick={() => s && exportCsv(gid, s)} disabled={!count}><span className="max-form:hidden">Excelga yuklash</span></Button>
      </Head>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {groups.length > 1 && <Pills items={groups.map(g => ({ v: g.id as number, label: groupCode(g.id) }))} value={gid} onChange={v => { setGid(v); setSkey(mySubjects(v)[0]?.key || ''); }} />}
        {subs.length > 1 && <Pills items={subs.map(x => ({ v: x.key, label: x.label }))} value={s?.key || ''} onChange={setSkey} />}
        <div className="ml-auto inline-flex rounded-card bg-card p-1 shadow-card max-form:ml-0 max-form:w-full">
          {TABS.map(([k, label, icon]) => (
            <button
              key={k} type="button" onClick={() => setTab(k)}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border-0 px-4 py-2 text-body max-form:flex-1 ${tab === k ? 'bg-primary font-semibold text-white' : 'bg-transparent text-control hover:bg-soft'}`}
            >
              <Icon name={icon} className="size-4 shrink-0" />{label}
            </button>
          ))}
        </div>
      </div>

      {!s ? <div className={panel}><Empty>Bu guruhda sizga fan biriktirilmagan.</Empty></div>
        : tab === 'day'
          ? <JournalDay key={`${gid}:${s.key}`} gid={gid} s={s} date={date} setDate={setDate} />
          : <JournalGrid key={`${gid}:${s.key}`} gid={gid} s={s} openDay={d => { setDate(d); setTab('day'); }} />}
    </>
  );
}
