// To'lovlar ro'yhati: davr, talaba, usul, o'qituvchi va guruh bo'yicha filtr; chek, bekor qilish, eksport
import { useState } from 'react';
import { addDays, fdate, inRange, money, som, todayISO } from '@/utils/formatters';
import { by, nameOf, store } from '@/services/store';
import { payModal, revertPayment } from '@/pages/Finance/Payments/modals';
import { exportCsv, sum, type CsvColumn } from '@/utils/format';
import { nodeText } from '@/utils/nodeText';
import { useRefresh } from '@/hooks/useRefresh';
import type { Group } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage, type Column } from '@/components/common/DataTable';
import { Filters, Select, TextInput } from '@/components/common/form/controls';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { list } from '../finance.logic';
import type { Pay } from '../finance.types';
import { printCheck } from './printCheck';

const TABLE_ID = 'pays';
type Col = Column<Pay> & Partial<CsvColumn<Pay>>;
type Key = 'from' | 'to' | 'q' | 'method' | 'teacher' | 'group';

export function Payments() {
  const refresh = useRefresh();
  const [st, setSt] = useState<Record<Key, string>>({ from: addDays(todayISO(), -30), to: todayISO(), q: '', method: '', teacher: '', group: '' });
  const student = (r: Pay) => nameOf('students', r.studentId, 'fullname');

  let rows = list<Pay>('payments').filter(p => inRange(p.date, st.from, st.to));
  if (st.q) rows = rows.filter(p => student(p).toLowerCase().includes(st.q.toLowerCase()));
  if (st.method) rows = rows.filter(p => String(p.methodId) === st.method);
  if (st.group) rows = rows.filter(p => String(p.groupId) === st.group);
  if (st.teacher) rows = rows.filter(p => String(by<Group>('groups', p.groupId)?.teacherId) === st.teacher);
  rows.sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id);

  const revert = (r: Pay) =>
    confirmDialog("To'lov bekor qilinadi va talaba balansidan ayriladi", async () => {
      await revertPayment(by('payments', r.id)!);
      refresh();
    });

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: 'Sana', sort: r => r.date as string, render: r => fdate(r.date) },
    { label: 'FISH', sort: student, render: r => <a href={`#/students/${r.studentId}`}>{student(r)}</a>, csv: student },
    { label: 'Narx', num: true, sort: r => r.amount, render: r => <b>{money(r.amount)}</b>, csv: r => r.amount },
    { label: "To'lov usuli", render: r => nameOf('paymentTypes', r.methodId) },
    { label: "To'lov holati", render: r => <Badge tone="ok">{r.status || "To'langan"}</Badge>, csv: r => r.status },
    { label: "O'qituvchilar", render: r => nameOf('teachers', by<Group>('groups', r.groupId)?.teacherId, 'fullname') },
    { label: 'Guruh', render: r => nameOf('groups', r.groupId) },
    { label: 'Hodim', render: r => nameOf('workers', r.workerId, 'fullname') },
    { label: 'Izoh', render: r => r.comment || '' },
    { label: 'Yaratilgan vaqt', render: r => String(r._createdAt || '').slice(0, 16) },
    {
      label: '',
      render: r => (
        <>
          <Button size="sm" icon="print" title="Chek" onClick={() => printCheck(r.id)} />{' '}
          <Button size="sm" icon="trash" onClick={() => revert(r)} />
        </>
      ),
    },
  ];

  const set = (k: Key, v: string) => { setSt({ ...st, [k]: v }); resetTablePage(TABLE_ID); };
  const sel = (k: Key, label: string, opts: { value: number; label: string }[]) => (
    <Select className="min-w-filter" placeholder={label} options={opts} value={st[k]} onChange={e => set(k, e.target.value)} />
  );
  const doExport = () =>
    exportCsv('tolovlar', cols.filter(c => c.label).map(c => ({ label: c.label, csv: (r: Pay, i: number) => (c.csv ? c.csv(r, i) : nodeText(c.render(r, i))) })), rows);

  return (
    <>
      <PageHead title="To'lovlar ro'yhati">
        <Button icon="download" onClick={doExport}>Eksport</Button>
        <Button variant="primary" icon="plus" onClick={() => payModal({ after: refresh })}>To'lov qilish</Button>
      </PageHead>
      <Card>
        <Filters>
          <TextInput type="date" className="min-w-filter" value={st.from} onChange={e => set('from', e.target.value)} />
          <TextInput type="date" className="min-w-filter" value={st.to} onChange={e => set('to', e.target.value)} />
          <TextInput className="min-w-filter" placeholder="Talaba ismi" value={st.q} onChange={e => set('q', e.target.value)} />
          {sel('method', "To'lov usuli", store.data.paymentTypes.map(m => ({ value: m.id, label: m.name })))}
          {sel('teacher', "O'qituvchi", store.data.teachers.map(m => ({ value: m.id, label: m.fullname })))}
          {sel('group', 'Guruh', store.data.groups.map(m => ({ value: m.id, label: m.name })))}
        </Filters>
        <div className="mx-0 mt-1 mb-2.5">
          <span className="inline-block rounded-badge bg-primary-l px-2 py-0.5 text-body font-medium text-primary">{`Jami: ${som(sum(rows, r => r.amount))}`}</span> <Badge>{`${rows.length} ta to'lov`}</Badge>
        </div>
        <DataTable id={TABLE_ID} cols={cols} rows={rows} perPage={25} rowKey={r => r.id} />
      </Card>
    </>
  );
}
