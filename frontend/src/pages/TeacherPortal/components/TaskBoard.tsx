// O'qituvchi kabineti: rahbariyat bergan vazifalar — «Qabul qildim», keyin «Bajarildi» (izoh bilan tasdiqlash)
import { useState } from 'react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { toast } from '@/components/common/toast';
import { useRefresh } from '@/hooks/useRefresh';
import { Empty, panel } from './ui';
import { dayMonth, me, today } from '../teacher.logic';
import { acceptTask, dueText, finishTask, isOverdue, sortTasks, STATUS_LABEL, STATUS_TONE, taskStatus, tasksOf, type TeacherTask } from '../tasks.logic';

function TaskItem({ t, onChange }: { t: TeacherTask; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const st = taskStatus(t);
  const late = isOverdue(t);
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try { await fn(); toast(msg, 'ok'); setOpen(false); onChange(); } catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };
  return (
    <div className="border-b border-row-line px-4 py-3.5 last:border-0">
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-icon ${st === 'done' ? 'bg-ok-l text-ok-ink' : late ? 'bg-bad-l text-bad' : st === 'new' ? 'bg-primary-l text-primary' : 'bg-warn-l text-warn-ink'}`}>
          <Icon name={st === 'done' ? 'check' : 'task'} className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <b className={`text-body leading-snug font-semibold ${st === 'done' ? 'text-muted' : 'text-head'}`}>{t.title}</b>
            <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
          </div>
          {t.note && <p className="m-0 mt-1 text-small whitespace-pre-line text-control">{t.note}</p>}
          <div className={`mt-1 text-label ${late ? 'text-bad' : 'text-muted'}`}>
            {st === 'done' ? `Bajarildi · ${dayMonth(String(t.doneAt).slice(0, 10))}` : dueText(t)}{t.createdBy ? ` · ${t.createdBy}` : ''}
          </div>
          {st === 'done' && t.doneNote && <div className="mt-1.5 rounded-control bg-soft px-2.5 py-1.5 text-small text-control">{t.doneNote}</div>}
        </div>
      </div>

      {st !== 'done' && !open && (
        <div className="mt-3 flex gap-2 pl-12 max-form:pl-0 max-form:[&>*]:flex-1 max-form:[&>*]:justify-center">
          {st === 'new' && <Button icon="check" disabled={busy} onClick={() => run(() => acceptTask(t.id), 'Vazifa qabul qilindi')}>Qabul qildim</Button>}
          <Button variant="primary" icon="calCheck" disabled={busy} onClick={() => setOpen(true)}>Bajarildi</Button>
        </div>
      )}
      {open && (
        <div className="mt-3 pl-12 max-form:pl-0">
          <textarea
            autoFocus rows={2} value={note} onChange={e => setNote(e.target.value)} maxLength={1000}
            placeholder="Nima qilindi? (ixtiyoriy izoh)"
            className="block w-full resize-y rounded-control border border-input-line bg-card px-3 py-2 font-[inherit] text-body text-head outline-none focus:border-primary"
          />
          <div className="mt-2 flex gap-2 max-form:[&>*]:flex-1 max-form:[&>*]:justify-center">
            <Button disabled={busy} onClick={() => setOpen(false)}>Bekor qilish</Button>
            <Button variant="primary" icon="check" disabled={busy} onClick={() => run(() => finishTask(t.id, note), 'Bajarilgani tasdiqlandi')}>Tasdiqlash</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// Bosh sahifa bo'limi: bajarilmaganlar + bugun bajarilganlar
export function TaskBoard() {
  const refresh = useRefresh();
  const t = today();
  const all = sortTasks(tasksOf(me().id));
  const open = all.filter(x => taskStatus(x) !== 'done');
  const list = all.filter(x => taskStatus(x) !== 'done' || String(x.doneAt || '').slice(0, 10) === t);
  if (!all.length) return null;
  return (
    <section className={`${panel} mb-4`}>
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h3 className="m-0 text-heading text-head">Bugungi vazifalar</h3>
        <span className="text-small text-muted">{open.length ? `${open.length} ta bajarilmagan` : 'Hammasi bajarilgan'}</span>
      </div>
      {list.length ? list.map(x => <TaskItem key={x.id} t={x} onChange={refresh} />) : <Empty>Rahbariyatdan yangi vazifa yo'q</Empty>}
    </section>
  );
}
