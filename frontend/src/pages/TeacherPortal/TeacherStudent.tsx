// O'qituvchi kabineti — O'quvchi sahifasi: ko'rsatkichlar, so'nggi baholar, davomat tarixi va o'qituvchi izohlari.
// Faqat o'qituvchi guruhidagi o'quvchi ochiladi (server boshqasini bermaydi).
import { useState } from 'react';
import { nameOf, save, store } from '@/services/store';
import { Button, ButtonLink } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { toast } from '@/components/common/toast';
import { Empty, Head, panel, Stat } from './components/ui';
import { avg, dayMon, dayMonth, fmtAvg, fmtPct, gradesOf, groupCode, markOf, me, myGroups, studentState, studentStats, today, type Rec } from './teacher.logic';

export function TeacherStudent({ params }: { params?: Record<string, string> }) {
  const sid = Number(params?.id);
  const [text, setText] = useState('');
  const [, bump] = useState(0);
  const s = (store.data.students as Rec[]).find(x => x.id === sid);
  const groups = myGroups().filter(g => (store.data.enrollments as Rec[]).some(e => e.groupId === g.id && e.studentId === sid));
  if (!s || !groups.length) return <><Head title="O'quvchi" /><div className={panel}><Empty>O'quvchi topilmadi yoki sizning guruhingizda emas.</Empty></div></>;
  const gid = groups[0].id;
  const st = studentStats(sid);
  const state = studentState(st);
  const groupAvg = avg(gradesOf(gid).map(g => Number(g.grade)).filter(Boolean));
  const lastGrades = [...st.grades].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const lastAtt = [...st.att].filter(a => a.status !== 'Keldi' || a.late).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const notes = ((store.data as unknown as Record<string, Rec[]>).teacherNotes || []).filter(n => n.studentId === sid).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const phone = s.parentPhone || s.motherPhone || s.phone;

  const addNote = async () => {
    const v = text.trim(); if (!v) return;
    try { await save('teacherNotes', { groupId: gid, studentId: sid, teacherId: me().id, text: v, date: today() }); setText(''); bump(x => x + 1); toast("Izoh qo'shildi", 'ok'); }
    catch (e) { toast((e as Error).message, 'err'); }
  };

  return (
    <>
      <Head title={s.fullname} sub={<>{groups.map(g => groupCode(g.id)).join(', ')} <Badge tone={state.tone} className="ml-1.5">{state.label}</Badge></>}>
        {phone && <ButtonLink icon="phone" href={`tel:${String(phone).replace(/[^\d+]/g, '')}`}>Ota-onaga qo'ng'iroq</ButtonLink>}
        <ButtonLink variant="primary" icon="book" href={`#/teacher/journal/${gid}`}>Jurnal</ButtonLink>
      </Head>
      <div className="mb-4 grid grid-cols-4 gap-3.5 max-lg:grid-cols-2">
        <Stat label="O'rtacha baho" value={fmtAvg(st.avg)} sub={`Guruh o'rtachasi ${fmtAvg(groupAvg)}`} tone={st.avg != null && st.avg < 3 ? 'bad' : undefined} />
        <Stat label="Davomat" value={fmtPct(st.attPct)} sub={`${st.att.length} darsdan ${st.absent + st.excused} tasi qoldirilgan`} tone={st.attPct != null && st.attPct < 85 ? 'bad' : undefined} />
        <Stat label="Sababsiz qoldirgan" value={st.absent} sub={`Sababli: ${st.excused}`} tone={st.absent >= 3 ? 'bad' : undefined} />
        <Stat label="Baholar" value={st.grades.length} sub={`Kechikkan: ${st.late} marta`} />
      </div>
      <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start gap-4 max-lg:grid-cols-1">
        <section className={`${panel} overflow-x-auto`}>
          <h3 className="m-0 border-b border-line px-4 py-3 text-heading text-head">So'nggi baholar</h3>
          {lastGrades.length ? (
            <table className="w-full border-collapse">
              <thead><tr>{['Sana', 'Fan', 'Guruh', 'Baho'].map(h => <th key={h} className="border-b border-line px-4 py-2 text-left text-label font-medium text-muted">{h}</th>)}</tr></thead>
              <tbody>
                {lastGrades.map(g => (
                  <tr key={g.id}>
                    <td className="border-b border-row-line px-4 py-2 text-body text-control">{dayMon(g.date)}</td>
                    <td className="border-b border-row-line px-4 text-body text-head">{nameOf('courses', g.subjectId) || '—'}</td>
                    <td className="border-b border-row-line px-4 text-small text-muted">{groupCode(g.groupId)}</td>
                    <td className={`border-b border-row-line px-4 text-body font-bold ${Number(g.grade) < 3 ? 'text-bad' : 'text-head'}`}>{g.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>Hali baho qo'yilmagan</Empty>}
          {lastAtt.length > 0 && (
            <div className="border-t border-line px-4 py-3">
              <small className="mb-2 block text-muted">Qoldirgan va kechikkan kunlar</small>
              <div className="flex flex-wrap gap-1.5">
                {lastAtt.map(a => { const m = markOf(a); return <Badge key={a.id} tone={m === 'Kechikdi' ? 'warn' : 'bad'}>{`${dayMon(a.date)} · ${m === 'Kelmadi' ? 'sababsiz' : m === 'Sababli' ? 'sababli' : 'kechikdi'}`}</Badge>; })}
              </div>
            </div>
          )}
        </section>
        <section className={`${panel} p-4`}>
          <div className="mb-2 flex items-center justify-between"><h3 className="m-0 text-heading text-head">Izohlar</h3><small className="text-muted">{`${notes.length} ta`}</small></div>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={3} placeholder="O'quvchi haqida izoh yozing (faqat sizga va O'quv bo'limiga ko'rinadi)" className="w-full resize-y rounded-control border border-input-line px-3 py-2 text-body" />
          <div className="mt-2 flex justify-end"><Button variant="primary" size="sm" disabled={!text.trim()} onClick={addNote}>Izoh qo'shish</Button></div>
          <div className="mt-2">
            {notes.map(n => (
              <div key={n.id} className="border-t border-row-line py-2.5">
                <small className="text-muted">{dayMonth(String(n.date || n.createdAt).slice(0, 10))}</small>
                <p className="m-0 mt-0.5 text-body whitespace-pre-wrap text-head">{n.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
