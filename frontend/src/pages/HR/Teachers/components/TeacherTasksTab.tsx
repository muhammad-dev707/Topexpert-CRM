// «Vazifalar» tabi: rahbariyat o'qituvchiga vazifa beradi. O'qituvchi uni kabinetidagi «Bugungi vazifalar»da ko'radi,
// qabul qiladi va bajarilganini izoh bilan tasdiqlaydi — holati shu yerda ko'rinadi.
import { archive, store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import type { Teacher } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { confirmDialog } from '@/components/common/Modal';
import { editModal } from '@/components/common/form/EditModal';
import type { FieldDef } from '@/components/common/form/fields';
import { dueText, isOverdue, sortTasks, STATUS_LABEL, STATUS_TONE, taskStatus, tasksOf, type TeacherTask } from '@/pages/TeacherPortal/tasks.logic';

const fields: FieldDef[] = [
  { key: 'title', label: 'Vazifa', required: true },
  { key: 'note', label: 'Batafsil (ixtiyoriy)', type: 'textarea' },
  { key: 'due', label: 'Bajarish muddati', type: 'date' },
];
// mahalliy (brauzer) vaqtida: kun.oy soat:daqiqa
const when = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; };

export function TeacherTasksTab({ teacher: t, onChange }: { teacher: Teacher; onChange: () => void }) {
  const list = sortTasks(tasksOf(t.id));
  const open = list.filter(x => taskStatus(x) !== 'done').length;
  const add = () => editModal({
    col: 'tasks', title: `${t.fullname}ga vazifa`, fields,
    rec: { due: todayISO() },
    transform: d => ({ ...d, teacherId: t.id, status: 'new', done: false, createdBy: store.user?.fullname || '', createdAt: new Date().toISOString() }),
    after: onChange,
  });
  const edit = (x: TeacherTask) => editModal({ col: 'tasks', title: 'Vazifani tahrirlash', fields, rec: x as unknown as Record<string, unknown>, after: onChange });
  const remove = (x: TeacherTask) => confirmDialog(`«${x.title}» vazifasi o'chiriladi`, async () => { await archive('tasks', x.id); onChange(); }, "O'chirish");

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex-1 text-body text-muted">
          {list.length ? `${list.length} ta vazifa, ${open} tasi bajarilmagan` : "Bu o'qituvchiga hali vazifa berilmagan"}
        </div>
        <Button variant="primary" icon="plus" onClick={add}>Vazifa berish</Button>
      </div>
      {list.length > 0 && (
        <div className="overflow-hidden rounded-card border border-line">
          {list.map(x => {
            const st = taskStatus(x), late = isOverdue(x);
            return (
              <div key={x.id} className="flex items-start gap-3 border-b border-row-line px-4 py-3 last:border-0">
                <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${st === 'done' ? 'bg-ok-l text-ok' : late ? 'bg-bad-l text-bad' : 'bg-soft text-primary'}`}>
                  <Icon name={st === 'done' ? 'check' : 'task'} className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className={st === 'done' ? 'text-muted' : 'text-head'}>{x.title}</b>
                    <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
                    {late && <Badge tone="bad">Muddati o'tgan</Badge>}
                  </div>
                  {x.note && <div className="mt-1 text-body whitespace-pre-line text-control">{x.note}</div>}
                  <small className="mt-1 block text-muted">
                    {[dueText(x), x.createdBy && `berdi: ${x.createdBy}`, x.acceptedAt && `qabul qildi: ${when(x.acceptedAt)}`, x.doneAt && `bajardi: ${when(x.doneAt)}`].filter(Boolean).join(' · ')}
                  </small>
                  {x.doneNote && <div className="mt-1.5 rounded-control bg-soft px-2.5 py-1.5 text-body text-control"><b className="text-subtle">O'qituvchi izohi: </b>{x.doneNote}</div>}
                </div>
                {st !== 'done' && <Button size="sm" icon="edit" title="Tahrirlash" onClick={() => edit(x)} />}
                <Button size="sm" icon="trash" title="O'chirish" onClick={() => remove(x)} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
