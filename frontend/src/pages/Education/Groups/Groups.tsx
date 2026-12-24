// Guruhlar (sinflar) ro'yxati: qidiruv, yo'nalish / o'qituvchi / kun bo'yicha filtr, Excelga eksport, ochish / tahrirlash / arxivga
import { useState } from 'react';
import { archive, by, nameOf, store } from '@/services/store';
import { exportCsv, type CsvColumn } from '@/utils/format';
import { useRefresh } from '@/hooks/useRefresh';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage, type Column } from '@/components/common/DataTable';
import { Filters, Select, TextInput } from '@/components/common/form/controls';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { DAYS, groupStudents, groupSubjects, teacherGroupIds, type Rec } from '../lib/core';
import { groupModal } from './components/GroupModal';
import { tgUrl } from './groups.logic';

const TABLE_ID = 'groups';
const tagCls = 'my-px mr-0.5 inline-block rounded-tag border border-tag-line bg-tag-bg px-1.75 py-px text-label text-tag';
type Col = Column<Rec> & CsvColumn<Rec>;
const EMPTY = { q: '', direction: '', teacher: '', day: '' };

export function Groups() {
  const refresh = useRefresh();
  const [f, setF] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY, v: string) => { setF({ ...f, [k]: v }); resetTablePage(TABLE_ID); };

  let rows = (store.data.groups as Rec[]).slice();
  if (f.q) rows = rows.filter(g => g.name.toLowerCase().includes(f.q.toLowerCase()));
  if (f.direction) rows = rows.filter(g => String(g.directionId) === f.direction);
  if (f.teacher) rows = rows.filter(g => teacherGroupIds(Number(f.teacher)).has(g.id));
  if (f.day) rows = rows.filter(g => (g.days || []).includes(f.day));

  const remove = (id: number) => confirmDialog("Guruh arxivga o'tkaziladi", async () => { await archive('groups', id); refresh(); });
  const courses = (r: Rec) => groupSubjects(r.id).map(x => nameOf('courses', x.courseId));

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i, csv: (_, i) => i },
    {
      label: 'Guruh (sinf)',
      sort: r => r.name,
      render: r => <><a href={`#/groups/${r.id}`} className="text-primary">{r.name}</a>{' '}<span title="O'quvchilar soni"><Badge tone="ok">{groupStudents(r.id).length}</Badge></span></>,
      csv: r => r.name,
    },
    { label: "Yo'nalish", sort: r => nameOf('directions', r.directionId), render: r => nameOf('directions', r.directionId), csv: r => nameOf('directions', r.directionId) },
    {
      label: 'Fanlar',
      render: r => { const cs = courses(r); return cs.length ? <span title={cs.join(', ')}><Badge tone="pri">{`${cs.length} ta fan`}</Badge></span> : <span className="text-muted">biriktirilmagan</span>; },
      csv: r => courses(r).join(', '),
    },
    { label: 'Telegram guruhi', render: r => (r.telegram ? <a href={tgUrl(r.telegram)} target="_blank">{r.telegram}</a> : <span className="text-muted">—</span>), csv: r => r.telegram || '' },
    { label: 'Dars kunlari', render: r => (r.days || []).map((d: string) => <span key={d} className={tagCls}>{d.slice(0, 2)}</span>), csv: r => (r.days || []).join(', ') },
    {
      label: '',
      render: r => <><Button size="sm" icon="edit" onClick={() => groupModal(by<Rec>('groups', r.id), refresh)} />{' '}<Button size="sm" icon="trash" onClick={() => remove(r.id)} /></>,
      csv: () => '',
    },
  ];
  const opt = (list: Rec[], k = 'name') => list.map(x => ({ value: x.id, label: String(x[k]) }));

  return (
    <>
      <PageHead title="Guruhlar (sinflar) ro'yxati">
        <Button icon="download" onClick={() => exportCsv('guruhlar', cols.filter(c => c.label), rows)}>Excelga eksport qilish</Button>
        <Button variant="primary" icon="plus" onClick={() => groupModal({}, refresh)}>Yangi guruh ochish</Button>
      </PageHead>
      <Card>
        <Filters>
          <TextInput className="min-w-filter" placeholder="Guruh nomi" value={f.q} onChange={e => set('q', e.target.value)} />
          <Select className="min-w-filter" placeholder="Yo'nalish bo'yicha" options={opt((store.data.directions || []) as Rec[])} value={f.direction} onChange={e => set('direction', e.target.value)} />
          <Select className="min-w-filter" placeholder="O'qituvchi bo'yicha" options={opt(store.data.teachers as Rec[], 'fullname')} value={f.teacher} onChange={e => set('teacher', e.target.value)} />
          <Select className="min-w-filter" placeholder="Kun bo'yicha" options={DAYS.map(d => ({ value: d, label: d }))} value={f.day} onChange={e => set('day', e.target.value)} />
          <Button onClick={() => setF(EMPTY)}>Tozalash</Button>
        </Filters>
        <DataTable id={TABLE_ID} cols={cols} rows={rows} perPage={25} rowKey={r => r.id} />
      </Card>
    </>
  );
}
