// Talabalar ro'yxati: filtrlar, holat bo'yicha saralash, qarzdorlar, SMS, Excelga eksport, qo'shish / tahrirlash / arxivga
import { useState } from 'react';
import { archive, by, nameOf, store } from '@/services/store';
import { smsModal } from '@/pages/Marketing/Sms/Send/SmsSendModal';
import { exportCsv, type CsvColumn } from '@/utils/format';
import { useRefresh } from '@/hooks/useRefresh';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage, type Column } from '@/components/common/DataTable';
import { editModal } from '@/components/common/form/EditModal';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { StBadge } from '../components/StBadge';
import { esc, isAcadDebt, money, studentGroups, studentStatus, teacherGroupIds, type Rec } from '../lib/core';
import { PiiCell } from './components/PiiCell';
import { EMPTY_FILTER, StudentFilters, type StudentFilter } from './components/StudentFilters';
import { StatusFilter } from './components/StatusFilter';
import { studentFields, studentTransform } from './studentFields';

const TABLE_ID = 'students';
const tagCls = 'my-px mr-0.5 inline-block rounded-tag border border-tag-line bg-tag-bg px-1.75 py-px text-label text-tag';

type Row = Rec & { _g: ReturnType<typeof studentGroups>; _st: string };
type Col = Column<Row> & CsvColumn<Row>;

const groupLabel = (e: Row['_g'][number]) => `${e.group.name.split('|')[0].trim()} | ${nameOf('directions', e.group.directionId)}${e.status === 'Sinov' ? ' (sinov)' : ''}`;

export function Students() {
  const refresh = useRefresh();
  const [f, setF] = useState<StudentFilter>(EMPTY_FILTER);
  // filtr o'zgarganda jadval qayta chiziladi (ochilgan JSHSHIR'lar yana yashiriladi)
  const [ver, setVer] = useState(0);
  const update = (patch: Partial<StudentFilter>, reset = true) => { setF({ ...f, ...patch }); setVer(v => v + 1); if (reset) resetTablePage(TABLE_ID); };

  // yangi qo'shilgan o'quvchi ro'yxat boshida
  let rows: Row[] = (store.data.students as Rec[]).map(s => ({ ...s, _g: studentGroups(s.id), _st: studentStatus(s.id, s) })).sort((a, b) => b.id - a.id);
  if (f.q) rows = rows.filter(s => s.fullname.toLowerCase().includes(f.q.toLowerCase()));
  if (f.phone) rows = rows.filter(s => (s.phone || '').replace(/\D/g, '').includes(f.phone.replace(/\D/g, '')));
  if (f.group) rows = rows.filter(s => s._g.some(e => String(e.groupId) === f.group));
  if (f.course) rows = rows.filter(s => s._g.some(e => String(e.group.directionId) === f.course));
  if (f.teacher) { const gids = teacherGroupIds(Number(f.teacher)); rows = rows.filter(s => s._g.some(e => gids.has(Number(e.groupId)))); }
  if (f.tag) rows = rows.filter(s => (s.tags || []).map(String).includes(f.tag));
  const all = rows; // holat tugmalaridagi sonlar uchun (boshqa filtrlar qo'llangandan keyin)
  if (f.status === 'Akademik qarzdor') rows = rows.filter(isAcadDebt); else if (f.status) rows = rows.filter(s => s._st === f.status);
  if (f.debt) rows = rows.filter(s => s.balance < 0);

  const edit = (id: number) => {
    const rec = by('students', id);
    if (rec) editModal({ col: 'students', title: 'Talabani tahrirlash', fields: studentFields(), transform: (d, r) => studentTransform({ ...d, id: r.id }), rec, size: 'lg', after: refresh });
  };
  const remove = (id: number) =>
    confirmDialog("Talaba arxivga o'tkaziladi", async () => {
      await archive('students', id);
      for (const en of store.data.enrollments.filter(x => x.studentId === id)) await archive('enrollments', en.id);
      refresh();
    });

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i, csv: (_, i) => i },
    { label: 'FISH', sort: r => r.fullname, render: r => <a href={`#/students/${r.id}`} className="text-primary">{r.fullname}</a>, csv: r => esc(r.fullname) },
    {
      label: 'Status',
      sort: r => r._st,
      render: r => <><StBadge status={r._st} />{isAcadDebt(r) && <>{' '}<StBadge status="Akademik qarzdor" /></>}</>,
      csv: r => r._st + (isAcadDebt(r) ? ', Akademik qarzdor' : ''),
    },
    {
      label: 'Telefon raqam',
      render: r => (
        <>
          {r.phone || ''}
          {r.parentPhone && <><br /><small className="text-muted">{`Ota: ${r.parentPhone}`}</small></>}
          {r.motherPhone && <><br /><small className="text-muted">{`Ona: ${r.motherPhone}`}</small></>}
        </>
      ),
      csv: r => r.phone || '',
    },
    { label: 'JSHSHIR / Passport', render: r => <PiiCell pinfl={r.pinfl} passport={r.passport} />, csv: r => `${r.pinfl || ''} ${r.passport || ''}`.trim() },
    { label: 'LC-UP guruh', render: r => r.lcupGroup || '—', csv: r => r.lcupGroup || '' },
    {
      label: 'Guruhlar',
      render: r => r._g.length ? r._g.map(e => <span key={e.id} className={tagCls} title={e.status}>{groupLabel(e)}</span>) : <span className="text-muted">—</span>,
      csv: r => r._g.map(e => esc(groupLabel(e))).join('') || '—',
    },
    { label: 'Balans', num: true, sort: r => r.balance, render: r => <span className={r.balance < 0 ? 'text-bad' : 'text-ok'}>{money(r.balance)}</span>, csv: r => r.balance },
    {
      label: '',
      render: r => (
        <span className="inline-flex gap-1.5">
          <Button size="sm" icon="edit" title="Tahrirlash" onClick={e => { e.stopPropagation(); edit(r.id); }} />
          <Button size="sm" icon="trash" title="Arxivga" onClick={e => { e.stopPropagation(); remove(r.id); }} />
        </span>
      ),
      csv: () => '',
    },
  ];

  const add = () =>
    editModal({
      col: 'students', title: "Yangi talaba qo'shish", fields: studentFields(), transform: studentTransform, size: 'lg',
      rec: { balance: 0, coins: 0, crystals: 0 }, after: s => { location.hash = '#/students/' + s.id; },
    });

  const countOf = (v: string) => (v === '' ? all.length : v === 'Akademik qarzdor' ? all.filter(isAcadDebt).length : all.filter(s => s._st === v).length);

  return (
    <>
      <PageHead title="Talabalar ro'yxati">
        <Button icon="mail" onClick={() => smsModal(rows as never)}>{`SMS (${rows.length})`}</Button>
        <Button icon="download" onClick={() => exportCsv('talabalar', cols.filter(c => c.label), rows)}>Eksport</Button>
        <Button variant="primary" icon="plus" onClick={add}>Yangi talaba qo'shish</Button>
      </PageHead>
      <Card>
        <StudentFilters
          f={f}
          debtors={all.filter(s => s.balance < 0).length}
          onChange={(k, v) => update({ [k]: v })}
          onDebt={() => update({ debt: !f.debt })}
          onClear={() => update(EMPTY_FILTER, false)}
        />
        <StatusFilter value={f.status} count={countOf} onChange={v => update({ status: v })} />
        <div className="mb-2"><Badge tone="pri">{`Jami: ${rows.length}`}</Badge></div>
        <DataTable key={ver} id={TABLE_ID} cols={cols} rows={rows} perPage={25} rowKey={r => r.id} onRowClick={r => (location.hash = '#/students/' + r.id)} />
      </Card>
    </>
  );
}
