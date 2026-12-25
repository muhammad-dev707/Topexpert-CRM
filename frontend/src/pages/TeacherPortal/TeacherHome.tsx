// O'qituvchi kabineti — Bosh sahifa: bugungi darslar, kutayotgan ishlar, guruhlar davomati, ertangi darslar,
// e'tibor kerak bo'lgan o'quvchilar. Faqat o'qituvchiga biriktirilgan guruhlar.
import { useEffect, useState } from 'react';
import { Icon } from '@/components/common/Icon';
import { Badge } from '@/components/common/Badge';
import { buttonClass } from '@/components/common/Button';
import { Avatar, Bar, Empty, Head, panel } from './components/ui';
import {
  addDays, attOf, attPct, dayMonth, DAY_FULL, fmtAvg, fmtPct, groupCode, lessonDone, lessonGroups, lessonsOn, loadTT,
  me, myGroups, nowMin, studentsOf, studentState, studentStats, today, toMin, weekday, type Lesson,
} from './teacher.logic';
import { teacherNotes } from './notifications.logic';
import { TaskBoard } from './components/TaskBoard';

function LessonCard({ l, now }: { l: Lesson; now: boolean }) {
  const d = lessonDone(l);
  const past = l.date < today() || (l.date === today() && toMin(l.end) < nowMin());
  const row = (ok: boolean, label: string) => (
    <div className="flex items-center gap-2 text-small">
      <span className={`grid size-4 place-items-center rounded-full border ${ok ? (now ? 'border-white bg-white text-primary' : 'border-ok bg-ok text-white') : now ? 'border-white/70' : 'border-line'}`}>
        {ok && <Icon name="check" className="size-3" />}
      </span>{label}
    </div>
  );
  return (
    <div className={`flex flex-col gap-1 rounded-card p-4 ${now ? 'bg-primary text-white shadow-icon' : 'bg-card shadow-card'}`}>
      <div className={`flex justify-between text-small ${now ? 'text-white/85' : 'text-muted'}`}>
        <span>{l.para ? `${l.para}-para` : 'Dars'}</span><span>{`${l.start}–${l.end}`}</span>
      </div>
      <b className={`mt-1 text-stat ${now ? 'text-white' : 'text-head'}`}>{lessonGroups(l)}</b>
      <div className="text-small">{l.subject}</div>
      <div className={`text-label ${now ? 'text-white/80' : 'text-muted'}`}>{l.room}{l.cancelled ? ' · bekor qilingan' : ''}</div>
      <div className="mt-3 flex flex-col gap-1.5">{row(d.att, 'Davomat')}{row(d.grade, 'Baho')}</div>
      {(now || (past && !d.att)) && l.groupIds[0] && (
        <a href={`#/teacher/journal/${l.groupIds[0]}`} className={`mt-3 justify-center ${now ? buttonClass('default', 'md', 'border-white text-primary') : buttonClass('primary')}`}>Davomatni belgilash</a>
      )}
    </div>
  );
}

export function TeacherHome() {
  const [lessons, setLessons] = useState<{ today: Lesson[]; tomorrow: Lesson[] } | null>(null);
  const t = today();
  useEffect(() => {
    loadTT().then(tt => setLessons({ today: lessonsOn(tt, t), tomorrow: lessonsOn(tt, addDays(t, weekday(t) === 6 ? 2 : 1)) }));
  }, [t]);
  const groups = myGroups();
  const nm = nowMin();
  const todays = lessons?.today || [];
  const nowId = todays.find(l => toMin(l.start) <= nm && nm < toMin(l.end))?.id;
  const done = todays.filter(l => toMin(l.end) <= nm).length;
  const tasks = teacherNotes().filter(n => n.kind === 'lesson' || n.kind === 'grade').slice(0, 5);
  const weekFrom = addDays(t, -6);
  const attRows = groups.map(g => ({ g, pct: attPct(attOf(g.id).filter(a => a.date >= weekFrom)) }));
  const watch = groups.flatMap(g => studentsOf(g.id).map(s => ({ s, g, st: studentStats(s.id, g.id) })))
    .map(x => ({ ...x, state: studentState(x.st) })).filter(x => x.state.tone === 'bad' || x.state.tone === 'warn')
    .sort((a, b) => (a.state.tone === 'bad' ? 0 : 1) - (b.state.tone === 'bad' ? 0 : 1)).slice(0, 5);
  const tomorrowDate = lessons?.tomorrow[0]?.date || addDays(t, 1);

  return (
    <>
      <Head
        title={`${DAY_FULL[weekday(t)]}, ${dayMonth(t)}`}
        sub={lessons == null ? 'Dars jadvali yuklanmoqda…' : todays.length ? `Bugun ${todays.length} ta dars, ${done} tasi o'tildi${nowId ? ', bittasi hozir ketmoqda' : ''}.` : `Xush kelibsiz, ${me().fullname}! Bugun jadvalda darsingiz yo'q.`}
      />
      {todays.length > 0 && (
        <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] gap-3.5">
          {todays.map(l => <LessonCard key={`${l.id}`} l={l} now={l.id === nowId} />)}
        </div>
      )}
      {!todays.length && groups.length > 0 && (
        <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] gap-3.5">
          {groups.map(g => (
            <a key={g.id} href={`#/teacher/journal/${g.id}`} className={`${panel} block p-4 no-underline hover:shadow-icon`}>
              <b className="block text-stat text-head">{groupCode(g.id)}</b>
              <small className="text-muted">{`${studentsOf(g.id).length} o'quvchi`}</small>
              <div className="mt-3 flex items-center gap-1.5 text-small text-primary"><Icon name="calCheck" className="size-4" />Davomat qilish</div>
            </a>
          ))}
        </div>
      )}
      {!groups.length && <div className={`${panel} mb-5`}><Empty>Sizga hali guruh biriktirilmagan. O'quv bo'limiga murojaat qiling.</Empty></div>}

      <TaskBoard />
      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-4 max-lg:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-4">
          <section className={panel}>
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h3 className="m-0 text-heading text-head">Kutayotgan ishlar</h3><span className="text-small text-muted">{`${tasks.length} ta`}</span>
            </div>
            {tasks.length ? tasks.map(n => (
              <a key={n.id} href={n.href} className="flex items-center gap-3 border-b border-row-line px-4 py-3 no-underline last:border-0 hover:bg-row-hover">
                <span className={`grid size-9 shrink-0 place-items-center rounded-icon ${n.date < t ? 'bg-bad-l text-bad' : 'bg-warn-l text-warn-ink'}`}><Icon name={n.kind === 'grade' ? 'book' : 'calCheck'} className="size-4.5" /></span>
                <span className="min-w-0 flex-1">
                  <b className="block text-body leading-snug font-semibold text-head">{n.title}</b>
                  <small className={n.date < t ? 'text-bad' : 'text-muted'}>{n.date < t ? `Kechikkan · ${n.sub}` : n.sub}</small>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-small font-semibold text-primary max-form:hidden">{n.kind === 'grade' ? 'Baho kiritish' : 'Davomat'}</span>
                <Icon name="back" className="size-4 shrink-0 rotate-180 text-faint" />
              </a>
            )) : <Empty>Hamma ishlar bajarilgan</Empty>}
          </section>
          <section className={panel}>
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h3 className="m-0 text-heading text-head">{`Ertaga, ${dayMonth(tomorrowDate)}`}</h3><span className="text-small text-muted">{`${lessons?.tomorrow.length || 0} ta dars`}</span>
            </div>
            {lessons?.tomorrow.length ? lessons.tomorrow.map(l => (
              <div key={l.id} className="grid grid-cols-[88px_1fr] gap-3 border-b border-row-line px-4 py-3 last:border-0 form:grid-cols-[110px_1fr]">
                <div><b className="block text-body text-head">{l.para ? `${l.para}-para` : 'Dars'}</b><small className="text-muted">{`${l.start}–${l.end}`}</small></div>
                <div><b className="block text-body text-head">{lessonGroups(l)}</b><small className="text-muted">{[l.subject, l.room].filter(Boolean).join(', ')}</small></div>
              </div>
            )) : <Empty>Ertaga jadvalda darsingiz yo'q</Empty>}
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <section className={`${panel} p-4`}>
            <h3 className="m-0 text-heading text-head">Guruhlar davomati</h3>
            <small className="text-muted">Oxirgi 7 kun</small>
            <div className="mt-3 flex flex-col gap-3">
              {attRows.map(({ g, pct }) => (
                <div key={g.id} className="flex items-center gap-3 text-small">
                  <span className="w-28 truncate text-control">{groupCode(g.id)}</span>
                  <Bar pct={pct} tone={pct != null && pct < 80 ? 'bad' : undefined} />
                  <b className={`w-10 text-right ${pct != null && pct < 80 ? 'text-bad' : 'text-head'}`}>{fmtPct(pct)}</b>
                </div>
              ))}
              {!attRows.length && <small className="text-muted">Guruh yo'q</small>}
            </div>
          </section>
          <section className={`${panel} p-4`}>
            <h3 className="m-0 mb-2 text-heading text-head">E'tibor kerak bo'lgan o'quvchilar</h3>
            {watch.length ? watch.map(({ s, g, st, state }) => (
              <a key={`${g.id}:${s.id}`} href={`#/teacher/student/${s.id}`} className="flex items-center gap-3 border-b border-row-line py-2.5 no-underline last:border-0">
                <Avatar name={s.fullname} />
                <span className="min-w-0 flex-1"><b className="block truncate text-body text-head">{s.fullname}</b><small className="text-muted">{groupCode(g.id)}</small></span>
                <Badge tone={state.tone === 'bad' ? 'bad' : 'warn'}>{st.absent >= 3 ? `${st.absent} dars kelmagan` : st.avg != null && st.avg < 3.5 ? `O'rtacha ${fmtAvg(st.avg)}` : `Davomat ${fmtPct(st.attPct)}`}</Badge>
              </a>
            )) : <small className="text-muted">Hozircha hammasi yaxshi</small>}
          </section>
        </div>
      </div>
    </>
  );
}
