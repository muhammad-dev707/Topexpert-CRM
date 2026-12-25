// O'qituvchi kabineti — Bildirishnomalar: davomat qilinmagan darslar, kiritilmagan baholar, ko'p dars qoldirgan o'quvchilar
import { useState } from 'react';
import { Icon } from '@/components/common/Icon';
import { Button } from '@/components/common/Button';
import { Empty, Head, panel, Pills } from './components/ui';
import { isRead, markRead, teacherNotes, type Kind } from './notifications.logic';
import { dayMon, today } from './teacher.logic';

const ICON: Record<Kind, string> = { lesson: 'calCheck', grade: 'book', student: 'alert', task: 'task' };
type Tab = 'all' | 'new' | 'lesson' | 'student';

export function TeacherNotifications() {
  const [tab, setTab] = useState<Tab>('all');
  const [, bump] = useState(0);
  const all = teacherNotes();
  const unread = all.filter(n => !isRead(n.id));
  const list = all.filter(n => tab === 'all' || (tab === 'new' ? !isRead(n.id) : tab === 'lesson' ? n.kind !== 'student' : n.kind === 'student'));
  const t = today();
  const readAll = () => { markRead(all.map(n => n.id)); bump(x => x + 1); };

  return (
    <>
      <Head title="Bildirishnomalar" sub={`${unread.length} ta yangi`}>
        <Button icon="check" disabled={!unread.length} onClick={readAll}><span className="form:hidden">Hammasini o'qildi</span><span className="max-form:hidden">Hammasini o'qilgan deb belgilash</span></Button>
      </Head>
      <div className="mb-3 overflow-x-auto"><Pills<Tab> items={[{ v: 'all', label: 'Hammasi' }, { v: 'new', label: 'Yangi' }, { v: 'lesson', label: 'Darslar' }, { v: 'student', label: "O'quvchilar" }]} value={tab} onChange={setTab} /></div>
      <div className={`${panel} overflow-hidden`}>
        {list.length ? list.map(n => {
          const fresh = !isRead(n.id);
          return (
            <a key={n.id} href={n.href} onClick={() => markRead([n.id])} className={`flex items-center gap-3 border-b border-row-line px-4 py-3 no-underline last:border-0 ${fresh ? 'bg-primary-l/60' : 'hover:bg-row-hover'}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-icon ${fresh ? 'bg-primary text-white' : 'bg-soft text-subtle'}`}><Icon name={ICON[n.kind]} className="size-4.5" /></span>
              <span className="min-w-0 flex-1"><b className="block text-body text-head">{n.title}</b><small className="text-muted">{n.sub}</small></span>
              <small className="text-muted">{n.date === t ? 'Bugun' : dayMon(n.date)}</small>
              {fresh && <i className="size-2 rounded-full bg-primary" />}
            </a>
          );
        }) : <Empty>Bildirishnoma yo'q</Empty>}
      </div>
    </>
  );
}
