// Vazifalar: bajarilmaganlari va muddati bo'yicha; belgilash, tahrirlash, arxivga o'tkazish
import { archive, by, nameOf, save, store } from '@/services/store';
import { fdate, todayISO } from '@/utils/formatters';
import { useRefresh } from '@/hooks/useRefresh';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { editModal } from '@/components/common/form/EditModal';
import type { FieldDef } from '@/components/common/form/fields';
import { PageHead } from '@/components/common/PageHead';

type Task = { id: number; title: string; note?: string; due?: string; assigneeId?: number; teacherId?: number; status?: string; done?: boolean };

const fields: FieldDef[] = [
  { key: 'title', label: 'Nomi', required: true },
  { key: 'note', label: 'Izoh', type: 'textarea' },
  { key: 'due', label: 'Topshirish muddati', type: 'date' },
  { key: 'assigneeId', label: "Mas'ul xodim", type: 'select', ref: 'workers', refLabel: 'fullname' },
];

export function TasksPage() {
  const refresh = useRefresh();
  const list = ((store.data.tasks || []) as unknown as Task[]).slice().sort((a, b) => Number(a.done) - Number(b.done) || String(a.due).localeCompare(String(b.due)));
  const add = () => editModal({ col: 'tasks', title: 'Yangi vazifa', fields, rec: { assigneeId: store.user?.id, done: false }, after: refresh });
  const edit = (id: number) => editModal({ col: 'tasks', fields, rec: by('tasks', id) as Record<string, unknown>, after: refresh });
  const remove = async (id: number) => { await archive('tasks', id); refresh(); };
  const toggle = async (t: Task, done: boolean) => { await save('tasks', { ...by('tasks', t.id), done, ...(t.teacherId ? { status: done ? 'done' : 'accepted' } : {}) }); refresh(); };
  return (
    <>
      <PageHead title="Vazifalar">
        <Button variant="primary" icon="plus" onClick={add}>Yangi vazifa</Button>
      </PageHead>
      <Card>
        {list.length ? list.map(t => (
          <div key={t.id} className="flex items-center gap-3 border-b border-line px-1 py-3">
            <input type="checkbox" checked={!!t.done} onChange={e => toggle(t, e.target.checked)} />
            <div className={`flex-1 ${t.done ? 'text-muted line-through' : ''}`}>
              <b>{t.title}</b>
              <br />
              <small className="text-muted">
                {`${t.teacherId ? `${nameOf('teachers', t.teacherId, 'fullname')} (o'qituvchi${t.status === 'accepted' ? ', qabul qildi' : t.status === 'done' ? '' : ', qabul qilmagan'})` : nameOf('workers', t.assigneeId, 'fullname')} · muddat: ${fdate(t.due)} `}
                {!t.done && (t.due as string) < todayISO() && <Badge tone="bad">Muddati o'tgan</Badge>}
              </small>
            </div>
            <Button size="sm" icon="edit" onClick={() => edit(t.id)} />
            <Button size="sm" icon="trash" onClick={() => remove(t.id)} />
          </div>
        )) : <div className="p-6.5 text-center text-bad">Vazifalar yo'q</div>}
      </Card>
    </>
  );
}
