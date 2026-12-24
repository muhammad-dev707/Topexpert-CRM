// O'qituvchilar ro'yhati: qidiruv, saralash, Excelga eksport, qo'shish / tahrirlash / arxivga o'tkazish
import { useState } from 'react';
import { archive, store } from '@/services/store';
import { teacherGroupIds } from '@/utils/helpers';
import { toast } from '@/components/common/toast';
import { exportCsv, type CsvColumn } from '@/utils/format';
import { useRefresh } from '@/hooks/useRefresh';
import type { Teacher } from '@/utils/types';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage, type Column } from '@/components/common/DataTable';
import { Filters, TextInput } from '@/components/common/form/controls';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { ADD_LABEL, openTeacherForm } from './teacherForm';
import { teacherBranch, teacherStudents } from './teachers.logic';

const TABLE_ID = 'teachers';

type Col = Column<Teacher> & CsvColumn<Teacher>;

export function TeachersPage() {
  const refresh = useRefresh();
  const [q, setQ] = useState('');

  const query = q.toLowerCase();
  const rows = store.data.teachers.filter(r => !query || (r.fullname + (r.phone || '')).toLowerCase().includes(query));

  const remove = (t: Teacher) =>
    confirmDialog("Yozuv arxivga o'tkaziladi. Davom etasizmi?", async () => {
      await archive('teachers', t.id);
      toast("Arxivga o'tkazildi");
      refresh();
    });

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i, csv: (_, i) => i },
    {
      label: "O'qituvchi",
      sort: r => r.fullname,
      render: r => <a href={`#/teachers/${r.id}`} className="text-primary">{r.fullname}</a>,
      csv: r => r.fullname,
    },
    { label: 'Telefon', render: r => r.phone || '', csv: r => r.phone || '' },
    { label: 'Filial', sort: teacherBranch, render: teacherBranch, csv: teacherBranch },
    {
      label: 'Stavka',
      render: r => r.rate ? <>{r.rate} <small className="text-muted">{r.workForm || ''}</small></> : <span className="text-muted">—</span>,
      csv: r => r.rate ? `${r.rate} ${r.workForm || ''}` : '—',
    },
    { label: 'Guruh', num: true, sort: r => teacherGroupIds(r.id).size, render: r => teacherGroupIds(r.id).size, csv: r => teacherGroupIds(r.id).size },
    { label: "O'quvchi", num: true, sort: r => teacherStudents(r.id).size, render: r => teacherStudents(r.id).size, csv: r => teacherStudents(r.id).size },
    {
      label: '',
      render: r => (
        <span className="whitespace-nowrap">
          <Button size="sm" icon="edit" title="Tahrirlash" onClick={() => openTeacherForm(r, refresh)} />{' '}
          <Button size="sm" icon="trash" title="Arxivga" onClick={() => remove(r)} />
        </span>
      ),
      csv: () => '',
    },
  ];

  return (
    <>
      <PageHead title="O'qituvchilar ro'yhati">
        <Button icon="download" onClick={() => exportCsv(TABLE_ID, cols.filter(c => c.label), rows)}>Excelga eksport</Button>
        <Button variant="primary" icon="plus" onClick={() => openTeacherForm({}, refresh)}>{ADD_LABEL}</Button>
      </PageHead>
      <Card>
        <Filters>
          <TextInput
            className="min-w-filter"
            placeholder="Qidirish..."
            value={q}
            onChange={e => { setQ(e.target.value); resetTablePage(TABLE_ID); }}
          />
          {q && <Button onClick={() => setQ('')}>Tozalash</Button>}
        </Filters>
        <DataTable id={TABLE_ID} cols={cols} rows={rows} rowKey={r => r.id} onRowClick={r => (location.hash = '#/teachers/' + r.id)} />
      </Card>
    </>
  );
}
