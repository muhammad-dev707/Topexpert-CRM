// Qarzdorlik: manfiy balansli talabalar, qidiruv, SMS, oylik to'lovni yechish, eksport, to'lov qabul qilish
import { useState } from 'react';
import { by, money, op, payModal, smsModal, som, store, todayISO, toast } from '@/shared/legacy';
import { exportCsv, sum, type CsvColumn } from '@/shared/lib/format';
import { useRefresh } from '@/shared/lib/useRefresh';
import { Tag } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { DataTable, resetTablePage, type Column } from '@/shared/ui/DataTable';
import { confirmDialog } from '@/shared/ui/Modal';
import { PageHead } from '@/shared/ui/PageHead';
import { DebtSearch } from './components/DebtSearch';
import { debtorRows, type Debtor } from './debtors.logic';

const TABLE_ID = 'debt';
type Col = Column<Debtor> & CsvColumn<Debtor>;
const chip = 'inline-block rounded-fin-chip px-2.5 py-1.75 text-small font-medium';

export function Debtors() {
  const refresh = useRefresh();
  const [q, setQ] = useState('');
  const rows = debtorRows(q);

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i, csv: (_, i) => i },
    { label: 'FISH', sort: r => r.fullname, render: r => <a href={`#/students/${r.id}`}>{r.fullname}</a>, csv: r => r.fullname },
    { label: 'Telefon raqam', render: r => r.phone || '', csv: r => r.phone || '' },
    { label: 'Guruh', render: r => r._g.map(g => <Tag key={g.id}>{g.name}</Tag>), csv: r => r._g.map(g => g.name).join(', ') },
    { label: 'Balans', num: true, sort: r => r.balance, render: r => <b className="text-bad">{money(r.balance)}</b>, csv: r => r.balance },
    { label: 'Izoh', render: r => r.debtNote || '', csv: r => r.debtNote || '' },
    { label: '', render: r => <Button size="sm" variant="primary" onClick={() => payModal({ studentId: r.id, after: refresh })}>To'lov</Button>, csv: () => '' },
  ];

  const search = (v: string) => { setQ(v); resetTablePage(TABLE_ID); };
  const bill = () => {
    const mon = todayISO().slice(0, 7);
    const todo = store.data.enrollments.filter(e => e.status === 'Aktiv' && e.chargedMonth !== mon && by('groups', e.groupId) && by('students', e.studentId));
    confirmDialog(
      `${mon} oyi uchun ${todo.length} ta faol yozilish bo'yicha guruh narxi talabalar balansidan yechiladi. Davom etasizmi?`,
      async () => { const r = await op('billMonth', { month: mon }); toast(`${r.count} ta hisob-kitob bajarildi`, 'ok'); refresh(); },
      'Yechish',
    );
  };

  return (
    <>
      <PageHead title="Qarzdorlik">
        <Button icon="mail" onClick={() => smsModal(rows)}>{`SMS (${rows.length})`}</Button>
        <Button icon="refresh" onClick={bill}>Oylik to'lovni yechish</Button>
        <Button icon="download" onClick={() => exportCsv('qarzdorlar', cols.filter(c => c.label), rows)}>Excelga eksport qilish</Button>
      </PageHead>
      <div className="rounded-card bg-card p-3.5 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-2.5 max-fin-narrow:flex-col max-fin-narrow:items-stretch">
          <DebtSearch value={q} onChange={search} onClear={() => search('')} />
          <div className="flex flex-wrap items-center justify-end gap-1.75 max-fin-narrow:justify-start">
            <span className={`${chip} bg-bad-l text-bad`}>{`Umumiy qarz: ${som(-sum(rows, r => r.balance))}`}</span>
            <span className={`${chip} ${q ? 'bg-info-l text-info' : 'bg-chip text-subtle'}`}>{`${rows.length} ta${q ? ' topildi' : ' qarzdor'}`}</span>
          </div>
        </div>
        <div>
          <DataTable id={TABLE_ID} cols={cols} rows={rows} perPage={25} rowKey={r => r.id} />
        </div>
      </div>
    </>
  );
}
